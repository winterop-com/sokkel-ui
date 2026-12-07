import {
    autocompletion,
    completionKeymap,
    type Completion,
    type CompletionContext,
    type CompletionResult,
    type CompletionSource,
} from '@codemirror/autocomplete'
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands'
import { json } from '@codemirror/lang-json'
import { yaml } from '@codemirror/lang-yaml'
import {
    bracketMatching,
    codeFolding,
    foldAll,
    foldCode,
    foldGutter,
    foldKeymap,
    HighlightStyle,
    indentOnInput,
    LanguageSupport,
    StreamLanguage,
    syntaxHighlighting,
    type StreamParser,
    unfoldAll,
    unfoldCode,
} from '@codemirror/language'
import { diagnosticCount, forEachDiagnostic, linter, lintGutter, setDiagnostics, type Diagnostic } from '@codemirror/lint'
import { openSearchPanel, search as searchPanel, searchKeymap, SearchQuery, setSearchQuery } from '@codemirror/search'
import { Compartment, EditorState, Prec, RangeSetBuilder, StateEffect, StateField, type Extension } from '@codemirror/state'
import {
    Decoration,
    drawSelection,
    EditorView,
    highlightActiveLine,
    highlightActiveLineGutter,
    hoverTooltip,
    keymap,
    lineNumbers,
    placeholder as placeholderText,
    type DecorationSet,
    type KeyBinding as EditorKey,
} from '@codemirror/view'
import { tags } from '@lezer/highlight'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'

import { cn } from '../lib/cn'
import { ISSUE_WITHIN_EDGE } from '../lib/issue-edge'
import { isApple } from '../lib/keys'
import { onPluginsChange, pluginLanguage, pluginLanguageForMediaType, type PluginLanguageNames } from '../lib/plugins'
import { wikiLinksIn, type WikiLink } from '../lib/wiki-links'
import { useWords, type WordsPart } from '../lib/words'
import { bracketColors as colorBrackets, indentGuides as drawGuides } from './code/guides'
import { jq } from './code/jq'
import { markdown } from './code/markdown'
import {
    namedSchema,
    pathRange,
    readDocument,
    SCHEMA_PART,
    schemaCompletion,
    schemaHover,
    schemaProblems,
    type CodeSchemaWords,
    type PathDiagnostic,
    type SchemaLanguage,
} from './code/schema'
import { sharedLink, type SharedDocument } from './code/shared'
import { editedHere, fromValue, sameLanguage, sameMarks, sameWords, useSteady } from './code/steady'
import { loadedValidate, loadValidate } from './schema/checker'
import type { JsonSchema } from './schema/read'

export type { CodeSchemaWords } from './code/schema'
export { SCHEMA_MESSAGES, SCHEMA_PART, SCHEMA_WORDS, sayIssue } from './code/schema'
export { createSharedDocument, useControlledDocument, useSharedDocument, useSharedText, type SharedDocument } from './code/shared'

/** The languages the editor carries itself. */
type BuiltInLanguage = 'json' | 'yaml' | 'jq' | 'markdown' | 'sql' | 'shell' | 'jinja' | 'text'

/** The languages the editor knows by name: its own, and those the installed plugins give it (see `lib/plugins`). */
export type CodeLanguageName = BuiltInLanguage | Extract<keyof PluginLanguageNames, string>

/**
 * A language described by its tokens: a CodeMirror stream parser with a name. The editor knows it by
 * its name, so one written inline in each render is not parsed again; a new name is a new language.
 */
export type CodeLanguageSpec = StreamParser<unknown> & { name: string }

/** A language by name, a CodeMirror `LanguageSupport`, or a stream parser to build one from. */
export type CodeLanguage = CodeLanguageName | LanguageSupport | CodeLanguageSpec

/**
 * A place in the code to mark: an error a check found, a warning, the line a run stopped on. With
 * only `line` the whole line is washed in its tone. With `from` (and `to`) a range is underlined:
 * columns on `line` counted from 1, `to` the column after the last; without `line`, offsets into the
 * document counted from 0. In a JSON or YAML document `path` underlines the value it names instead,
 * with its key, such as `['name', 0, 'family']` for a server's finding about that value; it follows
 * the value as the document is edited, and marks nothing while the document has no such value. A
 * `message` puts a dot in the gutter and says itself on hover.
 */
export interface CodeMark {
    line?: number
    from?: number
    to?: number
    /** The value the mark is about in a JSON or YAML document, in place of `line`, `from` and `to`. */
    path?: readonly (string | number)[]
    tone: 'error' | 'warning' | 'info'
    message?: string
}

/**
 * One thing the editor's checks found, as a problems list shows it: the line and column it starts
 * at and ends before (counted from 1), the same as offsets into the document (from 0), how bad it is
 * and what it says. Pass `{ line, from: column, to: endColumn }` or `{ from, to }` back as `reveal`
 * to go to it.
 */
export interface CodeProblem {
    line: number
    column: number
    endLine: number
    endColumn: number
    from: number
    to: number
    tone: 'error' | 'warning' | 'info'
    message: string
    /** The path of the value it is about in a JSON or YAML document, when the schema check found it. */
    path?: readonly (string | number)[]
}

/** The diagnostics a state holds (the schema's findings and the marks with a message) as problems, in the document's order. */
export function codeProblems(state: EditorState): CodeProblem[] {
    const found: CodeProblem[] = []
    forEachDiagnostic(state, (diagnostic, from, to) => {
        const start = state.doc.lineAt(from)
        const end = state.doc.lineAt(to)
        found.push({
            line: start.number,
            column: from - start.from + 1,
            endLine: end.number,
            endColumn: to - end.from + 1,
            from,
            to,
            tone: diagnostic.severity === 'error' || diagnostic.severity === 'warning' ? diagnostic.severity : 'info',
            message: diagnostic.message,
            ...((diagnostic as PathDiagnostic).path === undefined ? {} : { path: (diagnostic as PathDiagnostic).path }),
        })
    })
    return found.sort((a, b) => a.from - b.from || a.to - b.to)
}

/** A word the editor offers while typing. */
export interface CodeCompletion {
    label: string
    /** A few words beside the label, such as a signature or a type. */
    detail?: string
    /** What the word does, shown beside the list. */
    docs?: string
    /** The icon it is drawn with. */
    kind?: 'function' | 'keyword' | 'variable' | 'property' | 'constant' | 'type' | 'enum' | 'text'
    /** The text inserted, when it is not the label. */
    apply?: string
}

/**
 * A place to select and bring into view: a whole `line` counted from 1, columns `from` and `to` on
 * it, or, without `line`, offsets into the document counted from 0. In a JSON or YAML document
 * `path` names a value instead, such as `['steps', 2]`, selected with its key.
 */
export interface CodeRange {
    line?: number
    from?: number
    to?: number
    path?: readonly (string | number)[]
}

/** Where the word being completed stands: the text before it on its line. */
export interface CodeCompletionContext {
    before: string
}

/** The words offered for the word being typed, by the word and where it stands. */
export type CodeCompletionSource = (
    word: string,
    context: CodeCompletionContext,
) => readonly CodeCompletion[] | Promise<readonly CodeCompletion[]>

/** A schema a document names by its `$schema` address, found by the app; nothing when it has none. */
export type CodeSchemaResolver = (address: string) => JsonSchema | undefined | Promise<JsonSchema | undefined>

/** How long typing in a document's `$schema` address pauses before the address is resolved, in milliseconds. */
const RESOLVE_PAUSE = 500

/** The JSON Schema 2020-12 dialect, which a schema document names; the checker carries it, so a schema written in it is checked without a fetch. */
const DRAFT_2020 = 'https://json-schema.org/draft/2020-12/schema'

/** A key binding's handler, given the document. */
export type CodeKeyHandler = (value: string) => void

/** A language built from a stream parser, to pass as `language`. */
export function defineLanguage<State>(spec: StreamParser<State> & { name: string }): LanguageSupport {
    return new LanguageSupport(StreamLanguage.define(spec))
}

const NAMED: Record<Exclude<BuiltInLanguage, LazyLanguage>, () => Extension> = {
    json: () => json(),
    yaml: () => yaml(),
    jq: () => jq(),
    markdown: () => markdown(),
    text: () => [],
}

type LazyLanguage = 'sql' | 'shell' | 'jinja'

/** The languages loaded the first time an editor shows one, so an app that never does carries none of them. */
const LAZY: Record<LazyLanguage, () => Promise<Extension>> = {
    sql: () => import('@codemirror/lang-sql').then((module) => module.sql()),
    shell: () => import('@codemirror/legacy-modes/mode/shell').then((module) => new LanguageSupport(StreamLanguage.define(module.shell))),
    jinja: () => import('@codemirror/legacy-modes/mode/jinja2').then((module) => new LanguageSupport(StreamLanguage.define(module.jinja2))),
}

const loaded = new Map<LazyLanguage, Extension>()

const isLazy = (language: CodeLanguage): language is LazyLanguage => typeof language === 'string' && language in LAZY

/** Loads a language the editor carries by name but not at start; the others are there already. */
export async function loadCodeLanguage(language: CodeLanguageName): Promise<void> {
    if (!isLazy(language) || loaded.has(language)) return
    loaded.set(language, await LAZY[language]())
}

const MEDIA_TYPES: [RegExp, CodeLanguageName][] = [
    [/^application\/(?:[\w.-]+\+)?json$/, 'json'],
    [/^(?:application|text)\/(?:x-)?(?:[\w.-]+\+)?yaml$/, 'yaml'],
    [/^application\/jq$/, 'jq'],
    [/^text\/(?:x-)?markdown$/, 'markdown'],
    [/^(?:application|text)\/(?:x-)?sql$/, 'sql'],
    [/^(?:text\/x-shellscript|application\/x-sh|text\/x-sh)$/, 'shell'],
    [/^text\/(?:x-)?jinja2?$/, 'jinja'],
]

/**
 * The language a media type is written in, such as a JSON Schema's `contentMediaType`: an installed
 * plugin's language by the media types it names, JSON and YAML with any `+json` or `+yaml` suffix,
 * jq, markdown, SQL, shell and Jinja; anything else is text.
 */
export function languageForMediaType(mediaType: string | null | undefined): CodeLanguageName {
    const type = mediaType?.split(';')[0].trim().toLowerCase() ?? ''
    const installed = pluginLanguageForMediaType(type)
    if (installed !== undefined) return installed as CodeLanguageName
    return MEDIA_TYPES.find(([pattern]) => pattern.test(type))?.[1] ?? 'text'
}

const built = new WeakMap<CodeLanguageSpec, LanguageSupport>()

/** The words a code editor says itself, beside its schema check's. */
export interface CodeEditorWords {
    /** Read to a screen reader on the editable text: how to leave an editor whose Tab indents. */
    leave: string
}

export const CODE_EDITOR_WORDS: CodeEditorWords = {
    leave: 'Tab indents. Press Escape, then Tab, to move on.',
}

/** Where a catalog holds a code editor's own words. */
export const CODE_EDITOR_PART: WordsPart<CodeEditorWords> = { id: 'codeEditor', words: CODE_EDITOR_WORDS }

/** The editable text's name for a screen reader, its id for a form's label, and what describes it. */
function contentAttributes(label: string, id: string | undefined, describedBy: string | undefined): Extension {
    return EditorView.contentAttributes.of({
        'aria-label': label,
        ...(id === undefined ? {} : { id }),
        ...(describedBy === undefined ? {} : { 'aria-describedby': describedBy }),
    })
}

function languageExtension(given: CodeLanguage): Extension {
    // An installed plugin's language wins over a built-in one of the same name.
    const installed = typeof given === 'string' ? pluginLanguage(given)?.language : undefined
    if (installed === undefined && isLazy(given)) return loaded.get(given) ?? []
    if (installed === undefined && typeof given === 'string' && given in NAMED) return NAMED[given as keyof typeof NAMED]()
    const language = typeof given === 'string' ? installed : given
    if (language === undefined) return []
    if (language instanceof LanguageSupport) return language
    let support = built.get(language)
    if (support === undefined) {
        support = defineLanguage(language)
        built.set(language, support)
    }
    return support
}

/** Code in the `code-*` tokens, the same colors Shiki draws highlighted code in. */
const HIGHLIGHT = HighlightStyle.define([
    { tag: [tags.keyword, tags.definitionKeyword, tags.modifier, tags.controlKeyword, tags.moduleKeyword], color: 'var(--code-keyword)' },
    { tag: [tags.operator, tags.operatorKeyword, tags.derefOperator], color: 'var(--code-operator)' },
    { tag: [tags.punctuation, tags.separator, tags.bracket], color: 'var(--code-punctuation)' },
    { tag: [tags.string, tags.special(tags.string), tags.character], color: 'var(--code-string)' },
    { tag: [tags.regexp, tags.escape], color: 'var(--code-regexp)' },
    { tag: tags.number, color: 'var(--code-number)' },
    { tag: [tags.bool, tags.null, tags.atom, tags.constant(tags.name)], color: 'var(--code-constant)' },
    { tag: tags.comment, color: 'var(--code-comment)', fontStyle: 'italic' },
    { tag: [tags.function(tags.variableName), tags.function(tags.propertyName), tags.macroName], color: 'var(--code-function)' },
    { tag: [tags.special(tags.variableName), tags.self], color: 'var(--code-variable)' },
    { tag: [tags.typeName, tags.className, tags.namespace], color: 'var(--code-type)' },
    { tag: [tags.propertyName, tags.definition(tags.propertyName)], color: 'var(--code-property)' },
    { tag: tags.tagName, color: 'var(--code-tag)' },
    { tag: tags.attributeName, color: 'var(--code-attribute)' },
    { tag: tags.heading, color: 'var(--code-heading)', fontWeight: 'var(--font-weight-semibold)' },
    { tag: [tags.link, tags.url], color: 'var(--code-link)' },
    { tag: tags.strong, fontWeight: 'var(--font-weight-semibold)' },
    { tag: tags.emphasis, fontStyle: 'italic' },
    { tag: tags.strikethrough, textDecoration: 'line-through' },
    { tag: tags.monospace, color: 'var(--code-string)' },
    { tag: tags.quote, color: 'var(--code-comment)' },
    { tag: [tags.list, tags.contentSeparator, tags.processingInstruction], color: 'var(--code-punctuation)' },
    { tag: tags.labelName, color: 'var(--code-attribute)' },
    { tag: tags.inserted, color: 'var(--code-inserted)' },
    { tag: tags.deleted, color: 'var(--code-deleted)' },
    { tag: tags.invalid, color: 'var(--code-invalid)' },
])

const TONES = { error: 'var(--critical)', warning: 'var(--warning)', info: 'var(--info)', hint: 'var(--info)' } as const

const underline = (tone: keyof typeof TONES) => ({
    backgroundImage: 'none',
    textDecoration: `underline wavy ${TONES[tone]}`,
    textDecorationSkipInk: 'none',
    textUnderlineOffset: '0.2em',
})

const dot = (tone: keyof typeof TONES) => ({
    content: 'normal',
    width: '0.5rem',
    height: '0.5rem',
    margin: '0 auto',
    borderRadius: '50%',
    backgroundColor: TONES[tone],
})

/**
 * The chrome in the theme's tokens, so a change of theme or scheme repaints it without a rebuild. The
 * text and its line numbers are mono, not adjusted to the sans: in an editor the code is the
 * content, not a word set in a sentence. The size comes from `SIZES`. The editor's ground and its
 * gutter's are washes over the field's or the pane's own, transparent unless a theme sets them.
 */
const THEME = EditorView.theme({
    '&': { backgroundColor: 'var(--editor-ground)', color: 'var(--foreground)', height: '100%' },
    '&.cm-focused': { outline: 'none' },
    '.cm-scroller': { fontFamily: 'var(--font-mono)', fontSizeAdjust: 'none' },
    '.cm-content': { padding: '0.5rem 0', caretColor: 'var(--foreground)' },
    '.cm-line': { padding: '0 0.75rem' },
    // Opaque, so text scrolled sideways under the line numbers never shows through: the gutter's wash
    // over the editor's wash over the box's own ground.
    '.cm-gutters': {
        background:
            'linear-gradient(var(--editor-gutter), var(--editor-gutter)), linear-gradient(var(--editor-ground), var(--editor-ground)), var(--editor-paper, var(--background))',
        color: 'var(--editor-gutter-ink)',
        border: 'none',
        fontSizeAdjust: 'none',
    },
    '.cm-lineNumbers .cm-gutterElement': { padding: '0 0.5rem 0 0.75rem', minWidth: '2.5rem' },
    '.cm-foldGutter .cm-gutterElement': { padding: '0 0.25rem', cursor: 'pointer' },
    '.cm-foldGutter .cm-gutterElement:hover': { color: 'var(--foreground)' },
    '.cm-foldPlaceholder': {
        backgroundColor: 'var(--muted)',
        border: 'none',
        borderRadius: 'var(--control-radius)',
        color: 'var(--muted-foreground)',
        padding: '0 0.375rem',
    },
    '.cm-cursor': { borderLeftColor: 'var(--foreground)' },
    '.cm-placeholder': { color: 'var(--muted-foreground)' },
    '&.cm-focused .cm-activeLine, &.cm-activeLine-always .cm-activeLine': {
        backgroundColor: 'color-mix(in oklab, var(--foreground) 5%, transparent)',
    },
    '.cm-activeLine': { backgroundColor: 'transparent' },
    '&.cm-focused .cm-activeLineGutter, &.cm-activeLine-always .cm-activeLineGutter': {
        backgroundColor: 'transparent',
        color: 'var(--foreground)',
    },
    '.cm-activeLineGutter': { backgroundColor: 'transparent' },
    '&.cm-follow-held .cm-wikiLink': { cursor: 'pointer', textDecoration: 'underline', textUnderlineOffset: '0.2em' },
    '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection': {
        backgroundColor: 'color-mix(in oklab, var(--primary) 28%, transparent) !important',
    },
    '&.cm-focused .cm-matchingBracket': {
        backgroundColor: 'color-mix(in oklab, var(--primary) 22%, transparent)',
        outline: '1px solid color-mix(in oklab, var(--primary) 50%, transparent)',
    },
    '.cm-mark-error': { backgroundColor: 'color-mix(in oklab, var(--critical) 14%, transparent)' },
    '.cm-mark-warning': { backgroundColor: 'color-mix(in oklab, var(--warning) 14%, transparent)' },
    '.cm-mark-info': { backgroundColor: 'color-mix(in oklab, var(--info) 12%, transparent)' },
    '.cm-lintRange-error': underline('error'),
    '.cm-lintRange-warning': underline('warning'),
    '.cm-lintRange-info': underline('info'),
    '.cm-lintRange-hint': underline('hint'),
    '.cm-lintRange-active': { backgroundColor: 'color-mix(in oklab, var(--warning) 18%, transparent)' },
    '.cm-gutter-lint': { width: '1rem' },
    '.cm-gutter-lint .cm-gutterElement': { padding: '0', display: 'flex', alignItems: 'center' },
    '.cm-lint-marker-error': dot('error'),
    '.cm-lint-marker-warning': dot('warning'),
    '.cm-lint-marker-info': dot('info'),
    '.cm-tooltip': {
        backgroundColor: 'var(--popover)',
        color: 'var(--popover-foreground)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--control-radius)',
        boxShadow: 'var(--shadow-pop)',
        fontFamily: 'var(--font-sans)',
        fontSize: 'var(--text-xs)',
        lineHeight: 'var(--text-xs--line-height)',
        overflow: 'hidden',
    },
    '.cm-tooltip-hover .cm-hover': { padding: '0.375rem 0.625rem', maxWidth: 'min(28rem, 80vw)' },
    '.cm-hover-detail': { color: 'var(--muted-foreground)', fontFamily: 'var(--font-mono)' },
    '.cm-diagnostic': { padding: '0.375rem 0.625rem', borderLeft: '3px solid transparent', marginLeft: '0' },
    '.cm-diagnostic-error': { borderLeftColor: 'var(--critical)' },
    '.cm-diagnostic-warning': { borderLeftColor: 'var(--warning)' },
    '.cm-diagnostic-info, .cm-diagnostic-hint': { borderLeftColor: 'var(--info)' },
    '.cm-tooltip.cm-tooltip-autocomplete > ul': { fontFamily: 'var(--font-mono)', maxHeight: '16rem' },
    '.cm-tooltip.cm-tooltip-autocomplete > ul > li': { padding: '0.125rem 0.5rem' },
    '.cm-tooltip.cm-tooltip-autocomplete > ul > li[aria-selected]': { backgroundColor: 'var(--accent)', color: 'var(--accent-foreground)' },
    '.cm-completion-deprecated .cm-completionLabel': { textDecoration: 'line-through', color: 'var(--muted-foreground)' },
    '.cm-completionDetail': { color: 'var(--muted-foreground)', fontStyle: 'normal', marginLeft: '0.75rem' },
    '.cm-completionMatchedText': { textDecoration: 'none', fontWeight: 'var(--font-weight-semibold)' },
    '.cm-completionIcon': { color: 'var(--muted-foreground)', opacity: '1' },
    '.cm-tooltip.cm-completionInfo': { padding: '0.375rem 0.625rem', maxWidth: 'min(24rem, 60vw)' },
    '.cm-panels': {
        backgroundColor: 'var(--muted)',
        color: 'var(--foreground)',
        fontFamily: 'var(--font-sans)',
        fontSize: 'var(--text-xs)',
    },
    '.cm-panels-top': { borderBottom: '1px solid var(--border)' },
    '.cm-panels-bottom': { borderTop: '1px solid var(--border)' },
    '.cm-panel.cm-search': {
        padding: '0.375rem 2rem 0.375rem 0.5rem',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: '0.25rem 0.5rem',
    },
    '.cm-panel.cm-search br': { display: 'none' },
    '.cm-panel.cm-search label': { display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: 'var(--text-xs)' },
    '.cm-panel.cm-search [name=close]': { top: '0.375rem', right: '0.5rem', color: 'var(--muted-foreground)', fontSize: 'var(--text-sm)' },
    '.cm-textfield': {
        backgroundColor: 'var(--field)',
        color: 'var(--foreground)',
        border: '1px solid var(--input)',
        borderRadius: 'var(--control-radius)',
        padding: '0.125rem 0.5rem',
        margin: '0',
        fontSize: 'var(--text-xs)',
        outline: 'none',
    },
    '.cm-textfield::placeholder': { color: 'var(--muted-foreground)' },
    '.cm-textfield:focus': { borderColor: 'var(--ring)' },
    '.cm-button': {
        backgroundImage: 'none',
        backgroundColor: 'var(--background)',
        color: 'var(--foreground)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--control-radius)',
        padding: '0.125rem 0.5rem',
        margin: '0',
        fontSize: 'var(--text-xs)',
    },
    '.cm-button:hover': { backgroundColor: 'var(--accent)' },
    '.cm-bracket-0': { color: 'var(--code-bracket-1)' },
    '.cm-bracket-1': { color: 'var(--code-bracket-2)' },
    '.cm-bracket-2': { color: 'var(--code-bracket-3)' },
    '.cm-indent-guides': {
        display: 'inline-block',
        verticalAlign: 'top',
        height: '1lh',
        backgroundImage: 'linear-gradient(to right, var(--border) 1px, transparent 1px)',
        backgroundRepeat: 'repeat-x',
    },
    '.cm-searchMatch': { backgroundColor: 'color-mix(in oklab, var(--warning) 24%, transparent)', borderRadius: 'calc(var(--radius) / 2)' },
    '.cm-searchMatch.cm-searchMatch-selected': { backgroundColor: 'color-mix(in oklab, var(--warning) 48%, transparent)' },
})

/**
 * The text and line heights by size: `md` at body size, `sm` at the size of help text, for a dense
 * pane, and `lg` a step over the body, for long writing.
 */
const SIZES = {
    sm: EditorView.theme({ '&': { fontSize: 'var(--text-xs)' }, '.cm-scroller': { lineHeight: 'var(--text-xs--line-height)' } }),
    md: EditorView.theme({ '&': { fontSize: 'var(--text-sm)' }, '.cm-scroller': { lineHeight: 'var(--leading-code)' } }),
    lg: EditorView.theme({ '&': { fontSize: 'var(--text-base)' }, '.cm-scroller': { lineHeight: 'var(--text-base--line-height)' } }),
}

/**
 * Folding's keys: Mod-. folds the block at the caret and Mod-Shift-. unfolds it, Mod-Alt-. folds
 * every block and Mod-Alt-Shift-. unfolds them, keys any layout types without Alt. CodeMirror's
 * own bracket keys (Ctrl-Shift-[ and ], Ctrl-Alt-[ and ]) stay as the second keys.
 */
export const FOLD_KEYS: readonly EditorKey[] = [
    { key: 'Mod-.', run: foldCode },
    { key: 'Mod-Shift-.', run: unfoldCode },
    { key: 'Mod-Alt-.', run: foldAll },
    { key: 'Mod-Alt-Shift-.', run: unfoldAll },
    ...foldKeymap,
]

/** A document past this many characters drops folding, bracket colors and indent guides, which walk the whole of it. */
export const LARGE_DOCUMENT = 1_000_000

/** Read-only and not editable; still focusable, so a click or Tab puts the caret in and its line is shaded. */
export const codeReadOnly = (readOnly: boolean) => [
    EditorState.readOnly.of(readOnly),
    EditorView.editable.of(!readOnly),
    readOnly ? EditorView.contentAttributes.of({ tabindex: '0' }) : [],
]

const NO_MARKS: readonly CodeMark[] = []

/** Keeps a one-line editor to one line: a line break typed or pasted becomes a space. */
const keepOneLine = EditorState.transactionFilter.of((transaction) => {
    if (!transaction.docChanged || transaction.newDoc.lines === 1) return transaction
    const changes: { from: number; to: number; insert: string }[] = []
    transaction.changes.iterChanges((from, to, _fromB, _toB, inserted) => {
        changes.push({ from, to, insert: inserted.toString().replace(/\r?\n/g, ' ') })
    })
    const last = changes[changes.length - 1]
    return {
        changes,
        ...(changes.length === 1 && last !== undefined ? { selection: { anchor: last.from + last.insert.length } } : {}),
        scrollIntoView: true,
    }
})

/** The marks, with the language a mark's `path` is read in. */
interface MarkSet {
    marks: readonly CodeMark[]
    language: PathLanguage
}

const setMarks = StateEffect.define<MarkSet>()

/** The languages whose documents a mark's `path` reads. */
type PathLanguage = SchemaLanguage | undefined

/** A mark's range in the document, or null for a whole-line mark or one outside the document. */
function range(state: EditorState, mark: CodeRange, language?: PathLanguage): { from: number; to: number } | null {
    if (mark.path !== undefined) return language === undefined ? null : pathRange(state, language, mark.path)
    if (mark.from === undefined) return null
    const clamp = (pos: number) => Math.max(0, Math.min(pos, state.doc.length))
    if (mark.line === undefined) {
        const from = clamp(mark.from)
        return { from, to: Math.max(from, clamp(mark.to ?? mark.from)) }
    }
    if (mark.line < 1 || mark.line > state.doc.lines) return null
    const line = state.doc.line(mark.line)
    const column = (at: number) => Math.min(line.to, line.from + Math.max(0, at - 1))
    const from = column(mark.from)
    return { from, to: Math.max(from, column(mark.to ?? line.length + 1)) }
}

function decorate(state: EditorState, marks: readonly CodeMark[], language: PathLanguage): DecorationSet {
    const builder = new RangeSetBuilder<Decoration>()
    const placed: { from: number; to: number; decoration: Decoration }[] = []
    for (const mark of marks) {
        if (mark.from === undefined && mark.path === undefined) {
            if (mark.line === undefined || mark.line < 1 || mark.line > state.doc.lines) continue
            const line = state.doc.line(mark.line)
            placed.push({ from: line.from, to: line.from, decoration: Decoration.line({ class: `cm-mark-${mark.tone}` }) })
        } else if (mark.message === undefined) {
            const at = range(state, mark, language)
            if (at !== null && at.to > at.from)
                placed.push({ ...at, decoration: Decoration.mark({ class: `cm-lintRange cm-lintRange-${mark.tone}` }) })
        }
    }
    placed.sort((a, b) => a.from - b.from || a.to - b.to)
    for (const { from, to, decoration } of placed) builder.add(from, to, decoration)
    return builder.finish()
}

const marksField = StateField.define<MarkSet & { set: DecorationSet }>({
    create: () => ({ marks: [], language: undefined, set: Decoration.none }),
    update(value, transaction) {
        let given: MarkSet = value
        for (const effect of transaction.effects) if (effect.is(setMarks)) given = effect.value
        if (given === value && !transaction.docChanged) return value
        return { marks: given.marks, language: given.language, set: decorate(transaction.state, given.marks, given.language) }
    },
    provide: (field) => EditorView.decorations.from(field, (value) => value.set),
})

/** The marks that carry a message, as diagnostics: a whole line's mark covers the line's text. */
function markDiagnostics(state: EditorState, marks: readonly CodeMark[], language: PathLanguage): PathDiagnostic[] {
    return marks.flatMap((mark) => {
        if (mark.message === undefined) return []
        let at = range(state, mark, language)
        if (
            at === null &&
            mark.from === undefined &&
            mark.path === undefined &&
            mark.line !== undefined &&
            mark.line >= 1 &&
            mark.line <= state.doc.lines
        ) {
            const line = state.doc.line(mark.line)
            at = { from: line.from, to: line.to }
        }
        if (at === null) return []
        return [{ ...at, severity: mark.tone, message: mark.message, ...(mark.path === undefined ? {} : { path: mark.path }) }]
    })
}

const WORD = /[\w$@]/

/** The word under a position: letters, digits, `_`, and a leading `$` or `@`. */
function wordAt(state: EditorState, pos: number): { from: number; to: number; text: string } | null {
    const line = state.doc.lineAt(pos)
    let start = pos - line.from
    let end = start
    while (start > 0 && WORD.test(line.text[start - 1])) start -= 1
    while (end < line.length && WORD.test(line.text[end])) end += 1
    if (start === end) return null
    return { from: line.from + start, to: line.from + end, text: line.text.slice(start, end) }
}

function toCompletion(item: CodeCompletion): Completion {
    return { label: item.label, detail: item.detail, info: item.docs, type: item.kind, apply: item.apply }
}

/** The names a `[[link]]` completes from: a list, or a function of what is typed after the brackets. */
export type CodeLinks = readonly CodeCompletion[] | ((query: string) => readonly CodeCompletion[] | Promise<readonly CodeCompletion[]>)

/**
 * The names offered as a `[[link]]` is typed, from the brackets on, matched against what follows
 * them. The one chosen is put in with the closing `]]`, unless they follow already.
 */
export async function linkCompletions(context: CompletionContext, links: CodeLinks): Promise<CompletionResult | null> {
    const typed = context.matchBefore(/\[\[[^[\]\n]*/)
    if (typed === null) return null
    const query = typed.text.slice(2)
    const list = typeof links === 'function' ? await links(query) : links
    const closed = context.state.sliceDoc(context.pos, context.pos + 2) === ']]'
    return {
        from: typed.from + 2,
        options: list.map((item) => ({ ...toCompletion(item), apply: `${item.apply ?? item.label}${closed ? '' : ']]'}` })),
        validFor: /^[^[\]\n]*$/,
    }
}

/** The `[[links]]` of a document outside its code, each marked so a held Mod key can show it is followed by a click. */
const followField = StateField.define<{ links: readonly WikiLink[]; set: DecorationSet }>({
    create: (state) => linkMarks(state.doc.toString()),
    update: (value, transaction) => (transaction.docChanged ? linkMarks(transaction.newDoc.toString()) : value),
    provide: (field) => EditorView.decorations.from(field, (value) => value.set),
})

function linkMarks(text: string): { links: readonly WikiLink[]; set: DecorationSet } {
    const links = wikiLinksIn(text)
    const mark = Decoration.mark({ class: 'cm-wikiLink' })
    return { links, set: Decoration.set(links.map((link) => mark.range(link.from, link.to))) }
}

/** Whether the follow key is held: ⌘ on an Apple device, Ctrl elsewhere, as CodeMirror's Mod reads. */
const followKey = (event: MouseEvent | KeyboardEvent) => (isApple() ? event.metaKey : event.ctrlKey)

/** The `[[link]]` under a position in the document, if any. */
export function wikiLinkAt(state: EditorState, pos: number): WikiLink | undefined {
    return state.field(followField, false)?.links.find((link) => link.from <= pos && pos < link.to)
}

/**
 * Follows a `[[link]]` on a click with Mod held (⌘ on a Mac, Ctrl elsewhere), the links underlined
 * and the pointer a hand while the key is held over the editor.
 */
function followLinks(follow: () => ((link: WikiLink) => void) | undefined): Extension {
    const hold = (view: EditorView, held: boolean) => view.dom.classList.toggle('cm-follow-held', held)
    return [
        followField,
        EditorView.domEventHandlers({
            mousedown: (event, view) => {
                const handler = follow()
                if (handler === undefined || event.button !== 0 || !followKey(event)) return false
                const pos = view.posAtCoords({ x: event.clientX, y: event.clientY }, false)
                const link = wikiLinkAt(view.state, pos)
                if (link === undefined) return false
                event.preventDefault()
                handler(link)
                return true
            },
            mousemove: (event, view) => hold(view, followKey(event)),
            mouseleave: (_event, view) => hold(view, false),
            keydown: (event, view) => hold(view, followKey(event)),
            keyup: (event, view) => hold(view, followKey(event)),
            blur: (_event, view) => hold(view, false),
        }),
    ]
}

export interface CodeEditorProps {
    /** The document, held from outside with `onValueChange`; left out with `doc`. */
    value?: string
    /** Called with the document after each change, its own or, with `doc`, another editor's. */
    onValueChange?: (value: string) => void
    /**
     * A document shared with other editors (`useSharedDocument`), in place of `value`: an edit in
     * any of them shows in all, one undo history serves them all, and each keeps its own caret and
     * selection. The editor opens at the caret the last one left, so a pane opened again in a
     * window goes on where it was. Keep the same document for the editor's life.
     */
    doc?: SharedDocument
    language?: CodeLanguage
    readOnly?: boolean
    lineNumbers?: boolean
    /**
     * Shades the caret's line while the editor has focus; on by default, off for an app whose people
     * turn it off, and `always` keeps it shaded while the focus is elsewhere, as a reader may choose.
     */
    activeLine?: boolean | 'always'
    /** Folds long lines at the editor's edge instead of scrolling sideways. */
    wrap?: boolean
    marks?: readonly CodeMark[]
    /**
     * Words offered while typing, beside the language's own: a list, or a function of the word being
     * typed (a leading `$` or `@` included, a `.` not) and of what comes before it on its line, so the
     * words can follow where the word is, such as inside an expression's `#{`.
     */
    completions?: readonly CodeCompletion[] | CodeCompletionSource
    /**
     * Whether the language's own words (jq's built-ins) are offered beside `completions`; an app's
     * word replaces the language's of the same label either way, its detail and docs being its own.
     */
    languageWords?: boolean
    /** The names a `[[link]]` to another note completes from as it is typed, such as every note's title. */
    links?: CodeLinks
    /**
     * Follows a `[[link]]` clicked with Mod held (⌘ on a Mac, Ctrl elsewhere), such as by opening the
     * note it names; while the key is held, the links show they can be followed.
     */
    onFollowLink?: (link: WikiLink) => void
    /** What a word is, shown when the pointer rests on it; nothing to show nothing. */
    hover?: (word: string) => ReactNode
    /** Runs the document, on Mod-Enter (Cmd on a Mac, Ctrl elsewhere). */
    onRun?: CodeKeyHandler
    /** More key bindings, by CodeMirror's key names: `{ 'Mod-s': save }`. */
    keys?: Readonly<Record<string, CodeKeyHandler>>
    /** A find and replace bar, opened with Mod-f. */
    search?: boolean
    /** Opens the find bar at once with this query. */
    defaultSearch?: string
    /** A fold gutter, for the languages that know their blocks. Off past a megabyte. */
    folding?: boolean
    /** Brackets colored by depth, so a pair reads at a glance. Off past a megabyte. */
    bracketColors?: boolean
    /** Faint rules at each indent step. Off past a megabyte. */
    indentGuides?: boolean
    /** `md` at body size, `sm` at the size of help text, for a dense pane, `lg` a step over the body, for long writing. */
    size?: 'sm' | 'md' | 'lg'
    /**
     * `field` is boxed like an input; `pane` fills the pane it is in, edge to edge, under the pane's
     * own header; `line` is one line at an input's height, as a query bar: Enter runs `onRun` rather
     * than breaking the line, a pasted line break becomes a space, and there are no line numbers.
     */
    variant?: 'field' | 'pane' | 'line'
    /** A JSON Schema (2020-12) a JSON or YAML document is checked against and completed from. */
    schema?: JsonSchema
    /** Leaves a value unchecked by the schema, and anything inside it, such as one holding a reference filled in later. */
    deferred?: (value: unknown) => boolean
    /**
     * The YAML version a YAML document's plain values are read by, for the schema check, its hover
     * and completion and `onDocument`: `1.1` reads them as a YAML 1.1 server does, yes, no, on and
     * off as booleans and `010` as octal.
     */
    yamlVersion?: '1.1' | '1.2'
    /**
     * Finds the schema a document names for itself, when `schema` is not given: a top-level `$schema`
     * key, or a `# yaml-language-server: $schema=<address>` line in YAML. The editor fetches nothing;
     * a document in the JSON Schema 2020-12 dialect is checked against it without this. It is called
     * at the start and then once typing in the address pauses. The address is whatever the document
     * says, so it is untrusted: a resolver that fetches should fetch only from places it knows.
     */
    resolveSchema?: CodeSchemaResolver
    /** Selects a range and scrolls it into view, such as where a check failed; a new object moves there again. */
    reveal?: CodeRange | null
    /**
     * Called with every problem the editor shows (what the schema finds and the marks with a
     * message) each time they change, an empty list once there are none, for a problems list beside it.
     * With a schema it waits for the schema checker to load; one that cannot load is one error at the
     * start, saying the document cannot be checked, and is tried again as the document is edited.
     */
    onProblems?: (problems: readonly CodeProblem[]) => void
    /**
     * Hears a JSON or YAML document read into a value, shortly after each edit and once at the start,
     * for a view drawn from it such as a graph; not called while the text does not read. A YAML
     * stream of several documents gives the first as `value` and every one in `documents`.
     */
    onDocument?: (value: unknown, documents?: readonly unknown[]) => void
    /** The words the schema check says and the editor's own (`leave`), in English unless given. */
    words?: Partial<CodeSchemaWords> & Partial<CodeEditorWords>
    /** CodeMirror's own words (the find bar, the fold marks), by their English text, to translate them. */
    phrases?: Readonly<Record<string, string>>
    placeholder?: string
    /** What the editor holds, for a screen reader. */
    label: string
    /** The id of the editable text, for a form's label to point at and its submit to focus. */
    id?: string
    /** Called as the editor loses the focus, as a field marks itself left. */
    onBlur?: () => void
    className?: string
    invalid?: boolean
}

/**
 * A code editor on CodeMirror: JSON, YAML, jq or plain text by name, a language an installed plugin
 * gives by its name (`lib/plugins`), or any language given as a CodeMirror `LanguageSupport` or a
 * stream parser (`defineLanguage` builds one). Highlighted in the
 * theme's colors, with line numbers, bracket matching, undo, and Tab indenting (Escape then Tab
 * leaves the editor). `marks` wash whole lines or underline ranges (in JSON or YAML, the value at a
 * `path`), a message on hover. `completions`
 * offers words while typing, `hover` says what a word is, `onRun` runs on Mod-Enter and `keys` binds
 * any other key. `search` opens a find and replace bar on Mod-f, `folding` adds a fold gutter,
 * `bracketColors` and `indentGuides` help read deep structure (the three off past a megabyte), and
 * `schema` checks JSON or YAML against a JSON Schema (2020-12) and completes its property names and
 * values. `onProblems` hears what the checks find, for a problems list beside the editor whose rows
 * go to each through `reveal`, which takes a JSON or YAML value's `path` as well as a line, and
 * `onDocument` the document read into a value, for a view drawn from it. `wrap` folds long lines at the editor's edge, for prose such as a prompt.
 * `variant="line"` is a one-line editor at an input's height, such as a query bar, which Enter runs. The value is
 * controlled: a new `value` replaces the document without calling `onValueChange`, and an edit made in
 * the editor is reported through `onValueChange`.
 *
 * `doc` edits a document shared with other editors in place of `value`, as a pane and the window
 * it opens into (`WindowedPane`) edit one document: `useSharedDocument` makes one, `useSharedText`
 * reads its text.
 *
 * `markdown` highlights notes and documents: headings, strong and emphasized words, code, quotes,
 * lists, links and addresses, `[[links]]` between notes and `#tags`. `links` completes a
 * `[[link]]` as it is typed from the names given, such as every note's title, the closing brackets
 * put in with the name, and `onFollowLink` follows one clicked with Mod held.
 */
export function CodeEditor({
    value: givenValue,
    onValueChange,
    doc,
    language: givenLanguage = 'text',
    readOnly = false,
    lineNumbers: numberedGiven = true,
    activeLine: activeGiven = true,
    wrap = false,
    marks: givenMarks = NO_MARKS,
    completions,
    languageWords = true,
    links,
    onFollowLink,
    hover,
    onRun,
    keys,
    search = false,
    defaultSearch,
    folding = false,
    bracketColors = false,
    indentGuides = false,
    size = 'md',
    variant = 'field',
    schema: given,
    deferred,
    yamlVersion = '1.2',
    resolveSchema,
    reveal,
    onProblems,
    onDocument,
    words: givenWords,
    phrases,
    placeholder,
    label,
    id,
    onBlur,
    className,
    invalid = false,
}: CodeEditorProps) {
    // Marks, words and a language spec built afresh in each render are the same props while they say the same.
    const marks = useSteady(givenMarks, sameMarks)
    const words = useSteady(givenWords, sameWords)
    const language = useSteady(givenLanguage, sameLanguage)
    const host = useRef<HTMLDivElement>(null)
    const view = useRef<EditorView | null>(null)
    const value = givenValue ?? ''
    const link = doc === undefined ? undefined : sharedLink(doc)
    const report = useRef(onValueChange)
    report.current = onValueChange
    const [address, setAddress] = useState<string | undefined>(() =>
        given === undefined && (language === 'json' || language === 'yaml') ? namedSchema(doc?.text ?? value, language) : undefined,
    )
    const [named, setNamed] = useState<{ address: string; schema: JsonSchema } | undefined>()
    const schema = given ?? (named !== undefined && named.address === address ? named.schema : undefined)
    const [languageReady, setLanguageReady] = useState(0)
    const schemaWords = useWords(SCHEMA_PART)
    const editorWords = useWords(CODE_EDITOR_PART, givenWords)
    // An editor whose Tab indents says how to leave it, to a screen reader, on its editable text.
    const hint = `${useId()}-leave`
    const describedBy = readOnly || variant === 'line' ? undefined : hint
    const props = useRef({
        marks,
        completions,
        languageWords,
        links,
        hover,
        onRun,
        keys,
        schema,
        deferred,
        yamlVersion,
        words,
        schemaWords,
        language,
        resolveSchema,
        onBlur,
        onProblems,
        onDocument,
        onFollowLink,
    })
    props.current = {
        marks,
        completions,
        languageWords,
        links,
        hover,
        onRun,
        keys,
        schema,
        deferred,
        yamlVersion,
        words,
        schemaWords,
        language,
        resolveSchema,
        onBlur,
        onProblems,
        onDocument,
        onFollowLink,
    }
    /** Reads a JSON or YAML document for `onDocument`, a moment after the last edit. */
    const reading = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const readSoon = (editor: EditorView, wait: number) => {
        clearTimeout(reading.current)
        reading.current = setTimeout(() => {
            const { onDocument: hear, language: lang, yamlVersion: version } = props.current
            if (hear === undefined || (lang !== 'json' && lang !== 'yaml') || view.current !== editor) return
            const read = readDocument(editor.state, lang, undefined, version)
            if (read === null || read.broken !== undefined) return
            if (read.documents === undefined) hear(read.value)
            else
                hear(
                    read.value,
                    read.documents.map((document) => document.value),
                )
        }, wait)
    }
    // The problems last reported, so a change of anything else reports nothing.
    const reported = useRef<string | undefined>(undefined)
    const reportProblems = (state: EditorState) => {
        const tell = props.current.onProblems
        if (tell === undefined || checking(state)) return
        const problems = codeProblems(state)
        const key = JSON.stringify(problems)
        if (key === reported.current) return
        reported.current = key
        tell(problems)
    }
    const compartments = useRef({
        language: new Compartment(),
        readOnly: new Compartment(),
        gutter: new Compartment(),
        wrap: new Compartment(),
        keys: new Compartment(),
        search: new Compartment(),
        look: new Compartment(),
        folding: new Compartment(),
        active: new Compartment(),
        size: new Compartment(),
        lint: new Compartment(),
        schema: new Compartment(),
        placeholder: new Compartment(),
        phrases: new Compartment(),
        attributes: new Compartment(),
        follow: new Compartment(),
    })

    const oneLine = variant === 'line'
    const numbered = numberedGiven && !oneLine
    const activeLine = activeGiven !== false && !oneLine
    const activeAlways = activeGiven === 'always' && !oneLine
    const following = onFollowLink !== undefined
    const pathLanguage: PathLanguage = language === 'json' || language === 'yaml' ? language : undefined
    const schemaLanguage: SchemaLanguage | undefined =
        schema !== undefined && (language === 'json' || language === 'yaml') ? language : undefined
    const large = (doc?.length ?? value.length) > LARGE_DOCUMENT
    const diagnosing = schemaLanguage !== undefined || marks.some((mark) => mark.message !== undefined)
    const keyNames = [...(onRun === undefined ? [] : ['Mod-Enter']), ...(oneLine ? ['Enter'] : []), ...Object.keys(keys ?? {})]
        .filter((key, index, all) => all.indexOf(key) === index)
        .join(' ')

    /** Why the schema checker failed to load, while it has; a later check loads it again. */
    const checkFailed = useRef<string | null>(null)
    const checkLoading = useRef(false)
    /** Loads the schema checker, unless it is loading, and draws what it finds, or that it cannot check. */
    const loadChecker = () => {
        if (checkLoading.current || loadedValidate() !== undefined) return
        checkLoading.current = true
        const redraw = () => {
            checkLoading.current = false
            const editor = view.current
            if (editor !== null) editor.dispatch(setDiagnostics(editor.state, diagnose(editor.state)))
        }
        loadValidate().then(
            () => {
                checkFailed.current = null
                redraw()
            },
            (error: unknown) => {
                checkFailed.current = error instanceof Error ? error.message : String(error)
                redraw()
            },
        )
    }
    /** What the schema finds in a state: undefined while the checker loads, an error that it cannot check once it failed to. */
    const schemaFound = (state: EditorState): PathDiagnostic[] | undefined => {
        const { schema: against, words, language: lang, deferred: unchecked, yamlVersion: version } = props.current
        if (against === undefined || (lang !== 'json' && lang !== 'yaml')) return []
        return schemaProblems(
            state,
            lang,
            against,
            loadedValidate(),
            checkFailed.current,
            { ...props.current.schemaWords, ...words },
            unchecked,
            version,
        )
    }
    /** Whether the schema checker is still loading for a schema, so the problems are not known yet. */
    const checking = (state: EditorState) => schemaFound(state) === undefined

    /**
     * Every diagnostic the editor shows: the marks with a message and what the schema finds, or
     * that it cannot check the document once the schema checker failed to load.
     */
    const diagnose = (state: EditorState): Diagnostic[] => {
        const { marks: given, language: lang } = props.current
        const found: PathDiagnostic[] = markDiagnostics(state, given, lang === 'json' || lang === 'yaml' ? lang : undefined)
        // A checker that failed to load is tried again as the document is checked again.
        if (checkFailed.current !== null) loadChecker()
        return [...found, ...(schemaFound(state) ?? [])]
    }

    const extensions = {
        active: () =>
            activeLine
                ? [highlightActiveLine(), activeAlways ? EditorView.editorAttributes.of({ class: 'cm-activeLine-always' }) : []]
                : [],
        follow: () => (following && !large ? followLinks(() => props.current.onFollowLink) : []),
        keys: () =>
            Prec.highest(
                keymap.of(
                    keyNames
                        .split(' ')
                        .filter((key) => key !== '')
                        .map((key) => ({
                            key,
                            preventDefault: true,
                            run: (editor: EditorView) => {
                                const { onRun: run, keys: bound } = props.current
                                const handler = bound?.[key] ?? (key === 'Mod-Enter' || (key === 'Enter' && oneLine) ? run : undefined)
                                // A line's Enter never breaks it, run or not.
                                if (handler === undefined) return key === 'Enter' && oneLine
                                handler(editor.state.doc.toString())
                                return true
                            },
                        })),
                ),
            ),
        search: () => (search ? [searchPanel({ top: true }), keymap.of(searchKeymap)] : []),
        look: () => (large ? [] : [bracketColors ? colorBrackets : [], indentGuides ? drawGuides : []]),
        folding: () => (folding && !large ? [codeFolding(), foldGutter(), keymap.of(FOLD_KEYS)] : []),
        lint: () => (diagnosing ? [lintGutter(), linter((editor) => diagnose(editor.state), { delay: 300 })] : []),
        schema: () => {
            if (schemaLanguage === undefined) return []
            // One source for the life of the configuration: the autocompletion restarts when its sources change.
            const data = [
                {
                    autocomplete: schemaCompletion(
                        () => props.current.schema,
                        schemaLanguage,
                        () => ({ ...props.current.schemaWords, ...props.current.words }),
                        yamlVersion,
                    ),
                },
            ]
            return [
                EditorState.languageData.of(() => data),
                hoverTooltip(
                    schemaHover(() => props.current.schema, schemaLanguage, yamlVersion),
                    { hoverTime: 300 },
                ),
            ]
        },
    }

    useEffect(() => {
        if (host.current === null) return
        const parts = compartments.current
        const given = [{ autocomplete: complete }]
        // A shared document keeps the history; the keys reach it rather than a history of the editor's own.
        const shared: Extension =
            link === undefined
                ? []
                : Prec.high(
                      keymap.of([
                          { key: 'Mod-z', run: (editor) => !editor.state.readOnly && link.history('undo', editor), preventDefault: true },
                          {
                              key: 'Mod-y',
                              mac: 'Mod-Shift-z',
                              run: (editor) => !editor.state.readOnly && link.history('redo', editor),
                              preventDefault: true,
                          },
                          {
                              linux: 'Ctrl-Shift-z',
                              run: (editor) => !editor.state.readOnly && link.history('redo', editor),
                              preventDefault: true,
                          },
                      ]),
                  )
        const editor = new EditorView({
            parent: host.current,
            dispatchTransactions: (transactions, editor) => {
                editor.update(transactions)
                link?.forward(transactions, editor)
            },
            state: EditorState.create({
                doc: doc?.text ?? value,
                selection: link?.selection(),
                extensions: [
                    shared,
                    parts.gutter.of(numbered ? [lineNumbers(), ...(activeLine ? [highlightActiveLineGutter()] : [])] : []),
                    parts.folding.of(extensions.folding()),
                    parts.look.of(extensions.look()),
                    parts.wrap.of(wrap ? EditorView.lineWrapping : []),
                    parts.keys.of(extensions.keys()),
                    oneLine ? keepOneLine : [],
                    link === undefined ? history() : [],
                    drawSelection(),
                    indentOnInput(),
                    bracketMatching(),
                    parts.active.of(extensions.active()),
                    parts.follow.of(extensions.follow()),
                    syntaxHighlighting(HIGHLIGHT),
                    autocompletion({
                        icons: true,
                        override: [offer],
                        optionClass: (option) =>
                            (option as { deprecated?: boolean }).deprecated === true ? 'cm-completion-deprecated' : '',
                    }),
                    // One line, as a query bar, has nothing to indent: its Tab moves on, as a field's does.
                    keymap.of([
                        ...completionKeymap,
                        ...defaultKeymap,
                        ...(link === undefined ? historyKeymap : []),
                        ...(oneLine ? [] : [indentWithTab]),
                    ]),
                    parts.search.of(extensions.search()),
                    parts.language.of(languageExtension(language)),
                    parts.schema.of(extensions.schema()),
                    parts.lint.of(extensions.lint()),
                    parts.readOnly.of(codeReadOnly(readOnly)),
                    parts.size.of(SIZES[size]),
                    marksField,
                    EditorState.languageData.of(() => given),
                    hoverTooltip(describe, { hoverTime: 300 }),
                    THEME,
                    parts.phrases.of(phrases === undefined ? [] : EditorState.phrases.of(phrases)),
                    parts.placeholder.of(placeholder !== undefined ? placeholderText(placeholder) : []),
                    parts.attributes.of(contentAttributes(label, id, describedBy)),
                    EditorView.domEventHandlers({ blur: () => void props.current.onBlur?.() }),
                    EditorView.updateListener.of((update) => {
                        if (update.transactions.length > 0) reportProblems(update.state)
                        if (!update.docChanged) return
                        const text = update.state.doc.toString()
                        // A new `value` put in is the app's own; only an edit made here is reported.
                        if (editedHere(update.transactions)) report.current?.(text)
                        readSoon(update.view, 300)
                        const lang = props.current.language
                        if (lang === 'json' || lang === 'yaml') setAddress(namedSchema(text, lang))
                    }),
                ],
            }),
        })
        view.current = editor
        const detach = link?.attach(editor)
        editor.dispatch({ effects: setMarks.of({ marks, language: pathLanguage }) })
        if (diagnosing) editor.dispatch(setDiagnostics(editor.state, diagnose(editor.state)))
        reportProblems(editor.state)
        readSoon(editor, 0)
        if (search && defaultSearch !== undefined) {
            openSearchPanel(editor)
            editor.dispatch({ effects: setSearchQuery.of(new SearchQuery({ search: defaultSearch })) })
        }
        return () => {
            clearTimeout(reading.current)
            detach?.()
            editor.destroy()
            view.current = null
        }
        // The editor is made once; later prop changes are dispatched by the effects below.
    }, [])

    /** The names of a `[[link]]` being typed, or else the words the caller offers for the word being typed. */
    /**
     * Every source's words at once, the app's first: a language's or a schema's word with the label of
     * one the app gives is left out, and the language's words go when `languageWords` is false.
     */
    async function offer(context: CompletionContext): Promise<CompletionResult | null> {
        const sources = context.state
            .languageDataAt<CompletionSource | readonly (string | Completion)[]>('autocomplete', context.pos)
            .filter((source): source is CompletionSource => typeof source === 'function' && source !== complete)
        const [own, ...others] = await Promise.all([complete(context), ...sources.map((source) => source(context))])
        if (own !== null && own !== undefined && 'options' in own && own.options.length > 0 && others.every((other) => !other)) return own
        const taken = new Set((own?.options ?? []).map((option) => option.label))
        const kept = others.filter((other): other is CompletionResult => other !== null && other !== undefined)
        // The language's own words are those of a source other than the schema's, which answers only for JSON and YAML.
        const theirs = props.current.languageWords === false && props.current.schema === undefined ? [] : kept
        const results = [
            ...(own === null || own === undefined ? [] : [own]),
            ...theirs.map((other) => ({ ...other, options: other.options.filter((option) => !taken.has(option.label)) })),
        ]
        const from = results[0]?.from
        if (from === undefined) return null
        const options = results.filter((result) => result.from === from).flatMap((result) => result.options)
        return options.length === 0 ? null : { from, options, validFor: results.length === 1 ? results[0].validFor : undefined }
    }

    async function complete(context: CompletionContext): Promise<CompletionResult | null> {
        const offered = props.current.links
        if (offered !== undefined) {
            const linked = await linkCompletions(context, offered)
            if (linked !== null) return linked
        }
        const given = props.current.completions
        if (given === undefined) return null
        const word = context.matchBefore(/[$@]?\w*/)
        if (word === null) return null
        const afterDot = context.state.sliceDoc(word.from - 1, word.from) === '.'
        if (word.from === word.to && !context.explicit && !afterDot) return null
        const before = context.state.sliceDoc(context.state.doc.lineAt(word.from).from, word.from)
        const list = typeof given === 'function' ? await given(word.text, { before }) : given
        return { from: word.from, options: list.map(toCompletion), validFor: /^[$@]?\w*$/ }
    }

    /** The caller's words on the word under the pointer, drawn in a tooltip. */
    function describe(editor: EditorView, pos: number) {
        const describeWord = props.current.hover
        if (describeWord === undefined) return null
        const word = wordAt(editor.state, pos)
        if (word === null) return null
        const content = describeWord(word.text)
        if (content === null || content === undefined || content === false || content === '') return null
        return {
            pos: word.from,
            end: word.to,
            above: true,
            create: () => {
                const dom = document.createElement('div')
                dom.className = 'cm-hover'
                if (typeof content === 'string' || typeof content === 'number') {
                    dom.textContent = String(content)
                    return { dom }
                }
                const root = createRoot(dom)
                flushSync(() => root.render(content))
                return { dom, destroy: () => queueMicrotask(() => root.unmount()) }
            },
        }
    }

    useEffect(() => {
        const editor = view.current
        if (editor === null || doc !== undefined || editor.state.doc.toString() === value) return
        editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: value }, annotations: fromValue.of(true) })
    }, [value])

    useEffect(() => {
        view.current?.dispatch({
            effects: [
                compartments.current.placeholder.reconfigure(placeholder !== undefined ? placeholderText(placeholder) : []),
                compartments.current.phrases.reconfigure(phrases === undefined ? [] : EditorState.phrases.of(phrases)),
                compartments.current.attributes.reconfigure(contentAttributes(label, id, describedBy)),
            ],
        })
    }, [placeholder, phrases, label, id, describedBy])

    useEffect(() => {
        view.current?.dispatch({ effects: compartments.current.language.reconfigure(languageExtension(language)) })
        if (!isLazy(language) || loaded.has(language)) return
        let live = true
        loadCodeLanguage(language).then(
            () => {
                if (live) setLanguageReady((count) => count + 1)
            },
            () => undefined,
        )
        return () => {
            live = false
        }
    }, [language])

    // A plugin's language installed again, as with a server's names, replaces the one shown.
    useEffect(() => {
        if (typeof language !== 'string' || language in NAMED || isLazy(language)) return
        return onPluginsChange(() =>
            view.current?.dispatch({ effects: compartments.current.language.reconfigure(languageExtension(language)) }),
        )
    }, [language])

    // A language that loaded after the editor was made is put in once it is there.
    useEffect(() => {
        if (languageReady > 0) view.current?.dispatch({ effects: compartments.current.language.reconfigure(languageExtension(language)) })
    }, [languageReady])

    useEffect(() => {
        if (language !== 'json' && language !== 'yaml') setAddress(undefined)
        else setAddress(namedSchema(view.current?.state.doc.toString() ?? value, language))
    }, [language])

    // The schema a document names is found once per address, and an address being typed only once
    // typing pauses, so a resolver that fetches is not sent each character; the 2020-12 dialect is the checker's own.
    const resolvedOnce = useRef(false)
    useEffect(() => {
        const first = !resolvedOnce.current
        resolvedOnce.current = true
        if (given !== undefined || address === undefined) return
        let live = true
        const resolve = () => {
            const find = props.current.resolveSchema
            Promise.resolve(find?.(address))
                .then((found) => found ?? (address.replace(/#$/, '') === DRAFT_2020 ? { $id: DRAFT_2020 } : undefined))
                .then(
                    (found) => {
                        if (live) setNamed(found === undefined ? undefined : { address, schema: found })
                    },
                    () => undefined,
                )
        }
        const timer = first ? undefined : setTimeout(resolve, RESOLVE_PAUSE)
        if (first) resolve()
        return () => {
            live = false
            clearTimeout(timer)
        }
    }, [address, given === undefined])

    useEffect(() => {
        const editor = view.current
        if (editor === null || reveal === null || reveal === undefined) return
        const lang = props.current.language
        let at =
            reveal.path !== undefined && (lang === 'json' || lang === 'yaml')
                ? pathRange(editor.state, lang, reveal.path)
                : range(editor.state, reveal)
        if (
            at === null &&
            reveal.from === undefined &&
            reveal.line !== undefined &&
            reveal.line >= 1 &&
            reveal.line <= editor.state.doc.lines
        ) {
            const line = editor.state.doc.line(reveal.line)
            at = { from: line.from, to: line.to }
        }
        if (at === null) return
        editor.dispatch({
            selection: { anchor: at.from, head: at.to },
            effects: EditorView.scrollIntoView(at.from, { y: 'center' }),
        })
        editor.focus()
    }, [reveal])

    useEffect(() => {
        view.current?.dispatch({
            effects: compartments.current.readOnly.reconfigure(codeReadOnly(readOnly)),
        })
    }, [readOnly])

    useEffect(() => {
        view.current?.dispatch({
            effects: [
                compartments.current.gutter.reconfigure(
                    numbered ? [lineNumbers(), ...(activeLine ? [highlightActiveLineGutter()] : [])] : [],
                ),
                compartments.current.active.reconfigure(extensions.active()),
            ],
        })
    }, [numbered, activeLine, activeAlways])

    useEffect(() => {
        view.current?.dispatch({ effects: compartments.current.follow.reconfigure(extensions.follow()) })
    }, [following, large])

    useEffect(() => {
        view.current?.dispatch({ effects: compartments.current.wrap.reconfigure(wrap ? EditorView.lineWrapping : []) })
    }, [wrap])

    useEffect(() => {
        view.current?.dispatch({ effects: compartments.current.keys.reconfigure(extensions.keys()) })
    }, [keyNames])

    useEffect(() => {
        view.current?.dispatch({ effects: compartments.current.search.reconfigure(extensions.search()) })
    }, [search])

    useEffect(() => {
        view.current?.dispatch({ effects: compartments.current.folding.reconfigure(extensions.folding()) })
    }, [folding, large])

    useEffect(() => {
        view.current?.dispatch({ effects: compartments.current.look.reconfigure(extensions.look()) })
    }, [bracketColors, indentGuides, large])

    useEffect(() => {
        view.current?.dispatch({ effects: compartments.current.size.reconfigure(SIZES[size]) })
    }, [size])

    useEffect(() => {
        view.current?.dispatch({ effects: compartments.current.schema.reconfigure(extensions.schema()) })
    }, [schemaLanguage, yamlVersion])

    // The schema checker loads with the first schema; what it finds is drawn as soon as it is there.
    useEffect(() => {
        if (schemaLanguage !== undefined) loadChecker()
    }, [schemaLanguage])

    useEffect(() => {
        view.current?.dispatch({ effects: compartments.current.lint.reconfigure(extensions.lint()) })
    }, [diagnosing])

    useEffect(() => {
        const editor = view.current
        if (editor === null) return
        editor.dispatch({ effects: setMarks.of({ marks, language: pathLanguage }) })
        if (diagnosing) editor.dispatch(setDiagnostics(editor.state, diagnose(editor.state)))
        else if (diagnosticCount(editor.state) > 0) editor.dispatch(setDiagnostics(editor.state, []))
    }, [marks, schema, words, language, yamlVersion])

    return (
        <div
            ref={host}
            data-slot="code-editor"
            aria-invalid={invalid || undefined}
            className={cn(
                'overflow-hidden [&_.cm-editor]:h-full',
                variant === 'pane'
                    ? 'h-full min-h-0 bg-background [--editor-paper:var(--background)]'
                    : [
                          'rounded-control border border-input bg-field [--editor-paper:var(--field)] focus-within:border-ring/80',
                          invalid && ISSUE_WITHIN_EDGE.critical,
                      ],
                variant === 'field' && 'min-h-24',
                oneLine &&
                    'h-(--density-control) max-md:min-h-finger [&_.cm-content]:py-0 [&_.cm-scroller]:items-center [&_.cm-scroller]:overflow-y-hidden',
                readOnly &&
                    variant !== 'pane' &&
                    'bg-(--editor-paper) [--editor-paper:color-mix(in_oklab,var(--muted)_40%,var(--background))]',
                className,
            )}
        >
            {describedBy !== undefined && (
                <span id={describedBy} className="sr-only">
                    {editorWords.leave}
                </span>
            )}
        </div>
    )
}

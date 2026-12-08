import { EditorState, type Extension, StateField } from '@codemirror/state'
import { forEachDiagnostic } from '@codemirror/lint'
import type { PathDiagnostic } from './code/schema'
import {
    type StreamParser,
    LanguageSupport,
    StreamLanguage,
    foldCode,
    unfoldCode,
    foldAll,
    unfoldAll,
    foldKeymap,
} from '@codemirror/language'
import { pluginLanguageForMediaType } from '../lib/plugins'
import type { WordsPart } from '../lib/words'
import { type KeyBinding as EditorKey, EditorView, type DecorationSet, Decoration } from '@codemirror/view'
import type { Completion, CompletionContext, CompletionResult } from '@codemirror/autocomplete'
import { type WikiLink, wikiLinksIn } from '../lib/wiki-links'
import type { CodeProblem, CodeLanguageName, CodeEditorWords, CodeLinks, CodeLanguage, CodeCompletion } from './CodeEditor'

export { SCHEMA_MESSAGES, SCHEMA_PART, SCHEMA_WORDS, sayIssue } from './code/schema'
export { createSharedDocument } from './code/shared.shared'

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

/** A language built from a stream parser, to pass as `language`. */
export function defineLanguage<State>(spec: StreamParser<State> & { name: string }): LanguageSupport {
    return new LanguageSupport(StreamLanguage.define(spec))
}

export type LazyLanguage = 'sql' | 'shell' | 'jinja'

/** The languages loaded the first time an editor shows one, so an app that never does carries none of them. */
const LAZY: Record<LazyLanguage, () => Promise<Extension>> = {
    sql: () => import('@codemirror/lang-sql').then((module) => module.sql()),
    shell: () => import('@codemirror/legacy-modes/mode/shell').then((module) => new LanguageSupport(StreamLanguage.define(module.shell))),
    jinja: () => import('@codemirror/legacy-modes/mode/jinja2').then((module) => new LanguageSupport(StreamLanguage.define(module.jinja2))),
}

export const loaded = new Map<LazyLanguage, Extension>()

export const isLazy = (language: CodeLanguage): language is LazyLanguage => typeof language === 'string' && language in LAZY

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

export const CODE_EDITOR_WORDS: CodeEditorWords = {
    leave: 'Tab indents. Press Escape, then Tab, to move on.',
}

/** Where a catalog holds a code editor's own words. */
export const CODE_EDITOR_PART: WordsPart<CodeEditorWords> = { id: 'codeEditor', words: CODE_EDITOR_WORDS }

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

export function toCompletion(item: CodeCompletion): Completion {
    return { label: item.label, detail: item.detail, info: item.docs, type: item.kind, apply: item.apply }
}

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
export const followField = StateField.define<{ links: readonly WikiLink[]; set: DecorationSet }>({
    create: (state) => linkMarks(state.doc.toString()),
    update: (value, transaction) => (transaction.docChanged ? linkMarks(transaction.newDoc.toString()) : value),
    provide: (field) => EditorView.decorations.from(field, (value) => value.set),
})

function linkMarks(text: string): { links: readonly WikiLink[]; set: DecorationSet } {
    const links = wikiLinksIn(text)
    const mark = Decoration.mark({ class: 'cm-wikiLink' })
    return { links, set: Decoration.set(links.map((link) => mark.range(link.from, link.to))) }
}

/** The `[[link]]` under a position in the document, if any. */
export function wikiLinkAt(state: EditorState, pos: number): WikiLink | undefined {
    return state.field(followField, false)?.links.find((link) => link.from <= pos && pos < link.to)
}

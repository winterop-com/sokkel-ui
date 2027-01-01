import * as React from 'react'
import type { GrammarState, HighlighterCore, LanguageInput, ThemeRegistration } from 'shiki/core'

import { ansiCss, parseAnsi, type AnsiStyle } from './ansi'

// The languages the highlighter knows. Each one loads the first time it is used.
const languages: Record<string, LanguageInput> = {
    bash: () => import('shiki/langs/shellscript.mjs'),
    c: () => import('shiki/langs/c.mjs'),
    cpp: () => import('shiki/langs/cpp.mjs'),
    csharp: () => import('shiki/langs/csharp.mjs'),
    css: () => import('shiki/langs/css.mjs'),
    dart: () => import('shiki/langs/dart.mjs'),
    diff: () => import('shiki/langs/diff.mjs'),
    dockerfile: () => import('shiki/langs/docker.mjs'),
    go: () => import('shiki/langs/go.mjs'),
    hcl: () => import('shiki/langs/hcl.mjs'),
    html: () => import('shiki/langs/html.mjs'),
    java: () => import('shiki/langs/java.mjs'),
    javascript: () => import('shiki/langs/javascript.mjs'),
    jq: () => import('./jq-grammar'),
    json: () => import('shiki/langs/json.mjs'),
    jsx: () => import('shiki/langs/jsx.mjs'),
    just: () => import('shiki/langs/just.mjs'),
    kotlin: () => import('shiki/langs/kotlin.mjs'),
    lua: () => import('shiki/langs/lua.mjs'),
    makefile: () => import('shiki/langs/make.mjs'),
    markdown: () => import('shiki/langs/markdown.mjs'),
    php: () => import('shiki/langs/php.mjs'),
    proto: () => import('shiki/langs/proto.mjs'),
    python: () => import('shiki/langs/python.mjs'),
    ruby: () => import('shiki/langs/ruby.mjs'),
    rust: () => import('shiki/langs/rust.mjs'),
    scala: () => import('shiki/langs/scala.mjs'),
    scss: () => import('shiki/langs/scss.mjs'),
    sql: () => import('shiki/langs/sql.mjs'),
    swift: () => import('shiki/langs/swift.mjs'),
    toml: () => import('shiki/langs/toml.mjs'),
    tsx: () => import('shiki/langs/tsx.mjs'),
    typescript: () => import('shiki/langs/typescript.mjs'),
    xml: () => import('shiki/langs/xml.mjs'),
    yaml: () => import('shiki/langs/yaml.mjs'),
    zig: () => import('shiki/langs/zig.mjs'),
}

const aliases: Record<string, string> = {
    'c#': 'csharp',
    'c++': 'cpp',
    cc: 'cpp',
    cfg: 'toml',
    cjs: 'javascript',
    console: 'bash',
    containerfile: 'dockerfile',
    cs: 'csharp',
    csx: 'csharp',
    cts: 'typescript',
    cxx: 'cpp',
    docker: 'dockerfile',
    env: 'toml',
    gemfile: 'ruby',
    gemspec: 'ruby',
    geojson: 'json',
    golang: 'go',
    gradle: 'java',
    groovy: 'java',
    h: 'c',
    hh: 'cpp',
    hpp: 'cpp',
    htm: 'html',
    hxx: 'cpp',
    ini: 'toml',
    js: 'javascript',
    json5: 'json',
    jsonc: 'json',
    jsonl: 'json',
    justfile: 'just',
    ksh: 'bash',
    kt: 'kotlin',
    kts: 'kotlin',
    less: 'scss',
    lock: 'toml',
    m: 'c',
    mak: 'makefile',
    make: 'makefile',
    md: 'markdown',
    mjs: 'javascript',
    mk: 'makefile',
    mm: 'c',
    mts: 'typescript',
    ndjson: 'json',
    objc: 'c',
    'objective-c': 'c',
    patch: 'diff',
    properties: 'toml',
    protobuf: 'proto',
    py: 'python',
    pyi: 'python',
    pyw: 'python',
    rake: 'ruby',
    rakefile: 'ruby',
    rb: 'ruby',
    rs: 'rust',
    sc: 'scala',
    sh: 'bash',
    shell: 'bash',
    shellscript: 'bash',
    svg: 'xml',
    terraform: 'hcl',
    tf: 'hcl',
    tfvars: 'hcl',
    ts: 'typescript',
    xhtml: 'html',
    yml: 'yaml',
    zon: 'zig',
    zsh: 'bash',
}

/**
 * Adds a language for the highlighter, under `name` and any `aliases`. The highlighter colors it in
 * `Code`, in the fences of `Markdown` and in every other part with highlighting.
 *
 * `grammar` is a Shiki language (a TextMate grammar). It is the grammar itself, or a function that
 * imports it, such as `() => import('shiki/langs/elixir.mjs')`. The function runs the first time code in
 * that language is drawn. The `name` of the grammar must be `name` or one of its own aliases. If you
 * register a name again, the new grammar applies to code that is not yet drawn in it.
 */
export function registerLanguage(name: string, grammar: LanguageInput, options: { aliases?: readonly string[] } = {}): void {
    const key = name.toLowerCase()
    languages[key] = grammar
    for (const alias of options.aliases ?? []) aliases[alias.toLowerCase()] = key
}

const color = (role: string) => `var(--code-${role})`

/**
 * The one theme: every TextMate scope drawn in a `code-*` token, so code follows the theme and
 * scheme around it with no second pass. Text no scope names takes the color around it.
 */
const THEME_NAME = 'sokkel'

const THEME: ThemeRegistration = {
    name: THEME_NAME,
    type: 'light',
    fg: 'inherit',
    bg: 'transparent',
    settings: [
        { settings: { foreground: 'inherit', background: 'transparent' } },
        {
            scope: ['comment', 'punctuation.definition.comment', 'string.comment'],
            settings: { foreground: color('comment'), fontStyle: 'italic' },
        },
        {
            scope: ['keyword', 'storage', 'storage.type', 'storage.modifier', 'keyword.control'],
            settings: { foreground: color('keyword') },
        },
        {
            scope: ['keyword.operator', 'keyword.operator.word', 'punctuation.accessor', 'punctuation.separator.key-value'],
            settings: { foreground: color('operator') },
        },
        {
            scope: ['punctuation', 'meta.brace', 'punctuation.definition.tag', 'punctuation.section.embedded'],
            settings: { foreground: color('punctuation') },
        },
        {
            scope: ['string', 'punctuation.definition.string', 'string.quoted', 'string.unquoted', 'markup.inline.raw', 'markup.raw'],
            settings: { foreground: color('string') },
        },
        { scope: ['string.regexp', 'constant.character.escape', 'constant.other.placeholder'], settings: { foreground: color('regexp') } },
        { scope: ['constant.numeric', 'keyword.other.unit'], settings: { foreground: color('number') } },
        {
            scope: ['constant.language', 'constant.other', 'support.constant', 'variable.other.constant', 'variable.other.enummember'],
            settings: { foreground: color('constant') },
        },
        {
            scope: ['entity.name.function', 'support.function', 'meta.function-call entity.name.function', 'variable.function'],
            settings: { foreground: color('function') },
        },
        {
            scope: [
                'variable.parameter',
                'variable.language',
                'variable.other.normal',
                'variable.other.special',
                'variable.other.positional',
                'variable.other.bracket',
                'variable.other.jq',
                'punctuation.definition.variable',
            ],
            settings: { foreground: color('variable') },
        },
        {
            scope: [
                'entity.name.type',
                'entity.name.class',
                'entity.name.namespace',
                'entity.other.inherited-class',
                'support.type',
                'support.class',
                'storage.type.primitive',
                'meta.type.annotation entity.name.type',
            ],
            settings: { foreground: color('type') },
        },
        {
            scope: [
                'variable.other.property',
                'variable.other.object.property',
                'meta.object-literal.key',
                'support.type.property-name',
                'entity.name.tag.yaml',
                'meta.mapping.key string',
                'support.variable.property',
                'variable.other.key.toml',
                'variable.declaration.hcl variable.other.readwrite.hcl',
                'meta.mapping.key.hcl variable.other.readwrite.hcl',
            ],
            settings: { foreground: color('property') },
        },
        { scope: ['entity.name.tag', 'meta.tag.sgml'], settings: { foreground: color('tag') } },
        { scope: ['entity.other.attribute-name'], settings: { foreground: color('attribute') } },
        {
            scope: ['markup.heading', 'entity.name.section', 'markup.heading entity.name'],
            settings: { foreground: color('heading'), fontStyle: 'bold' },
        },
        { scope: ['markup.underline.link', 'string.other.link', 'markup.link'], settings: { foreground: color('link') } },
        { scope: ['markup.inserted', 'punctuation.definition.inserted'], settings: { foreground: color('inserted') } },
        { scope: ['markup.deleted', 'punctuation.definition.deleted'], settings: { foreground: color('deleted') } },
        { scope: ['meta.diff.range', 'meta.diff.header', 'meta.diff.index'], settings: { foreground: color('type') } },
        { scope: ['markup.bold', 'strong'], settings: { fontStyle: 'bold' } },
        { scope: ['markup.italic', 'emphasis'], settings: { fontStyle: 'italic' } },
        { scope: ['invalid', 'invalid.illegal'], settings: { foreground: color('invalid') } },
    ],
}

let highlighter: Promise<HighlighterCore> | undefined

/**
 * How many of the grammars' patterns have run. The engine compiles a pattern the first time it runs,
 * which on JavaScriptCore (Safari) can take tens of milliseconds a pattern, so a first line can
 * outlast the time limit on compiling alone; `highlight` colors again while a pass ran a new one.
 */
let compiled = 0

/** Shiki and its regex engine, fetched with the first code drawn, so a page with no code fetches neither. */
function getHighlighter() {
    highlighter ??= Promise.all([import('shiki/core'), import('shiki/engine/javascript')]).then(
        ([{ createHighlighterCore }, { createJavaScriptRegexEngine, defaultJavaScriptRegexConstructor }]) =>
            createHighlighterCore({
                themes: [THEME],
                langs: [],
                engine: createJavaScriptRegexEngine({
                    forgiving: true,
                    regexConstructor: (pattern) => {
                        const regex = defaultJavaScriptRegexConstructor(pattern)
                        // The engine compiles a pattern on its first run, which is counted.
                        const run = regex.exec
                        regex.exec = function (this: RegExp, text: string) {
                            regex.exec = run
                            compiled += 1
                            return run.call(this, text)
                        }
                        return regex
                    },
                }),
            }),
    )
    highlighter.catch(() => {
        highlighter = undefined
    })

    return highlighter
}

function getLanguage(language: string): string | null {
    const name = language.toLowerCase()

    if (name === 'ansi' || Object.hasOwn(languages, name)) {
        return name
    }

    return Object.hasOwn(aliases, name) ? (aliases[name] ?? null) : null
}

/** The state at the end of highlighted code: the state of the grammar, and the depth of the brackets. */
export interface CodeState {
    grammar: GrammarState
    depth: number
}

/**
 * The state of the highlighter after a piece of code. It is the state of the code, or the current
 * style for ANSI output.
 */
export type HighlightState = CodeState | AnsiStyle

const isCode = (state: HighlightState | undefined): state is CodeState => state !== undefined && 'grammar' in state

/** Text a bracket inside it is not a bracket of the code's. */
const QUOTED = new Set([color('string'), color('comment'), color('regexp')])
const OPENING = '([{'
const CLOSING = ')]}'

/** ANSI output, line by line, each run in the style its escapes set. */
function highlightAnsi(code: string, state?: HighlightState) {
    const { segments, style } = parseAnsi(code, state !== undefined && !isCode(state) ? state : {})
    const lines: React.ReactNode[][] = [[]]
    for (const segment of segments) {
        segment.text.split('\n').forEach((part, index) => {
            if (index > 0) lines.push([])
            if (part === '') return
            const line = lines[lines.length - 1]
            line.push(
                <span key={line.length} style={ansiCss(segment.style) as React.CSSProperties}>
                    {part}
                </span>,
            )
        })
    }
    return { lines: lines as React.ReactNode[], state: style as HighlightState }
}

const FONT_STYLE = { italic: 1, bold: 2, underline: 4 } as const

/** The longest line the highlighter colors; a longer one is drawn plain. */
const MAX_LINE_LENGTH = 20_000

/** How long one line may take to color, in milliseconds, its patterns' compiling left out; the rest of a slower line is drawn plain. */
const LINE_TIME_LIMIT = 1_000

/** The most times one piece of code is colored while its passes compile patterns, a bound the grammars never reach. */
const MAX_PASSES = 50

// The languages whose grammar has been run once, so its first patterns are compiled.
const warmed = new Set<string>()

// Loads a language and returns a highlighter for it, or null for a language
// that is not listed.
export async function loadHighlighter(language: string) {
    const lang = getLanguage(language)

    if (!lang) {
        return null
    }

    if (lang === 'ansi') {
        return { highlight: highlightAnsi }
    }

    const shiki = await getHighlighter()

    if (!shiki.getLoadedLanguages().includes(lang)) {
        await shiki.loadLanguage(languages[lang])
    }

    if (!shiki.getLoadedLanguages().includes(lang)) {
        return null
    }

    // The first line in a language compiles its grammar's patterns, which on a busy machine can outlast
    // the time limit, so a short line is colored once with no limit before any code is.
    if (!warmed.has(lang)) {
        shiki.codeToTokens('a = 1', { lang, theme: THEME_NAME, tokenizeTimeLimit: 0 })
        warmed.add(lang)
    }

    return {
        // Returns one React node per line, and the state after the last line.
        // Pass that state back to continue where the code left off. Bracket
        // pairs take code-bracket-1 to 3 by how deeply they nest.
        highlight(code: string, state?: HighlightState) {
            const tokenize = () =>
                shiki.codeToTokens(code, {
                    lang,
                    theme: THEME_NAME,
                    grammarState: isCode(state) ? state.grammar : undefined,
                    // A grammar chosen by the text being drawn cannot hold the page: a line that takes too
                    // long, or is too long to color (minified code), is drawn plain from there on.
                    tokenizeTimeLimit: LINE_TIME_LIMIT,
                    tokenizeMaxLineLength: MAX_LINE_LENGTH,
                }).tokens
            // The limit is for matching, not for compiling the patterns a line meets first: while a pass
            // compiled any and took long enough for the limit to have stopped a line, color again with
            // them compiled. A pass that compiles none is the last, so a line that is slow to match is
            // still drawn plain from where the limit stopped it.
            let tokens: ReturnType<typeof tokenize> = []
            for (let pass = 0; pass < MAX_PASSES; pass++) {
                const before = compiled
                const started = performance.now()
                tokens = tokenize()
                if (compiled === before || performance.now() - started <= LINE_TIME_LIMIT) break
            }
            let depth = isCode(state) ? state.depth : 0
            const bracket = (char: string, key: string) => {
                const closing = CLOSING.includes(char)
                if (closing) depth = Math.max(0, depth - 1)
                const span = (
                    <span key={key} style={{ color: color(`bracket-${String((depth % 3) + 1)}`) }}>
                        {char}
                    </span>
                )
                if (!closing) depth += 1
                return span
            }

            const lines = tokens.map((line) =>
                line.flatMap((token, index) => {
                    const font = token.fontStyle ?? 0
                    const style: React.CSSProperties = {}
                    if (token.color !== undefined && token.color !== 'inherit') style.color = token.color
                    if (font & FONT_STYLE.italic) style.fontStyle = 'italic'
                    if (font & FONT_STYLE.bold) style.fontWeight = 600
                    if (font & FONT_STYLE.underline) style.textDecorationLine = 'underline'
                    if (QUOTED.has(token.color ?? '') || !/[()[\]{}]/.test(token.content)) {
                        return [
                            <span key={index} style={style}>
                                {token.content}
                            </span>,
                        ]
                    }
                    return token.content
                        .split(/([()[\]{}])/)
                        .filter((part) => part !== '')
                        .map((part, at) =>
                            OPENING.includes(part) || CLOSING.includes(part) ? (
                                bracket(part, `${String(index)}.${String(at)}`)
                            ) : (
                                <span key={`${String(index)}.${String(at)}`} style={style}>
                                    {part}
                                </span>
                            ),
                        )
                }),
            )

            return { lines, state: { grammar: shiki.getLastGrammarState(tokens), depth } as HighlightState }
        },
    }
}

/** Whether the highlighter colors a language. Code in any other language is plain. */
export function hasLanguage(language: string): boolean {
    return getLanguage(language) !== null
}

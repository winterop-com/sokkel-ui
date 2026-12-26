import type { ReactNode } from 'react'
import { splitFrontmatter, parseTree, treeText, type MarkdownTree, nodesOf, type MarkdownNode } from '../lib/markdown-parse'
import type { WordsPart } from '../lib/words'
import type { MarkdownHeading, MarkdownWords } from './markdown-view'

export { splitFrontmatter } from '../lib/markdown-parse'

/** The text inside a node, through any wrapping elements. */
export function text(node: ReactNode): string {
    if (node === null || node === undefined || typeof node === 'boolean') return ''
    if (typeof node === 'string' || typeof node === 'number') return String(node)
    if (Array.isArray(node)) return node.map(text).join('')
    if (typeof node === 'object' && 'props' in node) return text((node as { props?: { children?: ReactNode } }).props?.children)
    return ''
}

/** The id of a heading with `anchors`. It is the heading's text in lowercase, with dashes for spaces and no punctuation. */
export function headingId(text: string): string {
    return text
        .toLowerCase()
        .trim()
        .replace(/[^\p{L}\p{M}\p{N}\s-]/gu, '')
        .replace(/\s+/g, '-')
}

/**
 * Gives each heading id once: the first heading of a text keeps it, and each later one with the
 * same text takes `-1`, `-2` and so on after it, as GitHub numbers them.
 */
export function uniqueIds(): (id: string) => string {
    const taken = new Map<string, number>()
    return (id) => {
        let out = id
        while (taken.has(out)) {
            const count = (taken.get(id) ?? 0) + 1
            taken.set(id, count)
            out = `${id}-${String(count)}`
        }
        taken.set(out, 0)
        return out
    }
}

/** A setext heading's underline: `===` under a level 1 heading, `---` under a level 2 one. */
const SETEXT = /^ {0,3}(=+|-+)\s*$/

/**
 * A line written as a `#` heading: its level and its text without the closing `#`s, or null. Read
 * by hand rather than by one pattern, so a long line takes time in step with its length.
 */
function atxHeading(line: string): { level: number; text: string } | null {
    const open = /^ {0,3}(#{1,6})\s/.exec(line)
    if (open === null) return null
    const rest = line.slice(open[0].length)
    const body = rest.trimStart()
    let text = body === '' ? rest.slice(-1) : body
    let end = text.trimEnd().length
    while (end > 0 && text[end - 1] === '#') end -= 1
    end = text.slice(0, end).trimEnd().length
    text = text.slice(0, Math.max(end, 1))
    return text === '' || /[\n\r\u2028\u2029]/.test(text) ? null : { level: open[1].length, text }
}

/** The text with each `[words](address)` link written as its words alone. */
function linkWords(text: string): string {
    let out = ''
    let at = 0
    let close = -1
    let end = -1
    for (let open = text.indexOf('['); open >= 0; open = text.indexOf('[', open + 1)) {
        if (open < at) continue
        if (close <= open) close = text.indexOf(']', open + 1)
        if (close < 0) break
        if (text[close + 1] !== '(') continue
        if (end <= close) end = text.indexOf(')', close + 2)
        if (end < 0) break
        out += text.slice(at, open) + text.slice(open + 1, close)
        at = end + 1
    }
    return out + text.slice(at)
}

/** How the words of headings are read: as `Markdown` with `links` reads them, math left as written. */
const HEADING_RULES = {
    normalizeMath: false,
    frontmatter: false,
    wikiLinks: true,
    tags: true,
    partMarker: 'part',
    positions: false,
} as const

/** Longer heading words than this are read by hand rather than parsed, so a heading takes time in step with its length. */
const HEADING_WORDS = 1000

/** A heading found by the line scan: the line it starts on, its level, and its words as written. */
interface ScannedHeading {
    line: number
    level: number
    words: string
    /** Underlined rather than written with `#`. */
    setext: boolean
}

/**
 * The headings of a text by its lines, outside fenced code and frontmatter: those written with `#`
 * and those underlined with `===` or `---`. Read by hand, so the time is in step with the text's length.
 */
function scanHeadings(content: string): { lines: string[]; headings: ScannedHeading[]; definitions: string[] } {
    const lines = content.split('\n')
    // The lines the frontmatter takes, its fences with it.
    const taken = content.length - splitFrontmatter(content).body.length
    const skip = content.slice(0, taken).split('\n').length - 1
    const headings: ScannedHeading[] = []
    // The footnote and link definitions a heading's words may name, each line held to its first thousand characters.
    const definitions: string[] = []
    let fenced = false
    for (let index = skip; index < lines.length; index += 1) {
        const line = lines[index]
        if (/^\s*(```|~~~)/.test(line)) fenced = !fenced
        if (fenced) continue
        if (/^ {0,3}\[[^\]\n]+\]:/.test(line.slice(0, HEADING_WORDS))) definitions.push(line.slice(0, HEADING_WORDS))
        const atx = atxHeading(line)
        const under = SETEXT.exec(lines[index + 1] ?? '')
        const before = index === skip ? '' : lines[index - 1]
        // A setext heading is one line of text after a blank one, never a list item or a quote.
        const setext =
            atx === null &&
            under !== null &&
            line.trim() !== '' &&
            before.trim() === '' &&
            !/^\s*([-*+>]|\d+[.)])(\s|$)/.test(line) &&
            !/^ {0,3}(<|\[[^\]\n]+\]:)/.test(line)
        if (atx === null && !setext) continue
        headings.push({
            line: index,
            level: atx === null ? (under?.[1].startsWith('=') === true ? 1 : 2) : atx.level,
            words: atx === null ? line.trim() : atx.text,
            setext: atx === null,
        })
    }
    return { lines, headings, definitions }
}

/**
 * The words each heading shows, as `Markdown` draws them: all read in one parse with the text's
 * footnote and link definitions, each heading's
 * words held to `HEADING_WORDS` (a longer one read by hand: its links as their words, marks left out).
 */
function headingWords(headings: readonly ScannedHeading[], definitions: readonly string[]): string[] {
    const short = headings.map((heading) => heading.words.length <= HEADING_WORDS)
    const written = (heading: ScannedHeading) => (heading.setext ? `${heading.words}\n---` : `# ${heading.words}`)
    const text = [...headings.map((heading, index) => (short[index] ? written(heading) : '# x')), ...definitions].join('\n\n')
    const read = parseTree(text, HEADING_RULES).children.filter((node) => node.type === 'heading')
    return headings.map((heading, index) =>
        short[index] && read[index] !== undefined
            ? treeText(read[index]).trim()
            : linkWords(heading.words)
                  .replace(/[`*_~]/g, '')
                  .trim(),
    )
}

/**
 * The headings of a markdown text, or of its tree, at the given levels, in order. It finds headings
 * with `#` and headings underlined with `===` or `---`, but none in code and frontmatter. Each has
 * its shown words and the id that `anchors` gives it. A repeated heading gets a number after the
 * first one. The function reads a text as `Markdown` does with `links`, so a `[[link]]` in a
 * heading becomes the words that it shows.
 */
export function markdownHeadings(content: string | MarkdownTree, levels: readonly number[] = [2, 3]): MarkdownHeading[] {
    const unique = uniqueIds()
    if (typeof content !== 'string') {
        const out: MarkdownHeading[] = []
        for (const { node } of nodesOf(content as unknown as MarkdownNode)) {
            if (node.type !== 'heading') continue
            const label = treeText(node).trim()
            const id = unique(headingId(label))
            const level = Number(node.depth)
            if (levels.includes(level)) out.push({ id, label, level })
        }
        return out
    }
    const { headings, definitions } = scanHeadings(content)
    const words = headingWords(headings, definitions)
    return headings.flatMap((heading, index) => {
        const id = unique(headingId(words[index]))
        return levels.includes(heading.level) ? [{ id, label: words[index], level: heading.level }] : []
    })
}

/**
 * The text under one heading of a markdown text. Name the heading by its words or by the id that
 * `anchors` gives it (`-1` and higher for a repeated one). The result has the heading and the text
 * after it, up to the next heading at its level or above. It ignores headings in code and
 * frontmatter. The result is undefined when no heading has that name. Use it for a
 * `![[Note#Heading]]` embed that `links.embed` draws.
 */
export function markdownSection(content: string, heading: string): string | undefined {
    const { lines, headings, definitions } = scanHeadings(content)
    const words = headingWords(headings, definitions)
    const unique = uniqueIds()
    const ids = words.map((one) => unique(headingId(one)))
    const wanted = heading.trim().toLowerCase()
    const start = headings.findIndex((_, index) => words[index].toLowerCase() === wanted || ids[index] === wanted)
    if (start < 0) return undefined
    const level = headings[start].level
    const next = headings.find((one, index) => index > start && one.level <= level)
    return lines
        .slice(headings[start].line, next === undefined ? lines.length : next.line)
        .join('\n')
        .trimEnd()
}

export const MARKDOWN_WORDS: MarkdownWords = {
    note: 'Note',
    tip: 'Tip',
    important: 'Important',
    warning: 'Warning',
    caution: 'Caution',
    code: {},
    diagram: {},
}

/** Where a catalog holds rendered markdown's words. */
export const MARKDOWN_PART: WordsPart<MarkdownWords> = { id: 'markdown', words: MARKDOWN_WORDS }

/** The schemes a link may have when `linkSchemes` is not given: those react-markdown keeps, relative links among them. */
const DEFAULT_SCHEMES: readonly string[] = ['http', 'https', 'irc', 'ircs', 'mailto', 'xmpp', 'relative']

/** Schemes that run code or carry a document of their own where they open; a link to one is never live. */
const NEVER = new Set(['javascript', 'vbscript', 'data'])

/**
 * The scheme a link's address names, lowercased, read as a browser reads it once it has dropped
 * spaces and control characters: `relative` for a path, a query or a fragment, and `//` for an
 * address that starts with two slashes and takes only the page's scheme.
 */
function schemeOf(href: string): string {
    // oxlint-disable-next-line no-control-regex -- a browser skips these before it reads the scheme.
    const bare = href.replace(/[\u0000-\u0020\u007f]/g, '')
    if (/^[/\\]{2}/.test(bare)) return '//'
    const match = /^([a-z][a-z\d+.-]*):/i.exec(bare)
    return match === null ? 'relative' : match[1].toLowerCase()
}

/**
 * Whether a link with this address is drawn live under `linkSchemes`: its scheme is listed, or it is
 * relative and `relative` is listed. Without a list, react-markdown's safe schemes and relative links
 * are. An empty address, and a `javascript:`, `vbscript:` or `data:` one, never is; an address that
 * starts with `//` is only without a list.
 */
export function linkAllowed(href: string, schemes?: readonly string[]): boolean {
    if (href.trim() === '') return false
    const scheme = schemeOf(href)
    if (NEVER.has(scheme)) return false
    if (scheme === '//') return schemes === undefined
    return (schemes ?? DEFAULT_SCHEMES).some((listed) => listed.toLowerCase() === scheme)
}

/** What `allowHtml` reads and cleans raw HTML with, loaded the first time a text allows it. */
export type HtmlEngine = typeof import('../lib/markdown-html')

let html: Promise<HtmlEngine> | undefined

let htmlReady: HtmlEngine | undefined

/**
 * Loads the tools that read raw HTML for `allowHtml` (rehype-raw and rehype-sanitize), once, and
 * resolves when they are ready. A text with `allowHtml` loads them itself, and until then it shows
 * its words without the tags. If an app knows that such a text is coming, it can call this first,
 * so that the text shows correctly at once.
 */
export function loadHtml(): Promise<void> {
    html ??= import('../lib/markdown-html').then(
        (module) => {
            htmlReady = module
            return module
        },
        (error: unknown) => {
            html = undefined
            throw error
        },
    )
    return html.then(() => undefined)
}

/** The raw HTML reader, once it has loaded. */
export function loadedHtml(): HtmlEngine | undefined {
    return htmlReady
}

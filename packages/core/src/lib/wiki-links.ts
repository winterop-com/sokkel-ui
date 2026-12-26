/**
 * Links between notes, and tags on them, in the syntax of linked notes:
 *
 * - `[[Note]]` links to the note with that name.
 * - `[[Note|the words shown]]` shows other words.
 * - `[[Note#Heading]]` links to a heading in the note.
 * - `#tag` adds a tag to the note.
 *
 * `Markdown` draws both as links through its `links`. The code editor completes the name of a link
 * during the typing. An app reads them with `wikiLinksIn` and `tagsIn`, to list the backlinks and
 * the tags of a note. Links and tags inside code are ignored.
 */

/** One `[[link]]` in a text: the name of the note, the heading after `#`, the words after `|`, and its place. */
export interface WikiLink {
    /** The name of the note, without spaces at its ends: `Nightly export` in `[[Nightly export#Steps|the steps]]`. */
    target: string
    heading?: string
    /** The words in place of the link, when they are not the name. */
    label?: string
    /** The place of `[[` in the text, counted from 0. */
    from: number
    /** The place in the text after `]]`. */
    to: number
}

/** A `[[link]]`: anything but brackets and line ends between the double brackets. */
const LINK = /\[\[([^[\]\n]+?)\]\]/g

/** A `#tag`: after the start or a space or an opening mark, letters, digits, `_`, `-` and `/`, at least one of them not a digit. */
const TAG = /(^|[\s([{"'“‘])#([\p{L}\p{M}\p{N}_/-]*[\p{L}_][\p{L}\p{M}\p{N}_/-]*)/gu

const blank = (part: string) => ' '.repeat(part.length)

/**
 * The text with blanks in place of its code: fenced blocks, and spans between backticks on one
 * line. Thus nothing in the code is read, and every offset stays correct.
 */
export function withoutCode(text: string): string {
    let fence: string | null = null
    return text
        .split('\n')
        .map((line) => {
            const marker = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1]
            if (fence === null && marker !== undefined) {
                fence = marker
                return blank(line)
            }
            if (fence !== null) {
                if (marker !== undefined && marker[0] === fence[0] && marker.length >= fence.length && line.trim() === marker) fence = null
                return blank(line)
            }
            return withoutSpans(line)
        })
        .join('\n')
}

/**
 * A line with each span between backticks blanked: a run of backticks, text with none, and as
 * many again, the longer run's extra backticks left outside the span.
 */
function withoutSpans(line: string): string {
    let out = ''
    let at = 0
    for (let open = line.indexOf('`'); open >= 0;) {
        let opened = open
        while (line[opened] === '`') opened += 1
        const close = line.indexOf('`', opened)
        if (close < 0) break
        let closed = close
        while (line[closed] === '`') closed += 1
        const ticks = Math.min(opened - open, closed - close)
        out += line.slice(at, opened - ticks) + blank(line.slice(opened - ticks, close + ticks))
        at = close + ticks
        open = line.indexOf('`', at)
    }
    return out + line.slice(at)
}

/** Splits the content of one link, `Note#Heading|words`, into its parts. */
export function readWikiLink(inside: string): Pick<WikiLink, 'target' | 'heading' | 'label'> {
    const bar = inside.indexOf('|')
    const name = bar === -1 ? inside : inside.slice(0, bar)
    const label = bar === -1 ? undefined : inside.slice(bar + 1).trim()
    const hash = name.indexOf('#')
    const target = (hash === -1 ? name : name.slice(0, hash)).trim()
    const heading = hash === -1 ? undefined : name.slice(hash + 1).trim()
    return {
        target,
        ...(heading === undefined || heading === '' ? {} : { heading }),
        ...(label === undefined || label === '' ? {} : { label }),
    }
}

/** Every `[[link]]` in a text outside its code, in order. A link without a note (`[[#Heading]]`) is left out. */
export function wikiLinksIn(text: string): WikiLink[] {
    const links: WikiLink[] = []
    for (const match of withoutCode(text).matchAll(LINK)) {
        const read = readWikiLink(text.slice(match.index + 2, match.index + match[0].length - 2))
        if (read.target !== '') links.push({ ...read, from: match.index, to: match.index + match[0].length })
    }
    return links
}

/** One `#tag` in a text: the tag without its `#`, and the place of the `#`. */
export interface TagMatch {
    tag: string
    from: number
    to: number
}

/**
 * Every `#tag` in a text outside its code and its links, in order. The `# ` of a heading is not a
 * tag, and `#1` is not a tag.
 */
export function tagMatches(text: string): TagMatch[] {
    const plain = withoutCode(text).replace(LINK, blank)
    return [...plain.matchAll(TAG)].map((match) => {
        const from = match.index + match[1].length
        return { tag: match[2], from, to: from + 1 + match[2].length }
    })
}

/** The tags of a text without their `#`. Each tag is in the list one time, in the order in which it first appears. */
export function tagsIn(text: string): string[] {
    return [...new Set(tagMatches(text).map((match) => match.tag))]
}

/**
 * The places in a text with a name that is not a link, for the mentions that a note can change into
 * links. The function finds full words in upper or lower case, outside code and outside
 * `[[links]]`.
 */
export function mentionsOf(text: string, name: string): { from: number; to: number }[] {
    const needle = name.trim().toLowerCase()
    if (needle === '') return []
    const plain = withoutCode(text).replace(LINK, blank).toLowerCase()
    const found: { from: number; to: number }[] = []
    const word = /[\p{L}\p{M}\p{N}_]/u
    for (let at = plain.indexOf(needle); at !== -1; at = plain.indexOf(needle, at + needle.length)) {
        const before = plain[at - 1]
        const after = plain[at + needle.length]
        if ((before === undefined || !word.test(before)) && (after === undefined || !word.test(after)))
            found.push({ from: at, to: at + needle.length })
    }
    return found
}

/** The `[[link]]` that the user types at the caret, or null: the start of its name and the typed text up to now. */
export function wikiLinkQuery(text: string, caret: number): { start: number; query: string } | null {
    const line = text.slice(text.lastIndexOf('\n', caret - 1) + 1, caret)
    const open = line.lastIndexOf('[[')
    if (open === -1) return null
    const query = line.slice(open + 2)
    if (/[[\]]/.test(query)) return null
    return { start: caret - query.length, query }
}

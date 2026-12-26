/**
 * Mentions in the text of a message. A mention of a person is `@` and their handle (`@ada`). The
 * composers insert this text, and an app reads it with `mentionsIn`.
 */

/** A person that a user can mention in a composer. */
export interface MentionPerson {
    id: string
    /** The name in the suggestions: "Ada Berg". */
    name: string
    /** The text after the `@`: letters, digits, `.`, `_` and `-`. The default is the id. */
    handle?: string
    /** A picture of the person, in the form that `PersonAvatar` takes. */
    image?: string
    /** A second line in the suggestions, such as the role of the person. */
    detail?: string
}

/** The characters a handle is made of. */
const HANDLE = /[\p{L}\p{M}\p{N}._-]/u
/** The longest handle a query reads before it gives up on the `@`. */
const LONGEST = 48

/** The handle for a mention of a person: their own handle, or their id. */
export function handleOf(person: Pick<MentionPerson, 'id' | 'handle'>): string {
    return person.handle ?? person.id
}

/** Whether the character before an `@` lets it start a mention: the start, a space, or an opening mark. */
function opens(before: string | undefined): boolean {
    return before === undefined || /[\s([{"'“‘]/u.test(before)
}

/**
 * The mention that the user types at the caret, or null. It gives the place of its `@`, and the text
 * from there to the caret. An `@` inside a word (an address such as `ada@example.org`) does not
 * start a mention.
 */
export function mentionQuery(text: string, caret: number): { start: number; query: string } | null {
    let index = Math.min(Math.max(0, caret), text.length) - 1
    while (index >= 0 && caret - index <= LONGEST + 1) {
        const char = text[index]
        if (char === '@') return opens(text[index - 1]) ? { start: index, query: text.slice(index + 1, caret) } : null
        if (!HANDLE.test(char)) return null
        index -= 1
    }
    return null
}

/**
 * Changes the mention from `start` to `caret` into `@handle` with a space after it, unless there is
 * a space already. The new caret is after that space.
 */
export function insertMention(text: string, start: number, caret: number, handle: string): { value: string; caret: number } {
    let end = caret
    // A handle the caret stands inside is replaced whole.
    while (end < text.length && HANDLE.test(text[end])) end += 1
    const after = text.slice(end)
    const token = `@${handle}`
    const space = /^\s/.test(after) ? '' : ' '
    const value = `${text.slice(0, start)}${token}${space}${after}`
    return { value, caret: start + token.length + 1 }
}

/** One mention in a text: the start of its `@`, the end of its handle, and the id of the person. */
export interface MentionSpan {
    start: number
    end: number
    id: string
}

/**
 * Every mention of one of `people` in the text, in order. Each one is an `@handle`, from its `@` to
 * the end of the handle.
 */
export function mentionSpans(text: string, people: readonly Pick<MentionPerson, 'id' | 'handle'>[]): MentionSpan[] {
    const byHandle = new Map(people.map((person) => [handleOf(person).toLowerCase(), person.id]))
    const spans: MentionSpan[] = []
    for (const match of text.matchAll(/@([\p{L}\p{M}\p{N}._-]+)/gu)) {
        const at = match.index
        if (!opens(text[at - 1])) continue
        // A sentence's full stop or a dash after a handle is not part of it.
        let end = match[1].length
        while (end > 0 && '._-'.includes(match[1][end - 1])) end -= 1
        const id = byHandle.get(match[1].slice(0, end).toLowerCase())
        if (id !== undefined) spans.push({ start: at, end: at + 1 + end, id })
    }
    return spans
}

/**
 * The ids of the people in the mentions of the text. Each id is in the list one time, in the order
 * of the first mention.
 */
export function mentionsIn(text: string, people: readonly Pick<MentionPerson, 'id' | 'handle'>[]): string[] {
    return [...new Set(mentionSpans(text, people).map((span) => span.id))]
}

/**
 * The people that match a query, with the best first. First is a handle or a name that starts with
 * the query. Next is one with a word that starts with it, and then one that contains it. Equal
 * matches are in the order of the list. An empty query gives all people, up to `limit`.
 */
export function matchPeople<P extends MentionPerson>(people: readonly P[], query: string, limit = 8): P[] {
    const wanted = query.trim().toLowerCase()
    if (wanted === '') return people.slice(0, limit)
    const rank = (person: P): number => {
        const handle = handleOf(person).toLowerCase()
        const name = person.name.toLowerCase()
        if (handle.startsWith(wanted) || name.startsWith(wanted)) return 0
        if (name.split(/[\s._-]+/).some((word) => word.startsWith(wanted))) return 1
        if (handle.includes(wanted) || name.includes(wanted)) return 2
        return -1
    }
    return people
        .map((person, index) => ({ person, index, rank: rank(person) }))
        .filter((one) => one.rank >= 0)
        .sort((a, b) => a.rank - b.rank || a.index - b.index)
        .slice(0, limit)
        .map((one) => one.person)
}

/**
 * The effect of a key in open suggestions: close them, move the choice one step or to the first or
 * last, pick it, hold it until the search answers, or nothing.
 */
export type MentionKey = 'close' | 'down' | 'up' | 'first' | 'last' | 'pick' | 'hold'

/**
 * The effect of a key while the suggestions show `count` people. While the search of the app has no
 * results for the typed query (`searching`), the people in the list are from an older query. Thus
 * Enter and Tab then pick nobody. The field does not get these keys, because Enter would send the
 * raw `@` text.
 */
export function mentionKey(key: string, count: number, searching: boolean): MentionKey | undefined {
    if (key === 'Escape') return 'close'
    const choose = key === 'Enter' || key === 'Tab'
    if (choose && searching) return 'hold'
    if (count === 0) return undefined
    if (key === 'ArrowDown') return 'down'
    if (key === 'ArrowUp') return 'up'
    if (key === 'Home') return 'first'
    if (key === 'End') return 'last'
    return choose ? 'pick' : undefined
}

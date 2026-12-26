import type { WordsPart, WordMessages } from '../lib/words'
import type { ReactNode } from 'react'
import type { AsyncSelectWords, AsyncAnswer, AsyncPage } from './AsyncSelect'

export const ASYNC_SELECT_WORDS: AsyncSelectWords = {
    placeholder: 'Choose',
    search: 'Search',
    loading: 'Searching',
    empty: 'Nothing matches.',
    typeMore: (characters) => `Type ${String(characters)} or more characters to search.`,
    failed: 'The search did not answer.',
    retry: 'Try again',
    loadingMore: 'Loading more',
    create: (text) => `Create "${text}"`,
    createFailed: 'It could not be created.',
    remove: (label) => `Remove ${label}`,
}

/** Where a catalog holds an async select's words, and the arguments its phrases name. */
export const ASYNC_SELECT_PART: WordsPart<AsyncSelectWords> = {
    id: 'asyncSelect',
    words: ASYNC_SELECT_WORDS,
    args: { typeMore: 'characters', create: 'text', remove: 'label' },
}

/** An async select's phrases as ICU messages in English, for the catalog. */
export const ASYNC_SELECT_MESSAGES: WordMessages<AsyncSelectWords> = {
    typeMore: 'Type {characters} or more characters to search.',
    create: 'Create "{text}"',
    remove: 'Remove {label}',
}

export const NO_ANSWER: AsyncAnswer<never> = { items: [], next: undefined, loading: null, failed: null, answered: false }

/** A loader's answer as a page. A plain list is the one and last page. */
export function pageOf<T>(answer: readonly T[] | AsyncPage<T>): AsyncPage<T> {
    return Array.isArray(answer) ? { items: answer as readonly T[] } : (answer as AsyncPage<T>)
}

/** The answer after a page loads. The first page replaces the options, and a later page adds the options that are not in the list yet. */
export function withPage<T>(answer: AsyncAnswer<T>, page: AsyncPage<T>, at: 'first' | 'more', key: (item: T) => string): AsyncAnswer<T> {
    const known = new Set(at === 'more' ? answer.items.map(key) : [])
    const added = page.items.filter((item) => {
        const id = key(item)
        if (known.has(id)) return false
        known.add(id)
        return true
    })
    return {
        items: at === 'more' ? [...answer.items, ...added] : added,
        next: page.next ?? undefined,
        loading: null,
        failed: null,
        answered: true,
    }
}

/** Whether the next page can load: there is one, no load is in progress, and the first page did not fail. */
export function wantsMore(answer: AsyncAnswer<unknown>): boolean {
    return answer.answered && answer.next !== undefined && answer.loading === null && answer.failed === null
}

/**
 * Whether the list waits for the options of its query. This is so when there is no answer yet,
 * during the request or the pause in typing. It is also so when a first page loads to replace the
 * options in the list. A query that is too short waits for nothing.
 */
export function waitsForFirst(answer: AsyncAnswer<unknown>, short: boolean): boolean {
    return !short && (answer.loading === 'first' || !answer.answered)
}

/**
 * What the line below the list says. `waiting` keeps the space of the Searching line but does not
 * show it, and null means no line.
 *
 * Searching shows only when the wait is slow, after `wait-shown`. Before that, an earlier empty
 * answer still says that nothing matches. With no answer yet, the line keeps its space unseen. Thus
 * an answer that comes sooner shows no Searching, and the list does not jump.
 */
export function noteOf(
    answer: AsyncAnswer<unknown>,
    { short, empty, creating, slow }: { short: boolean; empty: boolean; creating: 'busy' | 'failed' | null; slow: boolean },
): 'typeMore' | 'createFailed' | 'failed' | 'loadingMore' | 'searching' | 'waiting' | 'empty' | null {
    if (short) return 'typeMore'
    if (creating === 'failed') return 'createFailed'
    if (answer.failed !== null) return 'failed'
    if (answer.loading === 'more') return 'loadingMore'
    if (!empty) return null
    if (slow && waitsForFirst(answer, short)) return 'searching'
    return answer.answered ? 'empty' : 'waiting'
}

/** Whether a list is within `margin` pixels of its scroll end, or is too short to scroll. */
export function nearEnd(list: { scrollTop: number; clientHeight: number; scrollHeight: number }, margin = 48): boolean {
    return list.scrollTop + list.clientHeight >= list.scrollHeight - margin
}

/**
 * Lets the app make one option at a time, and tells whether the new option can still be applied.
 *
 * - `start` gives a ticket, or null while another option is in progress. Thus a second press on the
 *   create row does nothing.
 * - `pick` counts a value that the user picks in the meantime.
 * - `finish` frees the gate and tells whether the user picked nothing since the ticket.
 */
export function createGate() {
    let busy = false
    let picks = 0
    return {
        start: (): number | null => {
            if (busy) return null
            busy = true
            return picks
        },
        pick: () => {
            picks += 1
        },
        finish: (ticket: number): boolean => {
            busy = false
            return ticket === picks
        },
        fail: () => {
            busy = false
        },
    }
}

/** The chosen values plus a new option, unless a chosen value already has the same key. */
export function withCreated<T>(chosen: readonly T[], made: T, key: (item: T) => string): T[] {
    return chosen.some((item) => key(item) === key(made)) ? [...chosen] : [...chosen, made]
}

/** Whether to offer to make an option from the typed text. There must be text, and no option can have that name. */
export function offersCreate<T>(text: string, items: readonly T[], label: (item: T) => string): boolean {
    const wanted = text.trim().toLocaleLowerCase('en-US')
    return wanted !== '' && !items.some((item) => label(item).trim().toLocaleLowerCase('en-US') === wanted)
}

/**
 * The options that contain every typed word, in any case, in their order. The words can be in the
 * label, or in the detail when the detail is text. An empty query gives all the options.
 */
export function filterLocal<T>(items: readonly T[], query: string, label: (item: T) => string, detail?: (item: T) => ReactNode): T[] {
    const words = query.trim().toLocaleLowerCase('en-US').split(/\s+/).filter(Boolean)
    if (words.length === 0) return [...items]
    return items.filter((item) => {
        const shown = detail?.(item)
        const text = `${label(item)} ${typeof shown === 'string' || typeof shown === 'number' ? String(shown) : ''}`.toLocaleLowerCase(
            'en-US',
        )
        return words.every((word) => text.includes(word))
    })
}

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

/** A loader's answer as a page: a plain list is the one and last page. */
export function pageOf<T>(answer: readonly T[] | AsyncPage<T>): AsyncPage<T> {
    return Array.isArray(answer) ? { items: answer as readonly T[] } : (answer as AsyncPage<T>)
}

/** A page landed: the first replaces the options, a later one adds those not listed yet. */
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

/** Whether the next page should load: there is one, nothing runs, and the first page did not fail. */
export function wantsMore(answer: AsyncAnswer<unknown>): boolean {
    return answer.answered && answer.next !== undefined && answer.loading === null && answer.failed === null
}

/**
 * Whether the list waits for its query's options: no answer yet, asked or still in the pause in
 * typing, or a first page on its way in place of the options listed. A query too short to ask
 * waits for nothing.
 */
export function waitsForFirst(answer: AsyncAnswer<unknown>, short: boolean): boolean {
    return !short && (answer.loading === 'first' || !answer.answered)
}

/**
 * What the line under the list says, `waiting` for the Searching line's room kept unseen, or null
 * for no line. Searching shows only once the wait is slow, having run `wait-shown`: before that an
 * earlier answer of nothing still says nothing matches, and with no answer the line keeps its room
 * unseen, so an answer that comes sooner draws no Searching and the list does not jump.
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

/** Whether a list is scrolled within `margin` pixels of its end, or is too short to scroll at all. */
export function nearEnd(list: { scrollTop: number; clientHeight: number; scrollHeight: number }, margin = 48): boolean {
    return list.scrollTop + list.clientHeight >= list.scrollHeight - margin
}

/**
 * One option made at a time, and whether a made one may still be applied: `start` gives a ticket,
 * or null while one is being made, so the create row cannot be pressed twice; `pick` counts a value
 * picked meanwhile; `finish` frees the gate and says whether nothing was picked since its ticket.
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

/** The values chosen with a made option added, unless one with its key is chosen already. */
export function withCreated<T>(chosen: readonly T[], made: T, key: (item: T) => string): T[] {
    return chosen.some((item) => key(item) === key(made)) ? [...chosen] : [...chosen, made]
}

/** Whether to offer making an option of the typed text: there is text, and no option is called that. */
export function offersCreate<T>(text: string, items: readonly T[], label: (item: T) => string): boolean {
    const wanted = text.trim().toLocaleLowerCase('en-US')
    return wanted !== '' && !items.some((item) => label(item).trim().toLocaleLowerCase('en-US') === wanted)
}

/**
 * The options whose label, or whose detail when it is text, holds every word typed, in any case,
 * in their order; all of them for an empty query.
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

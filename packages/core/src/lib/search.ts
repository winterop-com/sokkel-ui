import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import type { HighlightRange } from '../components/Highlight'
import type { WordsPart } from './words'

/** One result of a search: a job, a person, a run, a file. */
export interface SearchResult {
    id: string
    title: string
    /** The line below the title: its place, its type, or the time of its last change. */
    detail?: string
    /** A quiet fact at the row's end, such as a state or a time. */
    meta?: string
    /** The address of a small picture before the title. */
    thumbnail?: string
    /** A picture in place of the thumbnail, such as a drawn cover or a placeholder made from the record. */
    artwork?: ReactNode
    /** Makes the thumbnail or the artwork round, as for the picture of a person. */
    round?: boolean
    /** An icon before the title when there is no thumbnail. */
    icon?: LucideIcon
    /** The parts of the title to mark. The default is each place in it with a word of the query. */
    matches?: readonly HighlightRange[]
    /** The value of the result for each facet of the app, such as `{ project: 'harbor' }`. */
    facets?: Readonly<Record<string, string>>
}

/** The results of one kind, below the heading of that kind. */
export interface SearchGroup {
    /** The key of the kind, which is also its value in the kind facet: `jobs`, `people`. */
    kind: string
    /** The heading of the kind: Jobs, People. */
    title: string
    results: readonly SearchResult[]
    /** The total number of matches of this kind, when it is more than the number in the list. */
    total?: number
}

/**
 * Returns the results for a query, grouped by kind, immediately or as a promise. The signal aborts when a newer query
 * replaces this one, so that an app can cancel its own request.
 */
export type SearchSource = (query: string, signal: AbortSignal) => readonly SearchGroup[] | Promise<readonly SearchGroup[]>

/**
 * The state of a search for `query`: idle, loading, done, or failed. The groups belong to the query that they answer.
 *
 * - `done` holds the groups of the query itself, and `failed` holds none.
 * - `loading` holds only the groups of an earlier query, so that the list does not jump during the wait. Draw them as
 *   stale, and never open them.
 */
export type SearchState =
    | { state: 'idle'; query: string; groups: readonly SearchGroup[] }
    | { state: 'loading'; query: string; groups: readonly SearchGroup[] }
    | { state: 'done'; query: string; groups: readonly SearchGroup[] }
    | { state: 'failed'; query: string; groups: readonly SearchGroup[]; reason: string }

/** A search without a query. */
export const SEARCH_IDLE: SearchState = { state: 'idle', query: '', groups: [] }

/**
 * The state for `query` from the state `held`. If `held` is about that query, it is the result. If not, the query is
 * loading, and the groups from `held` stay as stale. Thus the results of an older query, or of a failure, never show as
 * those of the query. This also applies during the pause in the typing.
 *
 * `asking` is true at the moment when the query is sent. Then `held` stays only if it already has the results of the
 * query.
 */
export function searchFor(held: SearchState, query: string, asking = false): SearchState {
    return held.query === query && (!asking || held.state === 'done') ? held : { state: 'loading', query, groups: held.groups }
}

/** How a list of search results shows its wait. */
export interface SearchWait {
    /** The results are from an earlier query. The user cannot open them, so none opens as a result of the new query. */
    stale: boolean
    /** The list says that it searches: the wait is slow and there are no earlier results in the list. */
    searching: boolean
    /** The earlier results are dim: the wait is slow and they are in the list. */
    dimmed: boolean
}

/**
 * How a list shows the state of its search. `slow` tells whether the wait was `wait-shown` long. The user cannot open
 * the results of an earlier query from the moment when the next query waits. But the list shows the wait only when it
 * is slow. It then says that it searches when it is empty, or dims its results. If the results arrive before that, the
 * list shows neither, so a quick search never flickers.
 */
export function searchWait(state: SearchState, slow: boolean): SearchWait {
    const stale = state.state === 'loading'
    const listed = state.groups.some((group) => group.results.length > 0)
    return { stale, searching: stale && slow && !listed, dimmed: stale && slow && listed }
}

/** A result with its group and its place in the list, in the order in which the keyboard moves through them. */
export interface SearchEntry {
    group: SearchGroup
    result: SearchResult
    index: number
}

/** The results of the groups in one list, in the order on the screen, without the empty groups. */
export function searchEntries(groups: readonly SearchGroup[]): SearchEntry[] {
    const entries: SearchEntry[] = []
    for (const group of groups) {
        for (const result of group.results) entries.push({ group, result, index: entries.length })
    }
    return entries
}

/** The words of a query in lower case, without repeats. A word inside another word is left out. */
export function queryWords(query: string): string[] {
    const words = [...new Set(query.toLowerCase().split(/\s+/).filter(Boolean))]
    return words.filter((word) => !words.some((other) => other !== word && other.includes(word)))
}

/** Every place of a term in a text, in upper or lower case, for `Highlight`. A blank term gives no place. */
export function literalRanges(text: string, term: string): HighlightRange[] {
    const needle = term.trim().toLowerCase()
    if (needle === '') return []
    const lower = text.toLowerCase()
    const ranges: HighlightRange[] = []
    for (let from = lower.indexOf(needle); from !== -1; from = lower.indexOf(needle, from + needle.length))
        ranges.push({ start: from, end: from + needle.length })
    return ranges
}

/** Every place of the words of a query in a text, in upper or lower case, for `Highlight`. */
export function queryRanges(text: string, query: string): HighlightRange[] {
    return queryWords(query)
        .flatMap((word) => literalRanges(text, word))
        .sort((a, b) => a.start - b.start)
}

/** The effect of a key in the list of a search: move the highlight, open the highlighted entry, or close the list. */
export type SearchKeyAction = { type: 'move'; index: number } | { type: 'open'; index: number } | { type: 'close' }

/**
 * The effect of a key in the search field, from the highlighted entry (-1 for none) and the number of entries. The
 * arrows move and stop at the first and last entries, as in every list of choices. Home and End go to the first and the
 * last. Enter opens the highlighted entry, and Escape closes the list. Any other key, or a move in an empty list, has
 * no effect here.
 */
export function searchKey(key: string, highlighted: number, count: number, open: boolean): SearchKeyAction | null {
    if (key === 'Escape') return open ? { type: 'close' } : null
    if (!open || count === 0) return null
    switch (key) {
        case 'ArrowDown':
            return { type: 'move', index: highlighted < 0 ? 0 : Math.min(highlighted + 1, count - 1) }
        case 'ArrowUp':
            return { type: 'move', index: highlighted < 0 ? count - 1 : Math.max(highlighted - 1, 0) }
        case 'Home':
            return { type: 'move', index: 0 }
        case 'End':
            return { type: 'move', index: count - 1 }
        case 'Enter':
            return highlighted >= 0 && highlighted < count ? { type: 'open', index: highlighted } : null
        default:
            return null
    }
}

/** One value of a facet with the number of its results. */
export interface SearchFacetValue {
    value: string
    /** The label of the value. The default is the value itself. */
    label?: string
    count: number
}

/** A facet that filters the results page: the kind, or one from the app, such as the project. */
export interface SearchFacet {
    id: string
    title: string
    values: readonly SearchFacetValue[]
}

/**
 * The facet that a results page builds from the groups themselves. It has one value for each kind, with the total of
 * the kind as its count.
 */
export const KIND_FACET = 'kind'

/** The chosen values in each facet, by the id of the facet. A facet without a choice keeps every result. */
export type SearchChosen = Readonly<Record<string, readonly string[]>>

/** Whether a result in a group is kept by the chosen facet values. */
function kept(group: SearchGroup, result: SearchResult, chosen: SearchChosen, skip?: string): boolean {
    return Object.entries(chosen).every(([facet, values]) => {
        if (facet === skip || values.length === 0) return true
        const value = facet === KIND_FACET ? group.kind : result.facets?.[facet]
        return value !== undefined && values.includes(value)
    })
}

/** Filters the groups to the results that match the chosen facet values, and drops the empty groups. */
export function filterGroups(groups: readonly SearchGroup[], chosen: SearchChosen): SearchGroup[] {
    if (Object.values(chosen).every((values) => values.length === 0)) return groups.filter((group) => group.results.length > 0)
    return groups
        .map((group) => {
            const results = group.results.filter((result) => kept(group, result, chosen))
            return { ...group, results, total: results.length }
        })
        .filter((group) => group.results.length > 0)
}

/** The words of the facets from `countFacets`: the title of the kind facet, unless the app gives one. */
export interface FacetWords {
    kind: string
}

export const FACET_WORDS: FacetWords = { kind: 'Kind' }

/** Where a catalog holds the words of the facets from `countFacets`. */
export const FACET_PART: WordsPart<FacetWords> = { id: 'facet', words: FACET_WORDS }

/**
 * Counts the facets for results in the browser: the kind, and then each of `facets` (id and title). The count of a
 * value follows the choices in the other facets. Thus a count tells how many results the choice of that value shows. An
 * app with counts from its server gives its facets to the page itself.
 */
export function countFacets(
    groups: readonly SearchGroup[],
    facets: readonly { id: string; title: string; labels?: Readonly<Record<string, string>> }[],
    chosen: SearchChosen,
    kindTitle = FACET_WORDS.kind,
): SearchFacet[] {
    const kind: SearchFacet = {
        id: KIND_FACET,
        title: kindTitle,
        values: groups.map((group) => ({
            value: group.kind,
            label: group.title,
            count: group.results.filter((result) => kept(group, result, chosen, KIND_FACET)).length,
        })),
    }
    const own = facets.map((facet) => {
        const counts = new Map<string, number>()
        for (const group of groups) {
            for (const result of group.results) {
                const value = result.facets?.[facet.id]
                if (value === undefined || !kept(group, result, chosen, facet.id)) continue
                counts.set(value, (counts.get(value) ?? 0) + 1)
            }
        }
        const values = [...counts].map(([value, count]) => ({ value, label: facet.labels?.[value], count }))
        return { id: facet.id, title: facet.title, values: values.sort((a, b) => b.count - a.count || a.value.localeCompare(b.value)) }
    })
    return [kind, ...own]
}

/** The chosen values after one value of one facet is turned on or off. */
export function toggleChosen(chosen: SearchChosen, facet: string, value: string): SearchChosen {
    const values = chosen[facet] ?? []
    return { ...chosen, [facet]: values.includes(value) ? values.filter((other) => other !== value) : [...values, value] }
}

import type { WordsPart } from '../lib/words'
import type { PageStateWords, ReadOutcome, PageStateTone } from './PageState'

/** A page state's own words in English; a state with words of its own starts from these. */
export const PAGE_STATE_WORDS: PageStateWords = {
    loading: 'Loading',
    refused: 'The server refused this read',
    missing: 'Nothing is there',
    unreachable: 'The server is not answering',
    partRefused: 'Part of this page could not be read',
    retry: 'Try again',
}

/** Where a catalog holds a page state's words. */
export const PAGE_STATE_PART: WordsPart<PageStateWords> = { id: 'pageState', words: PAGE_STATE_WORDS }

/**
 * The heading over a failed read: a 404 is an absence and no answer is silence, not a refusal. In
 * the `warning` tone a refusal is said of a part of the page, not of the page.
 */
export function pageStateHeading(
    outcome: ReadOutcome | null | undefined,
    words: PageStateWords = PAGE_STATE_WORDS,
    tone: PageStateTone = 'critical',
): string {
    if (outcome === 'unreachable') return words.unreachable
    if (outcome === 404) return words.missing
    return tone === 'warning' ? words.partRefused : words.refused
}

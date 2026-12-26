import type { WordsPart, WordMessages } from '../lib/words'
import type { AlertTickerWords } from './AlertTicker'

export const ALERT_TICKER_WORDS: AlertTickerWords = {
    empty: 'No alerts',
    position: (index, count) => `${index.toLocaleString('en-US')} of ${count.toLocaleString('en-US')}`,
}

/** Where a catalog holds an alert ticker's words, and the arguments its phrases name. */
export const ALERT_TICKER_PART: WordsPart<AlertTickerWords> = {
    id: 'alertTicker',
    words: ALERT_TICKER_WORDS,
    args: { position: 'index count' },
}

/** An alert ticker's phrases as ICU messages in English, for the catalog. */
export const ALERT_TICKER_MESSAGES: WordMessages<AlertTickerWords> = {
    position: '{index, number} of {count, number}',
}

/**
 * The item that a ticker of `count` items shows at an index. This is the index itself, or the last
 * item when the index is past the end. It is -1 when there are no items.
 */
export function alertTickerShown(index: number, count: number): number {
    if (count <= 0) return -1
    if (!Number.isFinite(index)) return 0
    return Math.min(Math.max(Math.trunc(index), 0), count - 1)
}

/** The item after the current one. After the last item, it is the first again. */
export function alertTickerNext(index: number, count: number): number {
    if (count <= 0) return -1
    return (alertTickerShown(index, count) + 1) % count
}

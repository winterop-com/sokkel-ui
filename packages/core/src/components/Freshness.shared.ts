import type { WordsPart, WordMessages } from '../lib/words'
import type { FreshnessThresholds, FreshnessWords, FreshnessState } from './Freshness'

const SECOND = 1000

const MINUTE = 60 * SECOND

const HOUR = 60 * MINUTE

export const DAY = 24 * HOUR

export const FRESHNESS_THRESHOLDS: FreshnessThresholds = { live: 5 * SECOND, stale: MINUTE, lost: 5 * MINUTE }

export const FRESHNESS_WORDS: FreshnessWords = {
    live: 'Live',
    never: 'No data',
    seconds: (count) => `${count.toLocaleString('en-US')} s ago`,
    minutes: (count) => `${count.toLocaleString('en-US')} min ago`,
    hours: (count) => `${count.toLocaleString('en-US')} h ago`,
    days: (count) => `${count.toLocaleString('en-US')} d ago`,
    updated: (time) => `Updated ${time}`,
}

/** Where a catalog holds a freshness mark's words, and the arguments its phrases name. */
export const FRESHNESS_PART: WordsPart<FreshnessWords> = {
    id: 'freshness',
    words: FRESHNESS_WORDS,
    args: { seconds: 'count', minutes: 'count', hours: 'count', days: 'count', updated: 'time' },
}

/** A freshness mark's phrases as ICU messages in English, for the catalog. */
export const FRESHNESS_MESSAGES: WordMessages<FreshnessWords> = {
    seconds: '{count, number} s ago',
    minutes: '{count, number} min ago',
    hours: '{count, number} h ago',
    days: '{count, number} d ago',
    updated: 'Updated {time}',
}

/** A reading's state at an age, from the thresholds. When there is no reading, the state is lost. */
export function freshnessOf(age: number | null, thresholds: FreshnessThresholds = FRESHNESS_THRESHOLDS): FreshnessState {
    if (age === null || !Number.isFinite(age)) return 'lost'
    if (age < thresholds.live) return 'live'
    if (age < thresholds.stale) return 'recent'
    if (age < thresholds.lost) return 'stale'
    return 'lost'
}

/** An age in words. Below the live threshold it is live. Above that, it is the largest full unit of the age: "3 s ago", "2 min ago". */
export function freshnessText(
    age: number | null,
    words: FreshnessWords = FRESHNESS_WORDS,
    live: number = FRESHNESS_THRESHOLDS.live,
): string {
    if (age === null || !Number.isFinite(age)) return words.never
    const past = Math.max(age, 0)
    if (past < live) return words.live
    if (past < MINUTE) return words.seconds(Math.floor(past / SECOND))
    if (past < HOUR) return words.minutes(Math.floor(past / MINUTE))
    if (past < DAY) return words.hours(Math.floor(past / HOUR))
    return words.days(Math.floor(past / DAY))
}

/**
 * How often a mark at this age reads the clock again. It is each second under a minute, every five
 * seconds under an hour, and then each minute.
 */
export function freshnessTick(age: number): number {
    if (age < MINUTE) return SECOND
    if (age < HOUR) return 5 * SECOND
    return MINUTE
}

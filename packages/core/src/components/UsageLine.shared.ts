import type { WordsPart, WordMessages } from '../lib/words'
import type { UsageLineWords } from './UsageLine'

/**
 * A time in milliseconds in the form for `time`: whole milliseconds below a second, and seconds
 * above it. Seconds have two decimals below ten, and one decimal from ten.
 */
export function usageTime(ms: number): [value: number, unit: 'ms' | 's'] {
    if (ms < 1000) return [Math.round(ms), 'ms']
    const seconds = ms / 1000
    const step = seconds < 10 ? 100 : 10
    return [Math.round(seconds * step) / step, 's']
}

/** A rate in the form for `speed`: a whole number from one hundred, and one decimal below it. */
export function usageSpeed(perSecond: number): number {
    return perSecond >= 100 ? Math.round(perSecond) : Math.round(perSecond * 10) / 10
}

export const USAGE_LINE_WORDS: UsageLineWords = {
    input: 'in',
    output: 'out',
    soFar: 'so far',
    firstToken: 'first token',
    rate: 'tok/s',
    label: 'Usage',
    time: (value, unit) => `${value.toLocaleString('en-US')} ${unit === 's' ? 's' : 'ms'}`,
    count: (tokens) => tokens.toLocaleString('en-US'),
    speed: (rate) => rate.toLocaleString('en-US'),
}

/** Where a catalog holds a usage line's words, and the arguments its phrases name. */
export const USAGE_LINE_PART: WordsPart<UsageLineWords> = {
    id: 'usageLine',
    words: USAGE_LINE_WORDS,
    args: { time: 'value unit', count: 'tokens', speed: 'rate' },
}

/** A usage line's phrases as ICU messages in English, for the catalog. */
export const USAGE_LINE_MESSAGES: WordMessages<UsageLineWords> = {
    time: '{unit, select, s {{value, number} s} other {{value, number} ms}}',
    count: '{tokens, number}',
    speed: '{rate, number}',
}

import type { WordMessages, WordsPart } from '../lib/words'
import type { CountdownWords } from './Countdown'

export const COUNTDOWN_WORDS: CountdownWords = {
    left: (remaining) => `${remaining} left`,
    ended: 'Time is up',
}

/** Where a catalog holds a countdown's words, and the arguments its phrases name. */
export const COUNTDOWN_PART: WordsPart<CountdownWords> = { id: 'countdown', words: COUNTDOWN_WORDS, args: { left: 'remaining' } }

/** A countdown's phrases as ICU messages in English, for the catalog. */
export const COUNTDOWN_MESSAGES: WordMessages<CountdownWords> = { left: '{remaining} left' }

/** A moment: a `Date`, milliseconds since the epoch, or an ISO 8601 instant. */
export type CountdownTime = Date | number | string

/** A moment in milliseconds since the epoch, or null for one that does not read. */
export function countdownMs(time: CountdownTime): number | null {
    const ms = time instanceof Date ? time.getTime() : typeof time === 'number' ? time : Date.parse(time)
    return Number.isNaN(ms) ? null : ms
}

/** Whole seconds as a clock writes a span: `0:42`, `9:05`, `1:02:03`. */
export function countdownText(seconds: number): string {
    const whole = Math.max(0, Math.floor(seconds))
    const hours = Math.floor(whole / 3600)
    const minutes = Math.floor((whole % 3600) / 60)
    const rest = String(whole % 60).padStart(2, '0')
    return hours > 0 ? `${String(hours)}:${String(minutes).padStart(2, '0')}:${rest}` : `${String(minutes)}:${rest}`
}

/** Where a countdown stands at `now`: the whole seconds left, rounded up, and the share of its span still left, 0 to 1. */
export function countdownAt(start: number, end: number, now: number): { seconds: number; share: number } {
    const left = Math.max(0, end - now)
    const span = end - start
    return { seconds: Math.ceil(left / 1000), share: span > 0 ? Math.min(1, left / span) : left > 0 ? 1 : 0 }
}

import { writeCount } from '@winterop-com/sokkel-ui/lib/numbers'
import type { WordsPart, WordMessages } from '@winterop-com/sokkel-ui/lib/words'
import { chapterIndex } from './chapters'
import type { SleepTimerWords } from './SleepTimer'

/** The default minutes in the menu. */
export const SLEEP_MINUTES: readonly number[] = [5, 10, 15, 30, 45, 60]

export const SLEEP_TIMER_WORDS: SleepTimerWords = {
    label: 'Sleep timer',
    off: 'Off',
    minutes: (minutes) => `${writeCount(minutes)} minutes`,
    chapter: 'End of chapter',
    end: 'End of episode',
    left: (time) => `${time} left`,
}

/** Where a catalog holds a sleep timer's words, and the arguments its phrases name. */
export const SLEEP_TIMER_PART: WordsPart<SleepTimerWords> = {
    id: 'sleepTimer',
    words: SLEEP_TIMER_WORDS,
    args: { minutes: 'minutes', left: 'time' },
}

/** A sleep timer's phrases as ICU messages in English, for the catalog. */
export const SLEEP_TIMER_MESSAGES: WordMessages<SleepTimerWords> = { minutes: '{minutes} minutes', left: '{time} left' }

/** The fastest a listener plays, and the seconds a report may lag, for telling playing on from a seek. */
const FASTEST = 4

const LAG = 1

/**
 * Whether playback moved from `from` to `to` in the `seconds` between two position reports, without a seek.
 * The position must go forward, and not farther than playback at any speed can go in that time. This is also
 * correct for a player that reports only sometimes. A jump, such as with Next chapter, gives false.
 */
export function playedOn(from: number, to: number, seconds: number): boolean {
    const step = to - from
    return step >= 0 && step <= Math.max(0, seconds) * FASTEST + LAG
}

/**
 * The state of a timer to the end of the chapter, after a position report. The result tells whether the
 * chapter of the timer has ended, because playback continued into a later chapter. If it has not ended, the
 * result gives the chapter for which the timer now waits.
 */
export function chapterTimerStep(
    chapters: readonly number[],
    anchor: number,
    report: { from: number | undefined; to: number; seconds: number; playing: boolean },
): { ended: boolean; anchor: number } {
    const index = chapterIndex(chapters, report.to)
    if (index === anchor) return { ended: false, anchor }
    const ended = report.playing && index > anchor && report.from !== undefined && playedOn(report.from, report.to, report.seconds)
    return { ended, anchor: index }
}

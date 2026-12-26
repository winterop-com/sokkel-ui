import type { WordsPart, WordMessages } from '../lib/words'
import type { RunTimelineWords } from './RunTimeline'

export { timelineMs, timelineTicks } from '../lib/time-axis'

export const RUN_TIMELINE_WORDS: RunTimelineWords = {
    now: 'Now',
    scheduled: 'Scheduled',
    hint: "Drag the selected job's upcoming runs to shift them",
    upcoming: (lane) => `Upcoming runs of ${lane}`,
    by: (amount) => `Shift ${amount}`,
    shifted: (lane, amount) => `Upcoming runs of ${lane} shifted ${amount}`,
}

/** Where a catalog holds a run timeline's words, and the arguments its phrases name. */
export const RUN_TIMELINE_PART: WordsPart<RunTimelineWords> = {
    id: 'runTimeline',
    words: RUN_TIMELINE_WORDS,
    args: { upcoming: 'lane', by: 'amount', shifted: 'lane amount' },
}

/** A run timeline's phrases as ICU messages in English, for the catalog. */
export const RUN_TIMELINE_MESSAGES: WordMessages<RunTimelineWords> = {
    upcoming: 'Upcoming runs of {lane}',
    by: 'Shift {amount}',
    shifted: 'Upcoming runs of {lane} shifted {amount}',
}

const MINUTE = 60_000

/** A shift as a short text with a sign: `+2h`, `-1d 6h`, `+45m`. */
export function formatShift(ms: number): string {
    const sign = ms < 0 ? '-' : '+'
    let left = Math.round(Math.abs(ms) / MINUTE)
    const days = Math.floor(left / (24 * 60))
    left -= days * 24 * 60
    const hours = Math.floor(left / 60)
    const minutes = left - hours * 60
    const parts = [
        days > 0 ? `${String(days)}d` : '',
        hours > 0 ? `${String(hours)}h` : '',
        minutes > 0 ? `${String(minutes)}m` : '',
    ].filter(Boolean)
    return `${sign}${parts.length === 0 ? '0m' : parts.join(' ')}`
}

import type { WordsPart } from '../lib/words'
import type { StatusMap } from '../lib/status'
import type { TaskState, TaskCardWords } from './TaskCard'

/** Every task state, in the usual order of a task. */
export const TASK_STATES: readonly TaskState[] = ['pending', 'executing', 'paused', 'done', 'failed']

export const TASK_CARD_WORDS: TaskCardWords = {
    pending: 'pending',
    executing: 'executing',
    paused: 'paused',
    done: 'done',
    failed: 'failed',
    elapsed: 'Elapsed',
    to: 'to',
    keep: 'Keep',
}

/** Where a catalog holds a task card's words. */
export const TASK_CARD_PART: WordsPart<TaskCardWords> = { id: 'taskCard', words: TASK_CARD_WORDS }

/**
 * The task states as a status map, each in its tone. Pending is quiet, executing is live, paused is
 * warning, done is good and failed is critical.
 */
export function taskStatuses(words: TaskCardWords = TASK_CARD_WORDS): StatusMap {
    return {
        pending: { label: words.pending, color: 'pending' },
        executing: { label: words.executing, color: 'running', live: true },
        paused: { label: words.paused, color: 'warning' },
        done: { label: words.done, color: 'good' },
        failed: { label: words.failed, color: 'critical' },
    }
}

/** An elapsed time as on a clock: `4:07` below an hour, `1:04:07` above one. It is never below zero. */
export function formatElapsed(ms: number): string {
    const total = Math.max(0, Math.floor(ms / 1000))
    const hours = Math.floor(total / 3600)
    const minutes = Math.floor((total % 3600) / 60)
    const seconds = total % 60
    const two = (value: number) => String(value).padStart(2, '0')
    return hours > 0 ? `${String(hours)}:${two(minutes)}:${two(seconds)}` : `${String(minutes)}:${two(seconds)}`
}

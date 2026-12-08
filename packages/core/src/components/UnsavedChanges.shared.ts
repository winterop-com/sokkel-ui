import type { WordsPart } from '../lib/words'
import type { UnsavedChangesWords, LeaveQuestion } from './UnsavedChanges'

export const UNSAVED_CHANGES_WORDS: UnsavedChangesWords = {
    question: 'Discard your changes?',
    detail: 'What you changed in this form has not been saved.',
    keep: 'Keep editing',
    discard: 'Discard',
}

/** Where a catalog holds the words of the question a guarded dialog asks. */
export const UNSAVED_CHANGES_PART: WordsPart<UnsavedChangesWords> = { id: 'unsavedChanges', words: UNSAVED_CHANGES_WORDS }

/** What the question asks before the app leaves a page with unsaved changes. */
export const LEAVE_WORDS: UnsavedChangesWords = {
    question: 'Leave without saving?',
    detail: 'What you changed on this page has not been saved.',
    keep: 'Stay',
    discard: 'Leave',
}

/** Where a catalog holds the words of the leave question. */
export const LEAVE_PART: WordsPart<UnsavedChangesWords> = { id: 'leave', words: LEAVE_WORDS }

/**
 * The leave question's state: `ask` opens it and answers once the person chooses, a second ask
 * while it is open waiting for the same answer; `answer` closes it, and `onAskingChange` hears
 * each opening and closing.
 */
export function leaveQuestion(onAskingChange: (asking: boolean) => void): LeaveQuestion {
    let pending: { promise: Promise<boolean>; resolve: (leave: boolean) => void } | undefined
    return {
        ask: (dirty) => {
            if (!dirty) return Promise.resolve(true)
            if (pending !== undefined) return pending.promise
            let resolve: (leave: boolean) => void = () => undefined
            const promise = new Promise<boolean>((done) => {
                resolve = done
            })
            pending = { promise, resolve }
            onAskingChange(true)
            return promise
        },
        answer: (leave) => {
            const waiting = pending
            pending = undefined
            onAskingChange(false)
            waiting?.resolve(leave)
        },
        drop: () => {
            const waiting = pending
            pending = undefined
            waiting?.resolve(false)
        },
        get asking() {
            return pending !== undefined
        },
    }
}

/** The first part of a hash route in an address: `settings` in `#/settings/theme?tab=look`. */
export function hashRouteHead(href: string): string {
    const hash = new URL(href, 'http://page.invalid/').hash
    return hash.replace(/^#\/?/, '').split(/[/?]/)[0] ?? ''
}

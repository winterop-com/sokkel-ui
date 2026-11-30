import { toast } from '@winterop-com/sokkel-ui/primitives/toast'

import { threads, type Box, type Thread } from './data'
import { aheadTime, counted } from './format'

/** Says what a change did, or that it failed. */
function said(work: Promise<unknown>, title: string, undo?: () => void): void {
    work.then(
        () =>
            toast.add({
                title,
                actionProps: undo === undefined ? undefined : { children: 'Undo', onClick: undo },
            }),
        (failure: unknown) =>
            toast.add({
                type: 'error',
                title: failure instanceof Error ? failure.message : String(failure),
            }),
    )
}

function each(ids: readonly string[], patch: (thread: Thread) => Partial<Omit<Thread, 'id'>>): Promise<unknown> {
    return Promise.all(ids.map((id) => threads.update(id, patch)))
}

const MOVED: Record<Box, string> = {
    inbox: 'moved to the inbox',
    archive: 'archived',
    trash: 'moved to the trash',
    sent: 'moved',
}

/** Moves conversations into a box, with an undo that puts each back where it was. */
export function move(all: readonly Thread[], ids: readonly string[], box: Box): void {
    const before = new Map(all.filter((thread) => ids.includes(thread.id)).map((thread) => [thread.id, thread.box]))
    said(
        each(ids, () => ({ box, snoozedUntil: undefined })),
        `${counted(ids.length, 'conversation')} ${MOVED[box]}`,
        () => {
            void Promise.all([...before].map(([id, was]) => threads.update(id, { box: was })))
        },
    )
}

/** Deletes conversations for good, from the trash. */
export function destroy(ids: readonly string[]): void {
    said(Promise.all(ids.map((id) => threads.remove(id))), `${counted(ids.length, 'conversation')} deleted forever`)
}

export function setUnread(ids: readonly string[], unread: boolean): void {
    void each(ids, () => ({ unread }))
}

export function setStarred(ids: readonly string[], starred: boolean): void {
    void each(ids, () => ({ starred }))
}

/** Puts a label on every conversation, or takes it off every one when they all wear it. */
export function toggleLabel(all: readonly Thread[], ids: readonly string[], label: string): void {
    const chosen = all.filter((thread) => ids.includes(thread.id))
    const off = chosen.length > 0 && chosen.every((thread) => thread.labels.includes(label))
    void each(ids, (thread) => ({
        labels: off ? thread.labels.filter((one) => one !== label) : [...new Set([...thread.labels, label])],
    }))
}

export function addLabel(ids: readonly string[], label: string): void {
    said(
        each(ids, (thread) => ({
            labels: [...new Set([...thread.labels, label])],
        })),
        `${counted(ids.length, 'conversation')} labeled ${label}`,
    )
}

/** Snoozes conversations until a moment, out of the inbox until then. */
export function snooze(ids: readonly string[], until: number): void {
    said(
        each(ids, (thread) => ({
            snoozedUntil: until,
            box: thread.box === 'trash' ? 'inbox' : thread.box,
        })),
        `${counted(ids.length, 'conversation')} snoozed until ${aheadTime(until, Date.now())}`,
        () => void each(ids, () => ({ snoozedUntil: undefined })),
    )
}

export function unsnooze(ids: readonly string[]): void {
    said(
        each(ids, () => ({ snoozedUntil: undefined })),
        `${counted(ids.length, 'conversation')} back in the inbox`,
    )
}

/** The moments a snooze offers, worked out from now. */
export function snoozeTimes(now: number): { id: string; label: string; at: number }[] {
    const at = (days: number, hour: number) => {
        const day = new Date(now)
        day.setDate(day.getDate() + days)
        day.setHours(hour, 0, 0, 0)
        return day.getTime()
    }
    const later = new Date(now)
    later.setHours(later.getHours() + 3, 0, 0, 0)
    const weekday = new Date(now).getDay()
    const toSaturday = (6 - weekday + 7) % 7 || 7
    const toMonday = (1 - weekday + 7) % 7 || 7
    const times = [
        { id: 'later', label: 'Later today', at: later.getTime() },
        { id: 'tomorrow', label: 'Tomorrow', at: at(1, 8) },
        { id: 'weekend', label: 'This weekend', at: at(toSaturday, 9) },
        { id: 'week', label: 'Next week', at: at(toMonday, 8) },
    ]
    // Late in the day, later today is tomorrow.
    return times.filter((time) => time.id !== 'later' || new Date(time.at).getDate() === new Date(now).getDate())
}

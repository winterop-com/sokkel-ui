import { CheckboxField } from '@winterop-com/sokkel-ui/CheckboxField'
import { DateField } from '@winterop-com/sokkel-ui/DateField'
import { DateTimeField } from '@winterop-com/sokkel-ui/DateTimeField'
import { DialogShell } from '@winterop-com/sokkel-ui/DialogShell'
import { Dot } from '@winterop-com/sokkel-ui/Dot'
import { FieldGroup } from '@winterop-com/sokkel-ui/FieldGroup'
import { Columns, Stack } from '@winterop-com/sokkel-ui/Layout'
import { SelectField } from '@winterop-com/sokkel-ui/SelectField'
import { SwitchField } from '@winterop-com/sokkel-ui/SwitchField'
import { TextField } from '@winterop-com/sokkel-ui/TextField'
import { toast } from '@winterop-com/sokkel-ui/primitives/toast'
import { addDays, addMinutes, differenceInCalendarDays, differenceInMinutes, startOfDay } from 'date-fns'
import { useState } from 'react'

import { REPLY_WORDS, saveEvent, type Shown } from './model'
import { CALENDARS, ME, PEOPLE, REPEATS, type CalendarId, type EventRow, type Person, type Repeat } from './sim/calendar'
import { dayKey, dayOf, momentOf, wallKey, wallOf, zoneLabel } from './sim/zones'

/** Where a new event starts: its day and time on the wall clock of the zone shown, and how long it lasts. */
export interface NewAt {
    start: Date
    minutes: number
}

/**
 * A new event, or the changes to one, as a form: its title, calendar, times or days, how it
 * repeats, where, who is invited (with how each has answered) and notes. The times are typed in the
 * zone shown. Changing an occurrence of a series moves every occurrence by the same shift.
 */
export function EventDialog({
    editing,
    at,
    zone,
    weekStartsOn,
    today,
    onClose,
}: {
    editing?: Shown
    at?: NewAt
    zone: string
    weekStartsOn: 0 | 1
    today: Date
    onClose: () => void
}) {
    const row = editing?.row
    const first = editing?.start ?? at?.start ?? today
    const last = editing?.end ?? addMinutes(first, at?.minutes ?? 60)
    const [title, setTitle] = useState(row?.title ?? '')
    const [calendar, setCalendar] = useState<CalendarId>(row?.calendar ?? 'team')
    const [allDay, setAllDay] = useState(row?.allDay ?? false)
    const [start, setStart] = useState<string | null>(row?.allDay === true ? dayKey(first) : wallKey(first))
    const [end, setEnd] = useState<string | null>(row?.allDay === true ? dayKey(last) : wallKey(last))
    const [repeat, setRepeat] = useState<Repeat>(row?.repeat ?? 'none')
    const [until, setUntil] = useState<string | null>(row?.until ?? null)
    const [location, setLocation] = useState(row?.location ?? '')
    const [notes, setNotes] = useState(row?.notes ?? '')
    const [invited, setInvited] = useState<Person[]>(row?.guests.map((guest) => guest.name) ?? [])
    const [busy, setBusy] = useState(false)
    const organizer = row?.organizer ?? ME

    const startWall = start === null ? undefined : allDay ? dayOf(start) : wallOf(start)
    const endWall = end === null ? undefined : allDay ? dayOf(end) : wallOf(end)
    const why =
        title.trim() === ''
            ? 'Give it a title.'
            : startWall === undefined || endWall === undefined
              ? 'Give it a start and an end.'
              : allDay
                ? endWall < startWall
                    ? 'It cannot end before it starts.'
                    : undefined
                : endWall <= startWall
                  ? 'It has to end after it starts.'
                  : undefined

    /** Turns all day on or off, keeping the days and giving a timed event the hour it had or the working day's first. */
    const switchAllDay = (next: boolean) => {
        setAllDay(next)
        if (startWall === undefined || endWall === undefined) return
        if (next) {
            setStart(dayKey(startWall))
            setEnd(dayKey(endWall))
        } else {
            const from = new Date(startWall)
            from.setHours(first.getHours(), first.getMinutes(), 0, 0)
            setStart(wallKey(from))
            setEnd(wallKey(addMinutes(addDays(from, differenceInCalendarDays(endWall, startWall)), 60)))
        }
    }

    /** Moves the end with the start, so the event keeps its length. */
    const moveStart = (next: string | null) => {
        const nextWall = next === null ? undefined : allDay ? dayOf(next) : wallOf(next)
        if (nextWall !== undefined && startWall !== undefined && endWall !== undefined) {
            if (allDay) setEnd(dayKey(addDays(nextWall, differenceInCalendarDays(endWall, startWall))))
            else setEnd(wallKey(addMinutes(nextWall, differenceInMinutes(endWall, startWall))))
        }
        setStart(next)
    }

    const save = () => {
        if (why !== undefined || startWall === undefined || endWall === undefined) return
        const times = (from: Date, to: Date): Pick<EventRow, 'start' | 'end'> =>
            allDay
                ? { start: dayKey(from), end: dayKey(to) }
                : { start: momentOf(from, zone).toISOString(), end: momentOf(to, zone).toISOString() }
        let placed = times(startWall, endWall)
        // A series keeps its first occurrence where it was, moved by as much as this one moved.
        if (row !== undefined && editing !== undefined && row.repeat !== 'none' && repeat !== 'none' && row.allDay === allDay) {
            if (allDay) {
                const shift = differenceInCalendarDays(startWall, editing.start)
                const base = addDays(dayOf(row.start) ?? startWall, shift)
                placed = { start: dayKey(base), end: dayKey(addDays(base, differenceInCalendarDays(endWall, startWall))) }
            } else {
                const shift = momentOf(startWall, zone).getTime() - momentOf(editing.start, zone).getTime()
                const base = new Date(new Date(row.start).getTime() + shift)
                const length = momentOf(endWall, zone).getTime() - momentOf(startWall, zone).getTime()
                placed = { start: base.toISOString(), end: new Date(base.getTime() + length).toISOString() }
            }
        }
        setBusy(true)
        saveEvent(
            {
                title: title.trim(),
                calendar,
                allDay,
                ...placed,
                zone: row?.zone ?? zone,
                location: location.trim() === '' ? undefined : location.trim(),
                notes: notes.trim() === '' ? undefined : notes.trim(),
                organizer,
                guests: invited.map((name) => row?.guests.find((guest) => guest.name === name) ?? { name, reply: 'waiting' }),
                repeat,
                until: repeat === 'none' ? undefined : (until ?? undefined),
                skip: row !== undefined && repeat !== 'none' ? row.skip : [],
            },
            row?.id,
        ).then(
            (saved) => {
                toast.add({ type: 'success', title: row === undefined ? `${saved.title} made` : `${saved.title} saved` })
                onClose()
            },
            (error: unknown) => {
                toast.add({ type: 'error', title: 'Not saved', description: error instanceof Error ? error.message : String(error) })
                setBusy(false)
            },
        )
    }

    const zoneWords = zoneLabel(zone)
    const todayKey = dayKey(startOfDay(today))
    return (
        <DialogShell
            open
            onOpenChange={(open) => !open && !busy && onClose()}
            width="lg"
            title={row === undefined ? 'New event' : 'Edit event'}
            description={
                row !== undefined && row.repeat !== 'none' ? 'This event repeats: the changes reach every time it happens.' : undefined
            }
            confirm={{ label: row === undefined ? 'Create' : 'Save', onConfirm: save, why, busy, busyLabel: 'Saving' }}
        >
            <Stack gap="lg">
                <TextField id="event-title" label="Title" value={title} onChange={setTitle} onEnter={save} autoFocus required />
                <Columns count={2} min="sm" fields>
                    <SelectField
                        id="event-calendar"
                        label="Calendar"
                        value={calendar}
                        onChange={(value) => setCalendar(value as CalendarId)}
                        options={CALENDARS.map((one) => ({ value: one.id, label: one.name, icon: <Dot kind={one.color} /> }))}
                    />
                    <SelectField
                        id="event-repeat"
                        label="Repeats"
                        value={repeat}
                        onChange={(value) => setRepeat(value as Repeat)}
                        options={REPEATS}
                    />
                </Columns>
                <SwitchField id="event-all-day" label="All day" checked={allDay} onCheckedChange={switchAllDay} />
                {allDay ? (
                    <Columns count={2} min="md" fields>
                        <DateField
                            id="event-start-day"
                            label="Starts"
                            value={start}
                            onValueChange={moveStart}
                            today={todayKey}
                            weekStartsOn={weekStartsOn}
                            required
                        />
                        <DateField
                            id="event-end-day"
                            label="Ends"
                            value={end}
                            onValueChange={setEnd}
                            min={start ?? undefined}
                            today={todayKey}
                            weekStartsOn={weekStartsOn}
                            required
                        />
                    </Columns>
                ) : (
                    <Columns count={2} min="md" fields>
                        <DateTimeField
                            id="event-start"
                            label="Starts"
                            value={start}
                            onValueChange={moveStart}
                            zone={zoneWords}
                            step={15}
                            today={todayKey}
                            weekStartsOn={weekStartsOn}
                            required
                        />
                        <DateTimeField
                            id="event-end"
                            label="Ends"
                            value={end}
                            onValueChange={setEnd}
                            zone={zoneWords}
                            step={15}
                            today={todayKey}
                            weekStartsOn={weekStartsOn}
                            required
                        />
                    </Columns>
                )}
                {repeat !== 'none' && (
                    <DateField
                        id="event-until"
                        label="Until"
                        hint="Optional"
                        value={until}
                        onValueChange={setUntil}
                        min={start?.slice(0, 10)}
                        fallback="Without a last day it goes on."
                        today={todayKey}
                        weekStartsOn={weekStartsOn}
                    />
                )}
                <TextField id="event-location" label="Location" value={location} onChange={setLocation} placeholder="Room Fjord" />
                <FieldGroup label="Invitees" description={`Organized by ${organizer}.`}>
                    <Stack gap="xs">
                        {PEOPLE.filter((person) => person !== organizer).map((person) => {
                            const reply = row?.guests.find((guest) => guest.name === person)?.reply
                            return (
                                <CheckboxField
                                    key={person}
                                    label={person}
                                    description={reply === undefined ? undefined : REPLY_WORDS[reply]}
                                    checked={invited.includes(person)}
                                    onCheckedChange={(on) =>
                                        setInvited(on ? [...invited, person] : invited.filter((other) => other !== person))
                                    }
                                />
                            )
                        })}
                    </Stack>
                </FieldGroup>
                <TextField id="event-notes" label="Notes" value={notes} onChange={setNotes} multiline rows={3} maxRows={8} />
            </Stack>
        </DialogShell>
    )
}

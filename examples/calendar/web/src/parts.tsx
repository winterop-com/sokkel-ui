import { CheckboxField } from '@winterop-com/sokkel-ui/CheckboxField'
import { DialogShell } from '@winterop-com/sokkel-ui/DialogShell'
import { EventDetails, type EventFact } from '@winterop-com/sokkel-ui/calendar/EventDetails'
import { GroupLabel } from '@winterop-com/sokkel-ui/GroupLabel'
import { Stack } from '@winterop-com/sokkel-ui/Layout'
import { Segmented } from '@winterop-com/sokkel-ui/Segmented'
import { SortableList } from '@winterop-com/sokkel-ui/Sortable'
import { useStore } from '@winterop-com/sokkel-ui/hooks/use-store'
import { moveItem } from '@winterop-com/sokkel-ui/lib/reorder'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { format } from 'date-fns'
import { CalendarDays, CheckCheck, Repeat as RepeatIcon, UserRound } from 'lucide-react'

import { mayChange, repliesLine, reply, type Scope, type Shown } from './model'
import { setHidden, shown as shownStore } from './settings'
import { calendarOf, ME, type EventRow, type Reply } from './sim/calendar'
import { dayOf } from './sim/zones'

/** How a series repeats, in words: "Every week on Thursday, until 14 January". */
export function repeatLine(row: EventRow, start: Date): string | undefined {
    const rule =
        row.repeat === 'daily'
            ? 'Every day'
            : row.repeat === 'weekdays'
              ? 'Every weekday'
              : row.repeat === 'weekly'
                ? `Every week on ${format(start, 'EEEE')}`
                : row.repeat === 'biweekly'
                  ? `Every two weeks on ${format(start, 'EEEE')}`
                  : row.repeat === 'monthly'
                    ? `Every month on the ${format(start, 'do')}`
                    : undefined
    if (rule === undefined) return undefined
    const until = row.until === undefined ? undefined : dayOf(row.until)
    return until === undefined ? rule : `${rule}, until ${format(until, 'd MMMM')}`
}

/** An event's popover: what it is, who comes and how they answered; its organizer edits or deletes it, a guest answers. */
export function Detail({ event, onEdit, onDelete }: { event: Shown; onEdit: (event: Shown) => void; onDelete: (event: Shown) => void }) {
    const { row } = event
    const calendar = calendarOf(row.calendar)
    const facts: EventFact[] = [{ id: 'calendar', icon: <CalendarDays />, content: calendar.name }]
    const repeats = repeatLine(row, event.start)
    if (repeats !== undefined) facts.push({ id: 'repeat', icon: <RepeatIcon />, content: repeats })
    facts.push({
        id: 'organizer',
        icon: <UserRound />,
        content: row.organizer === ME ? 'Organized by you' : `Organized by ${row.organizer}`,
    })
    if (row.guests.length > 0) facts.push({ id: 'replies', icon: <CheckCheck />, content: repliesLine(row) })
    const mine = row.guests.find((guest) => guest.name === ME)
    return (
        <EventDetails
            event={event}
            facts={facts}
            location={row.location}
            people={[row.organizer, ...row.guests.map((guest) => guest.name)].map((name) => ({ name }))}
            notes={row.notes}
            actions={
                mayChange(row) ? (
                    <>
                        <Button size="sm" variant="ghost" onClick={() => onDelete(event)}>
                            Delete
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => onEdit(event)}>
                            Edit
                        </Button>
                    </>
                ) : mine !== undefined ? (
                    <Segmented<Reply>
                        label="Your reply"
                        size="sm"
                        value={mine.reply}
                        onValueChange={(answer) => reply(row, answer)}
                        options={[
                            { value: 'yes', label: 'Going' },
                            { value: 'maybe', label: 'Maybe' },
                            { value: 'no', label: 'Not going' },
                        ]}
                    />
                ) : undefined
            }
        />
    )
}

/** Asks whether a change or a delete reaches one occurrence of a repeating event or every one. */
export function RepeatChoice({
    action,
    event,
    onChoose,
    onClose,
}: {
    action: 'change' | 'delete'
    event: Shown
    onChoose: (scope: Scope) => void
    onClose: () => void
}) {
    const day = format(event.start, 'EEEE d MMMM')
    return (
        <DialogShell
            open
            onOpenChange={(open) => !open && onClose()}
            width="sm"
            phone="fit"
            title={action === 'change' ? `Move ${event.title}?` : `Delete ${event.title}?`}
            description={`It repeats. ${action === 'change' ? 'Move' : 'Delete'} the one on ${day}, or every time it happens?`}
            actions={
                <Button variant="outline" onClick={() => onChoose('one')}>
                    This event
                </Button>
            }
            confirm={{ label: 'All events', destructive: action === 'delete', onConfirm: () => onChoose('all') }}
        />
    )
}

/** The calendars, each shown or hidden by its box in its color, and put in the reader's order by its grip. */
export function CalendarToggles() {
    const { order, hidden } = useStore(shownStore)
    const calendars = order.map(calendarOf)
    return (
        <Stack as="section" gap="2xs">
            <GroupLabel as="h3" className="px-1.5 pb-1">
                Calendars
            </GroupLabel>
            <SortableList
                label="Calendars"
                variant="plain"
                gripSide="end"
                items={calendars}
                itemKey={(calendar) => calendar.id}
                itemLabel={(calendar) => calendar.name}
                onMove={(from, to) => shownStore.update((current) => ({ ...current, order: moveItem(current.order, from, to) }))}
                renderItem={(calendar) => (
                    <CheckboxField
                        label={calendar.name}
                        dot={calendar.color}
                        quiet="unchecked"
                        checked={!hidden.includes(calendar.id)}
                        onCheckedChange={(on) => setHidden(calendar.id, !on)}
                    />
                )}
            />
        </Stack>
    )
}

import { CheckboxField } from '@winterop-com/sokkel-ui/CheckboxField'
import { EventDetails, type EventFact, type EventReply } from '@winterop-com/sokkel-ui/calendar/EventDetails'
import { REPEAT_FIELD_PART, sayRepeat } from '@winterop-com/sokkel-ui/calendar/RepeatField'
import { GroupLabel } from '@winterop-com/sokkel-ui/GroupLabel'
import { Stack } from '@winterop-com/sokkel-ui/Layout'
import { SortableList } from '@winterop-com/sokkel-ui/Sortable'
import { useStore } from '@winterop-com/sokkel-ui/hooks/use-store'
import { useLocale, useWords } from '@winterop-com/sokkel-ui/LocaleProvider'
import { moveItem } from '@winterop-com/sokkel-ui/lib/reorder'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { CalendarDays, Repeat as RepeatIcon } from 'lucide-react'

import { mayChange, reply, type Shown } from './model'
import { setHidden, shown as shownStore } from './settings'
import { calendarOf, ME, type Reply } from './sim/calendar'

/** A guest's reply as the event's details draw it, and back. */
const AS_EVENT_REPLY: Record<Reply, EventReply> = { yes: 'accepted', maybe: 'tentative', no: 'declined', waiting: 'none' }
const FROM_EVENT_REPLY: Record<Exclude<EventReply, 'none'>, Reply> = { accepted: 'yes', tentative: 'maybe', declined: 'no' }

/** An event's popover: what it is, who comes and how they answered; its organizer edits or deletes it, a guest answers. */
export function Detail({ event, onEdit, onDelete }: { event: Shown; onEdit: (event: Shown) => void; onDelete: (event: Shown) => void }) {
    const { row } = event
    const repeatWords = useWords(REPEAT_FIELD_PART)
    const locale = useLocale()
    const calendar = calendarOf(row.calendar)
    const facts: EventFact[] = [{ id: 'calendar', icon: <CalendarDays />, content: calendar.name }]
    if (row.repeat !== null)
        facts.push({ id: 'repeat', icon: <RepeatIcon />, content: sayRepeat(repeatWords, row.repeat, event.start, locale) })
    const mine = row.guests.find((guest) => guest.name === ME)
    return (
        <EventDetails
            event={event}
            facts={facts}
            location={row.location}
            people={[
                { name: row.organizer, organizer: true },
                ...row.guests.map((guest) => ({ name: guest.name, reply: AS_EVENT_REPLY[guest.reply] })),
            ]}
            reply={mine === undefined ? undefined : AS_EVENT_REPLY[mine.reply]}
            onReplyChange={mine === undefined || mayChange(row) ? undefined : (answer) => reply(row, FROM_EVENT_REPLY[answer])}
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
                ) : undefined
            }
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

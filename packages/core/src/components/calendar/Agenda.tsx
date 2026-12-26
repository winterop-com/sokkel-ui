'use client'

import { addDays, isSameDay } from 'date-fns'
import type { ReactNode } from 'react'

import { cn } from '../../lib/cn'
import { useWords } from '../../lib/words'
import { DayAgenda } from './DayAgenda'
import { useOpenEvent } from './EventPopover'
import { eventsOn, type CalendarEvent, type CalendarWords } from './events'
import { AGENDA_PART } from './Agenda.shared'

export { AGENDA_MESSAGES, AGENDA_PART, AGENDA_WORDS } from './Agenda.shared'

export interface AgendaWords {
    /** The head of a day. */
    day: (date: Date) => string
    today: string
    tomorrow: string
    /** The text when no day has an event. */
    empty: string
}

export interface AgendaProps<E extends CalendarEvent> {
    /** The days in the list, in order. */
    days: readonly Date[]
    events: readonly E[]
    now?: Date
    /** What to do with days that have no events: leave them out, or show them with a line that says so. */
    emptyDays?: 'hide' | 'show'
    renderDetail?: (event: E) => ReactNode
    openEvent?: string | null
    onOpenEventChange?: (id: string | null) => void
    onSelectEvent?: (event: E) => void
    className?: string
    words?: Partial<AgendaWords>
    /** The words of each day's list, as in `DayAgenda`. */
    calendarWords?: Partial<CalendarWords>
}

/**
 * The events of several days as one list, the agenda of a calendar. Each day has a head that stays at
 * the top while its events scroll under it. The head shows Today or Tomorrow beside the date. Then
 * come the day's events, as in `DayAgenda`, with a line at the current time on today.
 *
 * The list leaves out days with no events. With `emptyDays="show"`, it shows them and says that they
 * are empty. When no day has an event, one line says so. With `renderDetail`, a press on an event
 * opens its details.
 */
export function Agenda<E extends CalendarEvent>({
    days,
    events,
    now,
    emptyDays = 'hide',
    renderDetail,
    openEvent,
    onOpenEventChange,
    onSelectEvent,
    className,
    words: given,
    calendarWords,
}: AgendaProps<E>) {
    const words = useWords(AGENDA_PART, given)
    const [open, setOpen] = useOpenEvent(openEvent, onOpenEventChange)
    const listed = days.map((day) => ({ day, list: eventsOn(events, day) })).filter(({ list }) => emptyDays === 'show' || list.length > 0)
    if (listed.every(({ list }) => list.length === 0) && emptyDays === 'hide') {
        return <p className={cn('px-3 py-8 text-center text-sm text-muted-foreground', className)}>{words.empty}</p>
    }
    return (
        <div data-slot="agenda" className={cn('flex min-w-0 flex-col', className)}>
            {listed.map(({ day, list }) => {
                const today = now !== undefined && isSameDay(day, now)
                const tomorrow = now !== undefined && isSameDay(day, addDays(now, 1))
                return (
                    <section key={day.toISOString()} aria-label={words.day(day)} className="flex flex-col">
                        <h3
                            aria-current={today ? 'date' : undefined}
                            className="sticky top-0 z-10 flex items-baseline gap-2 border-b border-border bg-background px-3 py-2 text-sm font-medium"
                        >
                            <span className={cn(today && 'text-primary-ink')}>{words.day(day)}</span>
                            {(today || tomorrow) && (
                                <span className="text-xs font-normal text-muted-foreground">{today ? words.today : words.tomorrow}</span>
                            )}
                        </h3>
                        <DayAgenda
                            day={day}
                            events={list}
                            now={now}
                            renderDetail={renderDetail}
                            openEvent={open}
                            onOpenEventChange={setOpen}
                            onSelectEvent={onSelectEvent}
                            words={calendarWords}
                            className={list.length === 0 ? 'py-3' : undefined}
                        />
                    </section>
                )
            })}
        </div>
    )
}

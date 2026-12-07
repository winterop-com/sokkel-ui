import { addDays, isSameDay } from 'date-fns'
import type { ReactNode } from 'react'

import { cn } from '../../lib/cn'
import { writeDay } from '../../lib/dates'
import { useWords, type WordMessages, type WordsPart } from '../../lib/words'
import { DayAgenda } from './DayAgenda'
import { useOpenEvent } from './EventPopover'
import { eventsOn, type CalendarEvent, type CalendarWords } from './events'

export interface AgendaWords {
    /** A day's head. */
    day: (date: Date) => string
    today: string
    tomorrow: string
    /** Said when none of the days has anything on it. */
    empty: string
}

export const AGENDA_WORDS: AgendaWords = {
    day: (date) => writeDay(date, { weekday: 'long', month: 'long', day: 'numeric' }),
    today: 'Today',
    tomorrow: 'Tomorrow',
    empty: 'Nothing scheduled',
}

/** Where a catalog holds an agenda's words, and the arguments its phrases name. */
export const AGENDA_PART: WordsPart<AgendaWords> = { id: 'agenda', words: AGENDA_WORDS, args: { day: 'date' } }

/** An agenda's phrases as ICU messages in English, for the catalog. */
export const AGENDA_MESSAGES: WordMessages<AgendaWords> = { day: '{date, date, ::EEEEMMMMd}' }

export interface AgendaProps<E extends CalendarEvent> {
    /** The days it lists, in order. */
    days: readonly Date[]
    events: readonly E[]
    now?: Date
    /** Days with nothing on them: left out, or listed with a line saying so. */
    emptyDays?: 'hide' | 'show'
    renderDetail?: (event: E) => ReactNode
    openEvent?: string | null
    onOpenEventChange?: (id: string | null) => void
    onSelectEvent?: (event: E) => void
    className?: string
    words?: Partial<AgendaWords>
    /** The words of each day's list, as `DayAgenda` takes them. */
    calendarWords?: Partial<CalendarWords>
}

/**
 * Several days' events as one list, the agenda of a calendar: each day under a head that stays at
 * the top while its events scroll under it, saying Today or Tomorrow beside the date, then the day's
 * events as `DayAgenda` lists them, the line at now on today. Days with nothing on them are left out,
 * or with `emptyDays="show"` listed and said to be empty; when none has anything, one line says so.
 * Pressing an event opens its details when `renderDetail` is given.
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

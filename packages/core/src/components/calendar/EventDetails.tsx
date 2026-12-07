import { isSameDay } from 'date-fns'
import { Check, Clock, MapPin, Users, X } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '../../lib/cn'
import { KIND_FILL } from '../../lib/kind'
import { useWords, type WordMessages, type WordsPart } from '../../lib/words'
import { PersonAvatar } from '../PersonAvatar'
import { Segmented } from '../Segmented'
import type { CalendarEvent } from './events'
import { writeDay } from '../../lib/dates'
import { writeCount } from '../../lib/numbers'

/** How an invitee has answered: coming, not coming, maybe, or not yet. */
export type EventReply = 'accepted' | 'declined' | 'tentative' | 'none'

/** A person at an event, by name, with their picture when there is one, and how they have answered. */
export interface EventPerson {
    name: string
    image?: string
    reply?: EventReply
    /** The one who made the event, named so in the list. */
    organizer?: boolean
}

/** A line of the details with its own icon: the calendar, a run's state, a host. */
export interface EventFact {
    id: string
    icon: ReactNode
    content: ReactNode
}

export interface EventDetailsWords {
    /**
     * The date and time line: an event's start and end, and its span, `day` for a whole day, `days`
     * for an all-day event over several, `time` for a timed one.
     */
    when: (start: Date, end: Date, span: EventSpan) => string
    /** The badge after the pictures shown, for the people left out. */
    more: (count: number) => string
    people: string
    location: string
    /** Each reply as the list of people says it. */
    accepted: string
    declined: string
    tentative: string
    none: string
    organizer: string
    /** How many gave each reply, for the line over the list of people. */
    acceptedCount: (count: number) => string
    declinedCount: (count: number) => string
    tentativeCount: (count: number) => string
    noneCount: (count: number) => string
    /** What the reader's own reply control is called, and its three answers. */
    reply: string
    yes: string
    maybe: string
    no: string
}

/** How much of the calendar an event's date line covers: a whole day, several, or a time of day. */
export type EventSpan = 'day' | 'days' | 'time'

/** An event's span, for `words.when`. */
export function eventSpan(event: CalendarEvent): EventSpan {
    if (event.allDay !== true) return 'time'
    return isSameDay(event.start, event.end) ? 'day' : 'days'
}

const DAY: Intl.DateTimeFormatOptions = { weekday: 'long', month: 'long', day: 'numeric' }
const CLOCK: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }

/** `Thursday, November 5, 13:00 - 14:00`, a whole day, or the days an all-day event covers. */
function when(start: Date, end: Date, span: EventSpan): string {
    if (span === 'day') return writeDay(start, DAY)
    if (span === 'days') return `${writeDay(start, DAY)} to ${writeDay(end, DAY)}`
    return `${writeDay(start, DAY)}, ${writeDay(start, CLOCK)} - ${writeDay(end, CLOCK)}`
}

export const EVENT_DETAILS_WORDS: EventDetailsWords = {
    when,
    more: (count) => `+${writeCount(count)}`,
    people: 'People',
    location: 'Location',
    accepted: 'Going',
    declined: 'Not going',
    tentative: 'Maybe',
    none: 'Not answered',
    organizer: 'Organizer',
    acceptedCount: (count) => `${writeCount(count)} going`,
    declinedCount: (count) => `${writeCount(count)} not going`,
    tentativeCount: (count) => `${writeCount(count)} maybe`,
    noneCount: (count) => `${writeCount(count)} not answered`,
    reply: 'Going?',
    yes: 'Yes',
    maybe: 'Maybe',
    no: 'No',
}

/** Where a catalog holds an event's details's words, and the arguments its phrases name. */
export const EVENT_DETAILS_PART: WordsPart<EventDetailsWords> = {
    id: 'eventDetails',
    words: EVENT_DETAILS_WORDS,
    args: {
        when: 'start end span',
        more: 'count',
        acceptedCount: 'count',
        declinedCount: 'count',
        tentativeCount: 'count',
        noneCount: 'count',
    },
}

/** An event's details's phrases as ICU messages in English, for the catalog. */
export const EVENT_DETAILS_MESSAGES: WordMessages<EventDetailsWords> = {
    when: '{span, select, day {{start, date, ::EEEEMMMMd}} days {{start, date, ::EEEEMMMMd} to {end, date, ::EEEEMMMMd}} other {{start, date, ::EEEEMMMMd}, {start, time, ::HHmm} - {end, time, ::HHmm}}}',
    more: '+{count}',
    acceptedCount: '{count} going',
    declinedCount: '{count} not going',
    tentativeCount: '{count} maybe',
    noneCount: '{count} not answered',
}

const REPLIES = ['accepted', 'tentative', 'declined', 'none'] as const

/** The mark on an invitee's picture for their reply: a check, a question mark or a cross on its color. */
function ReplyMark({ reply }: { reply: EventReply }) {
    if (reply === 'none') return null
    return (
        <span
            aria-hidden
            data-reply={reply}
            className={cn(
                'absolute -right-0.5 -bottom-0.5 flex size-3 items-center justify-center rounded-full text-on-fill ring-1 ring-popover [&_svg]:size-2 [&_svg]:stroke-3',
                reply === 'accepted' && 'bg-good',
                reply === 'declined' && 'bg-critical',
                reply === 'tentative' && 'bg-warning text-2xs leading-none font-bold',
            )}
        >
            {reply === 'accepted' ? <Check /> : reply === 'declined' ? <X /> : '?'}
        </span>
    )
}

/** One line of the details: its icon in the faint ink, then what it says. */
function Line({ icon, label, children }: { icon: ReactNode; label?: string; children: ReactNode }) {
    return (
        <li className="flex min-w-0 items-center gap-2" aria-label={label}>
            <span className="flex size-4 shrink-0 items-center justify-center text-faint [&_svg]:size-4" aria-hidden>
                {icon}
            </span>
            {children}
        </li>
    )
}

export interface EventDetailsProps {
    event: CalendarEvent
    code?: boolean
    facts?: readonly EventFact[]
    /** Where it happens: a room, an address, a call. */
    location?: ReactNode
    people?: readonly EventPerson[]
    /** How many pictures show before the rest are counted. */
    peopleShown?: number
    /**
     * The reader's own answer, drawn at the foot as Yes, Maybe and No with `onReplyChange`; `none`
     * chooses none of them.
     */
    reply?: EventReply
    onReplyChange?: (reply: Exclude<EventReply, 'none'>) => void
    notes?: ReactNode
    actions?: ReactNode
    className?: string
    words?: Partial<EventDetailsWords>
}

/**
 * What an event is, as its popover or a dialog shows it: its color and title over the date and
 * time, then a line for each fact the app gives (`facts`: the calendar, a run's state, a host),
 * where it is, and who comes, their pictures up to `peopleShown` with a count of the rest and
 * their names after. Notes follow, and `actions` sit at the foot over a rule.
 *
 * When the people carry a `reply`, the line counts the replies, and the people are listed under it,
 * the organizer first and up to `peopleShown`: each picture wears a mark for the reply (a check for
 * going, a question mark for maybe, a cross for not going) and the reply is said at the row's end. With
 * `onReplyChange` the foot asks the reader's own answer, the current one chosen.
 *
 * Give it as a `renderDetail` to WeekGrid, MonthGrid or DayAgenda, or put it in a `DialogShell`.
 * `code` writes the title in the code face, as a job's name. The date and time are written by
 * `words.when`, which an app replaces for its own language and clock.
 */
export function EventDetails({
    event,
    code = false,
    facts,
    location,
    people,
    peopleShown = 5,
    reply,
    onReplyChange,
    notes,
    actions,
    className,
    words: given,
}: EventDetailsProps) {
    const words = useWords(EVENT_DETAILS_PART, given)
    const shown = people?.slice(0, peopleShown) ?? []
    const rest = (people?.length ?? 0) - shown.length
    const hasLines = (facts?.length ?? 0) > 0 || location !== undefined || shown.length > 0
    const replied = people?.some((person) => person.reply !== undefined) ?? false
    const listed = replied ? [...(people ?? [])].sort((a, b) => Number(b.organizer === true) - Number(a.organizer === true)) : []
    const counts = REPLIES.map((each) => [each, people?.filter((person) => (person.reply ?? 'none') === each).length ?? 0] as const)
        .filter(([, count]) => count > 0)
        .map(([each, count]) => words[`${each}Count`](count))
        .join(', ')
    return (
        <div data-slot="event-details" className={cn('flex min-w-0 flex-col gap-3', className)}>
            <div className="flex min-w-0 items-start gap-2">
                <span className={cn('mt-1.5 size-2.5 shrink-0 rounded-sm', KIND_FILL[event.color ?? 'blue'])} aria-hidden />
                <div className="flex min-w-0 flex-col gap-0.5">
                    <h3 className={cn('text-title font-semibold wrap-break-word', code && 'font-mono')}>{event.title}</h3>
                    <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                        <Clock className="size-3.5 shrink-0" aria-hidden />
                        {words.when(event.start, event.end, eventSpan(event))}
                    </span>
                </div>
            </div>
            {hasLines && (
                <ul className="flex min-w-0 flex-col gap-1.5 text-sm">
                    {facts?.map((fact) => (
                        <Line key={fact.id} icon={fact.icon}>
                            {fact.content}
                        </Line>
                    ))}
                    {location !== undefined && (
                        <Line icon={<MapPin />} label={words.location}>
                            <span className="min-w-0 truncate">{location}</span>
                        </Line>
                    )}
                    {shown.length > 0 && (
                        <Line icon={<Users />} label={words.people}>
                            {replied ? (
                                <span className="min-w-0 text-muted-foreground">{counts}</span>
                            ) : (
                                <>
                                    <span className="flex shrink-0 items-center gap-0.5">
                                        {shown.map((person) => (
                                            <PersonAvatar key={person.name} name={person.name} image={person.image} size="xs" />
                                        ))}
                                        {rest > 0 && (
                                            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-muted px-1 text-2xs font-medium text-muted-foreground">
                                                {words.more(rest)}
                                            </span>
                                        )}
                                    </span>
                                    <span className="min-w-0 truncate text-muted-foreground">
                                        {people?.map((person) => person.name).join(', ')}
                                    </span>
                                </>
                            )}
                        </Line>
                    )}
                </ul>
            )}
            {replied && (
                <ul aria-label={words.people} className="flex min-w-0 flex-col gap-1 pl-6 text-sm">
                    {listed.slice(0, peopleShown).map((person) => (
                        <li key={person.name} className="flex min-w-0 items-center gap-2">
                            <span className="relative flex shrink-0">
                                <PersonAvatar name={person.name} image={person.image} size="xs" />
                                <ReplyMark reply={person.reply ?? 'none'} />
                            </span>
                            <span className="min-w-0 truncate">{person.name}</span>
                            {person.organizer === true && <span className="shrink-0 text-xs text-muted-foreground">{words.organizer}</span>}
                            <span className="ml-auto shrink-0 text-xs text-muted-foreground">
                                {person.organizer === true && person.reply === undefined ? null : words[person.reply ?? 'none']}
                            </span>
                        </li>
                    ))}
                    {rest > 0 && <li className="text-xs text-muted-foreground">{words.more(rest)}</li>}
                </ul>
            )}
            {notes !== undefined && <div className="text-sm leading-5 text-pretty wrap-break-word">{notes}</div>}
            {onReplyChange !== undefined && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                    <span className="text-sm font-medium">{words.reply}</span>
                    <Segmented<EventReply>
                        label={words.reply}
                        size="sm"
                        value={reply ?? 'none'}
                        onValueChange={(next) => next !== 'none' && onReplyChange(next)}
                        options={[
                            { value: 'accepted', label: words.yes },
                            { value: 'tentative', label: words.maybe },
                            { value: 'declined', label: words.no },
                        ]}
                    />
                </div>
            )}
            {actions !== undefined && (
                <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-3">{actions}</div>
            )}
        </div>
    )
}

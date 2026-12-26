'use client'
import { Check, Clock, MapPin, Users, X } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '../../lib/cn'
import { KIND_FILL } from '../../lib/kind'
import { useWords } from '../../lib/words'
import { PersonAvatar } from '../PersonAvatar'
import { Segmented } from '../Segmented'
import type { CalendarEvent } from './events'
import { EVENT_DETAILS_PART, eventSpan } from './EventDetails.shared'

export { EVENT_DETAILS_MESSAGES, EVENT_DETAILS_PART, EVENT_DETAILS_WORDS, eventSpan } from './EventDetails.shared'

/** The answer of an invited person: they come, they do not come, maybe, or no answer yet. */
export type EventReply = 'accepted' | 'declined' | 'tentative' | 'none'

/** A person at an event: the name, an optional picture, and the answer. */
export interface EventPerson {
    name: string
    image?: string
    reply?: EventReply
    /** Marks the person who made the event. The list shows this. */
    organizer?: boolean
}

/** A line of the details with its own icon: the calendar, the state of a run, a host. */
export interface EventFact {
    id: string
    icon: ReactNode
    content: ReactNode
}

export interface EventDetailsWords {
    /**
     * The date and time line, from the start, the end and the span of an event. The span is `day` for a
     * whole day, `days` for an all-day event over several days, and `time` for a timed event.
     */
    when: (start: Date, end: Date, span: EventSpan) => string
    /** The badge after the pictures, for the people who are left out. */
    more: (count: number) => string
    people: string
    location: string
    /** Each reply, as the list of people shows it. */
    accepted: string
    declined: string
    tentative: string
    none: string
    organizer: string
    /** The number of people for each reply, for the line above the list of people. */
    acceptedCount: (count: number) => string
    declinedCount: (count: number) => string
    tentativeCount: (count: number) => string
    noneCount: (count: number) => string
    /** The name of the reader's own reply control, and its three answers. */
    reply: string
    yes: string
    maybe: string
    no: string
}

/** How much of the calendar the date line of an event covers: a whole day, several days, or a time of day. */
export type EventSpan = 'day' | 'days' | 'time'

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
    /** Where the event is: a room, an address or a call. */
    location?: ReactNode
    people?: readonly EventPerson[]
    /** The number of pictures to show. A count replaces the others. */
    peopleShown?: number
    /**
     * The reader's own answer. With `onReplyChange` it shows in the foot as Yes, Maybe and No. With
     * `none`, no answer is selected.
     */
    reply?: EventReply
    onReplyChange?: (reply: Exclude<EventReply, 'none'>) => void
    notes?: ReactNode
    actions?: ReactNode
    className?: string
    words?: Partial<EventDetailsWords>
}

/**
 * The details of an event, for its popover or a dialog. The color and the title are above the date and
 * time. Then there is a line for each of the app's `facts` (the calendar, the state of a run, a host),
 * the location, and the people. The line for the people shows up to `peopleShown` pictures, a count of
 * the others, and then the names. Notes follow, and `actions` are in the foot below a rule.
 *
 * When the people have a `reply`, the line counts the replies. The list of people is below it, with the
 * organizer first and up to `peopleShown` people. Each picture has a mark for the reply: a check for
 * yes, a question mark for maybe, and a cross for no. The words of the reply are at the end of the row.
 * With `onReplyChange`, the foot asks for the reader's own answer and shows the current one as
 * selected.
 *
 * Use it as a `renderDetail` of WeekGrid, MonthGrid or DayAgenda, or put it in a `DialogShell`. `code`
 * puts the title in the code face, for the name of a job. `words.when` writes the date and time, and an
 * app can replace it for its own language and clock.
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

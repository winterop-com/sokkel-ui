'use client'

import { Bus, Info, TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'

import { useFitRows } from '../hooks/use-fit-rows'
import { cn } from '../lib/cn'
import { useWords } from '../lib/words'
import { LineBadge, type LineHue } from './LineBadge'
import { DEPARTURE_BOARD_PART } from './DepartureBoard.shared'

export { DEPARTURE_BOARD_MESSAGES, DEPARTURE_BOARD_PART, DEPARTURE_BOARD_WORDS } from './DepartureBoard.shared'

/**
 * The status of a departure: on time, late with a new time, cancelled, replaced (such as by a bus),
 * or on a different track than planned.
 */
export type DepartureStatus = 'onTime' | 'delayed' | 'cancelled' | 'replaced' | 'changed'

/**
 * How strong the look of a departure is, in addition to its status. It is for a thing to watch, or a
 * departure that the traveler will soon miss.
 */
export type DepartureTone = 'warning' | 'critical'

/** One departure on the board. */
export interface Departure {
    id: string
    /** The departure time, as the app writes it, such as 12:05. */
    time: string
    /** The new time of a late departure. The planned time is beside it, with a line through it. */
    expected?: string
    /** The line of the departure. */
    line?: { code: string; hue?: LineHue; name?: string }
    /** The destination. */
    destination: string
    /** The stops on the way, in order. */
    via?: readonly string[]
    /** The track or platform of the departure. */
    track?: string
    /** The default is on time. */
    status?: DepartureStatus
    /**
     * What the status means, in the app's own words, such as the cancelled part of the route. It is
     * in the color of the status and replaces the stops.
     */
    note?: ReactNode
    /**
     * The ink of the row, in place of the warning ink of the status. It applies to the time, the mark
     * and the note, and the mark pulses for the critical one. On a departure that is on time, it also
     * adds the mark and the note.
     */
    tone?: DepartureTone
    /** The row's own word in the status column. It replaces the board's word for the status. */
    statusWord?: string
    /** The operator, such as its mark, at the end of the row. */
    operator?: ReactNode
}

export interface DepartureBoardWords {
    title: string
    /** The head of the track column. */
    track: string
    /** The words in the status column, for each status. A delayed departure shows its new time there. */
    cancelled: string
    replaced: string
    changed: string
    delayed: (time: string) => string
    /** The word before the stops. */
    via: string
    /** The text when there are no departures. */
    empty: string
    /** The last line where the board leaves rows out: how many. */
    more: (count: number) => string
}

/** `md` is for a board in a page. `lg` is for a wall screen that people read from across a hall. */
export type DepartureBoardSize = 'md' | 'lg'

export interface DepartureBoardProps {
    departures: readonly Departure[]
    /** A second, lighter title beside the first, such as the same word in another language. */
    subtitle?: ReactNode
    /** The current time, large at the end of the head. */
    clock?: ReactNode
    /** Whether the stops show. The note of a status replaces them with either value. */
    showVia?: boolean
    size?: DepartureBoardSize
    /**
     * Fills the height of its box and shows only the rows that fit. The last line gives the number of
     * the other rows. Use it for a board on a wall that never scrolls.
     */
    fit?: boolean
    /** The number of departures that the app leaves out of the given ones. The last line, "and N more", counts them. */
    more?: number
    words?: Partial<DepartureBoardWords>
    className?: string
}

const TEXT: Record<DepartureBoardSize, { row: string; time: string; destination: string; aside: string; head: string; clock: string }> = {
    md: {
        row: 'min-h-10 py-1.5',
        time: 'text-body',
        destination: 'text-body font-medium',
        aside: 'text-help',
        head: 'text-section-title',
        clock: 'text-section-title',
    },
    lg: {
        row: 'min-h-14 py-2',
        time: 'text-page-title',
        destination: 'text-page-title',
        aside: 'text-body',
        head: 'text-page-title',
        clock: 'text-statistic',
    },
}

/** Each tone's ink, for text and for a mark's ground. */
const TONE_INK: Record<DepartureTone, { text: string; ground: string }> = {
    warning: { text: 'text-warning-ink', ground: 'bg-warning-ink' },
    critical: { text: 'text-critical-ink', ground: 'bg-critical-ink' },
}

/** The mark beside a status that changes the journey, or beside any departure given a tone. */
function StatusMark({ status, tone, size }: { status: DepartureStatus; tone?: DepartureTone; size: DepartureBoardSize }) {
    if (tone === undefined && (status === 'onTime' || status === 'delayed')) return null
    const Icon = status === 'replaced' ? Bus : status === 'cancelled' || tone === 'critical' ? TriangleAlert : Info
    return (
        <span
            aria-hidden
            data-slot="departure-mark"
            className={cn(
                'flex shrink-0 items-center justify-center rounded-full text-background',
                TONE_INK[tone ?? 'warning'].ground,
                tone === 'critical' && 'animate-live',
                size === 'lg' ? 'size-8' : 'size-6',
            )}
        >
            <Icon className={size === 'lg' ? 'size-5' : 'size-3.5'} />
        </span>
    )
}

/**
 * The departures from a station, as on its board. The head has the title, an optional second title
 * beside it, and the clock. Then there is one row for each departure, in the given order. A row
 * shows:
 *
 * - the time, where a late one has a line through it, beside its new time
 * - the badge of the line, and the destination
 * - the status and the track
 * - the stops on the way, or for a cancelled, replaced or changed departure, what the status means
 *
 * A status that changes the journey is in the warning color with its mark. In a narrow space, the
 * stops and the note of each row are below the destination. `lg` is the size for a wall.
 */
export function DepartureBoard({
    departures,
    subtitle,
    clock,
    showVia = true,
    size = 'md',
    fit = false,
    more = 0,
    words: given,
    className,
}: DepartureBoardProps) {
    const words = useWords(DEPARTURE_BOARD_PART, given)
    const rows = useFitRows<HTMLOListElement>(departures, fit, more)
    const text = TEXT[size]
    const said = (departure: Departure): string | undefined => {
        if (departure.statusWord !== undefined) return departure.statusWord
        const status = departure.status ?? 'onTime'
        if (status === 'onTime') return undefined
        if (status === 'delayed') return departure.expected === undefined ? undefined : words.delayed(departure.expected)
        return words[status]
    }
    const troubleOf = (departure: Departure) => departure.status ?? 'onTime'
    return (
        <section
            data-slot="departure-board"
            className={cn('@container min-w-0 overflow-hidden rounded-surface bg-card text-card-foreground', fit && 'h-full', className)}
        >
            {/* One grid for the head and every row, so each column lines up down the board. */}
            <div
                className={cn(
                    'grid min-w-0 grid-cols-[auto_auto_minmax(0,1fr)_auto] gap-x-3',
                    fit && 'h-full grid-rows-[auto_minmax(0,1fr)]',
                    '@2xl:grid-cols-[auto_auto_minmax(0,1fr)_auto_minmax(2.5rem,auto)_minmax(0,1.2fr)_auto]',
                )}
            >
                <header
                    data-slot="departure-board-head"
                    className="col-span-full grid grid-cols-subgrid items-center bg-primary px-3 py-2 text-primary-foreground @3xl:px-4"
                >
                    <h2 className={cn('col-span-3 min-w-0 truncate @2xl:col-span-4', text.head)}>
                        <span className="font-semibold">{words.title}</span>
                        {subtitle !== undefined && <span className="ms-2 font-normal opacity-80">{subtitle}</span>}
                    </h2>
                    <span className={cn('hidden text-center @2xl:block', size === 'lg' ? 'text-body' : 'text-help')}>{words.track}</span>
                    <span className={cn('text-end font-semibold tabular-nums @2xl:col-span-2', text.clock)}>{clock}</span>
                </header>
                {departures.length === 0 ? (
                    <p className="col-span-full px-3 py-6 text-center text-muted-foreground @3xl:px-4">{words.empty}</p>
                ) : (
                    <ol
                        ref={rows.ref}
                        data-slot="departure-board-rows"
                        className={cn(
                            'col-span-full grid grid-cols-subgrid divide-y divide-border',
                            fit && 'content-start overflow-hidden',
                        )}
                    >
                        {departures.slice(0, rows.shown).map((departure) => {
                            const status = troubleOf(departure)
                            const word = said(departure)
                            const late = departure.expected !== undefined && status === 'delayed'
                            const tone = departure.tone
                            const ink = TONE_INK[tone ?? 'warning'].text
                            const aside =
                                departure.note !== undefined && (status !== 'onTime' || tone !== undefined) ? (
                                    <span className={ink}>{departure.note}</span>
                                ) : showVia && departure.via !== undefined && departure.via.length > 0 ? (
                                    <span className="text-muted-foreground">
                                        {words.via} {departure.via.join(' · ')}
                                    </span>
                                ) : undefined
                            const track = (
                                <span className={cn('font-semibold tabular-nums', text.time, status === 'changed' && ink)}>
                                    {departure.track}
                                </span>
                            )
                            return (
                                <li
                                    key={departure.id}
                                    data-slot="departure"
                                    data-fit-row
                                    data-status={status}
                                    data-tone={tone}
                                    className={cn('col-span-full grid grid-cols-subgrid items-center px-3 @3xl:px-4', text.row)}
                                >
                                    <span className={cn('flex flex-col leading-tight tabular-nums', text.time, tone !== undefined && ink)}>
                                        <span className={cn(late && 'text-muted-foreground line-through')}>{departure.time}</span>
                                        {late && <span className={ink}>{departure.expected}</span>}
                                    </span>
                                    <span className="flex">
                                        {departure.line !== undefined && (
                                            <LineBadge
                                                code={departure.line.code}
                                                hue={departure.line.hue}
                                                name={departure.line.name}
                                                size={size === 'lg' ? 'lg' : 'md'}
                                            />
                                        )}
                                    </span>
                                    <span className="flex min-w-0 flex-col">
                                        <span
                                            className={cn(
                                                'truncate',
                                                text.destination,
                                                status === 'cancelled' && 'text-muted-foreground line-through',
                                            )}
                                        >
                                            {departure.destination}
                                        </span>
                                        {aside !== undefined && <span className={cn('truncate @2xl:hidden', text.aside)}>{aside}</span>}
                                    </span>
                                    <span className="flex items-center justify-end gap-2">
                                        {word !== undefined && (
                                            <span aria-hidden className={cn('hidden font-semibold @2xl:inline', ink, text.destination)}>
                                                {word}
                                            </span>
                                        )}
                                        <StatusMark status={status} tone={tone} size={size} />
                                        <span className="@2xl:hidden">{track}</span>
                                    </span>
                                    <span className="hidden text-center @2xl:block">{track}</span>
                                    <span className={cn('hidden min-w-0 truncate @2xl:block', text.aside)}>{aside}</span>
                                    <span className="hidden justify-end @2xl:flex">{departure.operator}</span>
                                    {word !== undefined && <span className="sr-only">{word}</span>}
                                </li>
                            )
                        })}
                        {(rows.hidden > 0 || rows.measuring) && (
                            <li
                                data-slot="departure-board-more"
                                data-fit-more
                                className={cn('col-span-full px-3 py-1.5 text-muted-foreground @3xl:px-4', text.aside)}
                            >
                                {words.more(rows.hidden)}
                            </li>
                        )}
                    </ol>
                )}
            </div>
        </section>
    )
}

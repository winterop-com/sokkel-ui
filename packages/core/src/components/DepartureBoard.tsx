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
 * How a departure runs: on time; late, with a new time; cancelled; replaced, such as by a bus; or
 * leaving from another track than planned.
 */
export type DepartureStatus = 'onTime' | 'delayed' | 'cancelled' | 'replaced' | 'changed'

/** How loud a departure is, beyond its status: something to watch, or something about to be lost. */
export type DepartureTone = 'warning' | 'critical'

/** One departure on the board. */
export interface Departure {
    id: string
    /** When it leaves, as the app writes it, such as 12:05. */
    time: string
    /** The new time, when it runs late: the planned one is struck through beside it. */
    expected?: string
    /** The line it runs as. */
    line?: { code: string; hue?: LineHue; name?: string }
    /** Where it goes. */
    destination: string
    /** Where it calls on the way, in order. */
    via?: readonly string[]
    /** The track or platform it leaves from. */
    track?: string
    /** On time by default. */
    status?: DepartureStatus
    /** What the status means, in the app's words, such as which stretch is cancelled; in the status's color, in place of the stops. */
    note?: ReactNode
    /**
     * The row's own ink in place of the status's warning: its time, its mark and its note, the
     * critical one's mark pulsing. Given to an on-time departure, it draws the mark and note too.
     */
    tone?: DepartureTone
    /** The row's own word in the status column, in place of the board's word for its status. */
    statusWord?: string
    /** Who runs it, such as an operator's mark, at the row's end. */
    operator?: ReactNode
}

export interface DepartureBoardWords {
    title: string
    /** The track column's head. */
    track: string
    /** The status said in its column, by status; delayed says the new time. */
    cancelled: string
    replaced: string
    changed: string
    delayed: (time: string) => string
    /** Before the stops it calls at. */
    via: string
    /** Said where there is nothing to leave. */
    empty: string
    /** The last line where rows are left out: how many. */
    more: (count: number) => string
}

/** `md` for a board in a page, `lg` for a screen on a wall read from across a hall. */
export type DepartureBoardSize = 'md' | 'lg'

export interface DepartureBoardProps {
    departures: readonly Departure[]
    /** A second title beside the first, lighter, such as the same word in another language. */
    subtitle?: ReactNode
    /** The time, drawn large at the head's end. */
    clock?: ReactNode
    /** Whether the stops are shown: they give way to the status's note either way. */
    showVia?: boolean
    size?: DepartureBoardSize
    /**
     * Fills the height it is given and draws only the rows that fit it, the last line saying how many
     * more there are, as a board on a wall that never scrolls.
     */
    fit?: boolean
    /** Departures the app leaves out beyond those given, counted in the last line's "and N more". */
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
 * The departures from a station, as its board shows them: a head with the title (and a second one
 * beside it) and the clock, then one row a departure, in the order given: the time (a late one's
 * struck through beside its new time), the line's badge, where it goes, how it runs, the track, and
 * where it calls on the way, which a cancelled, replaced or changed departure gives up to what that
 * means. A status that changes the journey is said in the warning color with its mark. In a narrow
 * room each row's stops and note go under where it goes; `lg` sets it for a wall.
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

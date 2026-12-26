'use client'

import { useEffect, useLayoutEffect, useMemo, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from 'react'

import { GripVertical } from 'lucide-react'

import { useLocale, useWords } from '../lib/words'
import { cn } from '../lib/cn'
import { dateTimeWriter } from '../lib/dates'
import { axisShare as share, tickLabeler, timelineMs, timelineTicks, type TimelineTime } from '../lib/time-axis'
import { TimeGrid, TimeTicks } from './time-axis'
import { Dot } from './Dot'
import { useStatus } from './StatusProvider'
import { RUN_TIMELINE_PART, formatShift } from './RunTimeline.shared'

export { RUN_TIMELINE_MESSAGES, RUN_TIMELINE_PART, RUN_TIMELINE_WORDS, formatShift, timelineMs, timelineTicks } from './RunTimeline.shared'

/** A time: an ISO 8601 text or milliseconds since the epoch. */
export type RunTimelineTime = TimelineTime

/** One run in a lane. */
export interface RunTimelineRun {
    id: string
    /** When the run starts, or when it is scheduled to start. */
    at: RunTimelineTime
    /** When the run ended. A run without an end shows as a mark at its start. */
    end?: RunTimelineTime
    /**
     * The state of the run, which the status map must know: `succeeded`, `failed`. A run after `now`
     * shows hollow as scheduled, for any state.
     */
    status?: string
}

/** One row of the timeline: a job and its runs. */
export interface RunTimelineLane {
    id: string
    /** The subject of the lane, such as the name of the job. */
    name: ReactNode
    /** The name as text, for a screen reader and the drag. The default is `name` when that is text. */
    label?: string
    /** A line under the name: the state of the lane, or what is in it (`Paused`, `nothing scheduled`). */
    detail?: ReactNode
    runs: readonly RunTimelineRun[]
    /**
     * A row with the total of the others, such as how many runs there are at the same time. It is
     * strong, below a line, and the user cannot select it.
     */
    total?: boolean
}

/** How far the upcoming runs of a lane moved, for `onShift`. */
export interface RunTimelineShift {
    lane: string
    /** The distance in milliseconds. A value above zero is later. */
    by: number
}

export interface RunTimelineWords {
    /** The label on the line at the current time. */
    now: string
    /** The entry in the legend for a future run. */
    scheduled: string
    /** The text beside the legend while the user can shift a lane. */
    hint: string
    /** The name of a lane's upcoming runs for a screen reader. */
    upcoming: (lane: string) => string
    /** The text on the card that follows the pointer. It gets the distance of the runs as text. */
    by: (amount: string) => string
    /** The announcement after the runs moved. */
    shifted: (lane: string, amount: string) => string
}

export interface RunTimelineProps {
    lanes: readonly RunTimelineLane[]
    /** The start of the axis. */
    from: RunTimelineTime
    /** The end of the axis. */
    to: RunTimelineTime
    /** The current time, shown as a line. Runs after it are upcoming. Without it, no run is upcoming. */
    now?: RunTimelineTime
    /** The selected lane, which shows raised. `onShift` moves its upcoming runs. */
    selected?: string | null
    /** Called with the lane that the user presses. */
    onSelect?: (lane: string) => void
    /**
     * Called after a person drags the upcoming runs of the selected lane sideways, or moves them with
     * the arrow keys. A key moves them by `snap`, or by a tick with Shift. The runs stay in their
     * place until the app moves them.
     */
    onShift?: (shift: RunTimelineShift) => void
    /** The step of a shift, in milliseconds. The default is a quarter of a tick. */
    snap?: number
    /**
     * The states in the legend, in order, with Scheduled after them. The default is the states of the
     * shown runs. `false` hides the legend.
     */
    legend?: readonly string[] | false
    /** The IANA time zone of the ticks and times. The default is the time zone of the browser. */
    timeZone?: string
    /** The locale of the times. */
    locale?: string
    words?: Partial<RunTimelineWords>
    className?: string
}

/** The share of the axis a time stands at, as a CSS length. */
function percent(value: number): string {
    return `${String(value * 100)}%`
}

type DragLayer = typeof import('./run-timeline-drag')
let dragLayer: DragLayer | undefined
let dragLoad: Promise<DragLayer> | undefined

/** The drag layer, fetched the first time a timeline that shifts runs is drawn. */
function useDragLayer(wanted: boolean): DragLayer | undefined {
    const [loaded, setLoaded] = useState(dragLayer)
    useEffect(() => {
        if (!wanted || loaded !== undefined) return
        let live = true
        dragLoad ??= import('./run-timeline-drag').then(
            (module) => (dragLayer = module),
            (error: unknown) => {
                dragLoad = undefined
                throw error
            },
        )
        dragLoad.then(
            (module) => {
                if (live) setLoaded(module)
            },
            () => undefined,
        )
        return () => {
            live = false
        }
    }, [wanted, loaded])
    return wanted ? (loaded ?? dragLayer) : undefined
}

/**
 * Jobs and their runs along one time axis, with one lane for each job. The name and state of the job
 * are at the start of the lane. Its runs are marks at their times, in the color of their state, and
 * future runs are hollow. A line shows the current time. The ticks fit the width and use the clock of
 * the time zone.
 *
 * The user can select a lane. With `onShift`, a person can drag the upcoming runs of the selected
 * lane sideways as one group, in steps of `snap`. A card at the pointer shows the distance. The arrow
 * keys move the runs from the keyboard. A `total` lane, such as how many runs there are at the same
 * time, is the last row of the list.
 */
export function RunTimeline({
    lanes,
    from: fromTime,
    to: toTime,
    now: nowTime,
    selected = null,
    onSelect,
    onShift,
    snap,
    legend,
    timeZone,
    locale,
    words: given,
    className,
}: RunTimelineProps) {
    const own = useWords(RUN_TIMELINE_PART)
    const words = useMemo(() => ({ ...own, ...given }), [own, given])
    const providerLocale = useLocale()
    const shownLocale = locale ?? providerLocale
    const from = timelineMs(fromTime)
    const to = timelineMs(toTime)
    const now = nowTime === undefined ? undefined : timelineMs(nowTime)
    // The axis is held in state, so a timeline drawn again around its drag layer measures the new one.
    const [axis, setAxis] = useState<HTMLDivElement | null>(null)
    const [width, setWidth] = useState(0)
    useLayoutEffect(() => {
        if (axis === null) return
        setWidth(axis.clientWidth)
        const observer = new ResizeObserver(() => setWidth(axis.clientWidth))
        observer.observe(axis)
        return () => observer.disconnect()
    }, [axis])
    const { step, ticks } = useMemo(() => timelineTicks(from, to, width || 640, timeZone), [from, to, width, timeZone])
    const grain = snap ?? step / 4
    const tickWords = useMemo(() => tickLabeler(shownLocale, timeZone, step), [shownLocale, timeZone, step])
    const runWords = useMemo(
        () =>
            dateTimeWriter(shownLocale, {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
                hourCycle: 'h23',
                timeZone,
            }),
        [shownLocale, timeZone],
    )

    const chosen = lanes.find((lane) => lane.id === selected && lane.total !== true)
    const upcomingOf = (lane: RunTimelineLane) => (now === undefined ? [] : lane.runs.filter((run) => timelineMs(run.at) > now))
    const shiftable = onShift !== undefined && chosen !== undefined && upcomingOf(chosen).length > 0
    const layer = useDragLayer(onShift !== undefined)
    const [carry, setCarryState] = useState<number | null>(null)
    // The card at the pointer is drawn once when a drag starts, so it reads the shift from here as it changes.
    const carried = useMemo(() => carryStore(), [])
    const setCarry = (value: number | null) => {
        setCarryState(value)
        carried.set(value ?? 0)
    }
    const [said, setSaid] = useState('')

    /** The shift a drag of `pixels` makes, snapped, never before the current time. */
    const shiftFor = (pixels: number, lane: RunTimelineLane): number => {
        const raw = width === 0 ? 0 : (pixels / width) * (to - from)
        const snapped = Math.round(raw / grain) * grain
        const first = Math.min(...upcomingOf(lane).map((run) => timelineMs(run.at)))
        return now === undefined ? snapped : Math.max(snapped, Math.ceil((now - first) / grain) * grain)
    }
    const shift = (lane: RunTimelineLane, by: number) => {
        if (by === 0) return
        onShift?.({ lane: lane.id, by })
        setSaid(words.shifted(lane.label ?? String(lane.name), formatShift(by)))
    }

    const states = useMemo(() => {
        if (legend === false) return []
        if (legend !== undefined) return legend
        const seen: string[] = []
        for (const lane of lanes)
            for (const run of lane.runs)
                if ((now === undefined || timelineMs(run.at) <= now) && run.status !== undefined && !seen.includes(run.status))
                    seen.push(run.status)
        return seen
    }, [legend, lanes, now])
    const anyUpcoming = now !== undefined && lanes.some((lane) => lane.runs.some((run) => timelineMs(run.at) > now))

    const grid = <TimeGrid from={from} to={to} ticks={ticks} mark={now} />

    const body = (
        <div className={cn('flex min-w-0 flex-col overflow-hidden rounded-surface border border-border bg-card text-sm', className)}>
            {(states.length > 0 || anyUpcoming || shiftable) && legend !== false && (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-border px-3 py-2 text-xs text-muted-foreground">
                    {states.map((state) => (
                        <LegendEntry key={state} state={state} />
                    ))}
                    {anyUpcoming && (
                        <span className="flex items-center gap-1.5">
                            <Dot outline size="md" color="var(--muted-foreground)" />
                            {words.scheduled}
                        </span>
                    )}
                    {shiftable && <span className="ms-auto max-sm:hidden">{words.hint}</span>}
                </div>
            )}
            <div className="flex border-b border-border">
                <div className="w-28 shrink-0 sm:w-48" />
                <TimeTicks
                    ref={setAxis}
                    from={from}
                    to={to}
                    ticks={ticks}
                    width={width}
                    label={tickWords}
                    mark={now === undefined ? undefined : { at: now, label: words.now }}
                />
            </div>
            {lanes.map((lane) => {
                const chosenLane = lane.id === chosen?.id
                const label = lane.label ?? (typeof lane.name === 'string' ? lane.name : lane.id)
                const upcoming = upcomingOf(lane)
                const moving = chosenLane && carry !== null ? carry : 0
                const name = (
                    <>
                        <span className={cn('block truncate font-mono', lane.total === true ? 'font-sans font-semibold' : 'font-medium')}>
                            {lane.name}
                        </span>
                        {lane.detail !== undefined && <span className="block truncate text-xs text-muted-foreground">{lane.detail}</span>}
                    </>
                )
                return (
                    <div
                        key={lane.id}
                        data-lane={lane.id}
                        data-selected={chosenLane || undefined}
                        className={cn(
                            'flex border-b border-border last:border-b-0',
                            lane.total === true && 'border-t border-border-strong',
                            chosenLane && 'bg-accent',
                        )}
                    >
                        {onSelect !== undefined && lane.total !== true ? (
                            <button
                                type="button"
                                aria-pressed={chosenLane}
                                onClick={() => onSelect(lane.id)}
                                className={cn(
                                    'w-28 shrink-0 border-s-2 border-transparent px-3 py-2 text-start outline-offset-focus-inset hover:bg-muted focus-visible:outline-focus focus-visible:outline-ring focus-visible:outline-solid sm:w-48',
                                    chosenLane && 'border-primary hover:bg-accent',
                                )}
                            >
                                {name}
                            </button>
                        ) : (
                            <div className="w-28 shrink-0 border-s-2 border-transparent px-3 py-2 sm:w-48">{name}</div>
                        )}
                        {/* A press anywhere in another lane chooses it, as its name does; the name stays the control a keyboard uses. */}
                        <div
                            data-lane-track
                            onClick={onSelect !== undefined && lane.total !== true && !chosenLane ? () => onSelect(lane.id) : undefined}
                            className={cn(
                                'relative min-h-12 min-w-0 flex-1 overflow-hidden',
                                onSelect !== undefined && lane.total !== true && !chosenLane && 'cursor-pointer hover:bg-muted/50',
                            )}
                        >
                            {grid}
                            {lane.runs.map((run) => {
                                const isUpcoming = now !== undefined && timelineMs(run.at) > now
                                const by = isUpcoming ? moving : 0
                                return (
                                    <RunMark
                                        key={run.id}
                                        run={run}
                                        upcoming={isUpcoming}
                                        from={from}
                                        to={to}
                                        by={by}
                                        faded={isUpcoming && moving !== 0}
                                        title={`${run.status ?? words.scheduled}, ${runWords.format(timelineMs(run.at))}`}
                                    />
                                )
                            })}
                            {chosenLane && shiftable && (
                                <ShiftHandle
                                    layer={layer}
                                    id={lane.id}
                                    label={words.upcoming(label)}
                                    left={share((now ?? Math.min(...upcoming.map((run) => timelineMs(run.at)))) + moving, from, to)}
                                    right={share(Math.max(...upcoming.map((run) => timelineMs(run.at))) + moving, from, to)}
                                    preview={() => <ShiftAmount store={carried} say={words.by} />}
                                    onKeyDown={(event) => {
                                        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
                                        event.preventDefault()
                                        const amount = (event.shiftKey ? step : grain) * (event.key === 'ArrowLeft' ? -1 : 1)
                                        const first = Math.min(...upcoming.map((run) => timelineMs(run.at)))
                                        shift(lane, now !== undefined && first + amount <= now ? 0 : amount)
                                    }}
                                />
                            )}
                        </div>
                    </div>
                )
            })}
            <span aria-live="polite" className="sr-only">
                {said}
            </span>
        </div>
    )

    if (layer === undefined || chosen === undefined) return body
    return (
        <layer.ShiftDragArea
            onMove={(pixels) => setCarry(shiftFor(pixels, chosen))}
            onEnd={(pixels) => {
                setCarry(null)
                shift(chosen, shiftFor(pixels, chosen))
            }}
            onCancel={() => setCarry(null)}
        >
            {body}
        </layer.ShiftDragArea>
    )
}

interface CarryStore {
    get: () => number
    set: (value: number) => void
    subscribe: (listener: () => void) => () => void
}

/** Where a drag has carried the runs, for the card at the pointer to follow. */
function carryStore(): CarryStore {
    let value = 0
    const listeners = new Set<() => void>()
    return {
        get: () => value,
        set: (next) => {
            value = next
            for (const listener of listeners) listener()
        },
        subscribe: (listener) => {
            listeners.add(listener)
            return () => listeners.delete(listener)
        },
    }
}

/** How far the runs move, on the card at the pointer. */
function ShiftAmount({ store, say }: { store: CarryStore; say: (amount: string) => string }) {
    const by = useSyncExternalStore(store.subscribe, store.get, store.get)
    return <span className="block px-2 py-1 font-mono text-xs">{say(formatShift(by))}</span>
}

function LegendEntry({ state }: { state: string }) {
    const look = useStatus(state)
    return (
        <span className="flex items-center gap-1.5">
            <Dot size="md" status={state} />
            {look.label}
        </span>
    )
}

interface RunMarkProps {
    run: RunTimelineRun
    upcoming: boolean
    from: number
    to: number
    /** How far a drag carries it now, in milliseconds. */
    by: number
    faded: boolean
    title: string
}

/** A run where it fell: a bar from its start to its end, or a mark at its start; hollow while it is still to come. */
function RunMark({ run, upcoming, from, to, by, faded, title }: RunMarkProps) {
    const look = useStatus(run.status ?? '')
    const at = timelineMs(run.at) + by
    const end = run.end === undefined ? undefined : timelineMs(run.end) + by
    if (end !== undefined ? end < from || at > to : at < from || at > to) return null
    const left = share(at, from, to)
    const color = upcoming ? 'var(--muted-foreground)' : look.css
    return (
        <>
            {faded && (
                <span
                    aria-hidden
                    className="absolute top-1/2 h-4 w-1 -translate-x-1/2 -translate-y-1/2 rounded-mini border border-dashed border-border-strong"
                    style={{ left: percent(share(timelineMs(run.at), from, to)) }}
                />
            )}
            <span
                title={title}
                data-run={run.id}
                className={cn(
                    'absolute top-1/2 z-2 h-4 -translate-y-1/2 rounded-mini',
                    end === undefined ? 'w-1 -translate-x-1/2' : 'min-w-1',
                    upcoming && 'border',
                )}
                style={{
                    left: percent(left),
                    width: end === undefined ? undefined : percent(share(end, from, to) - left),
                    backgroundColor: upcoming ? undefined : color,
                    borderColor: upcoming ? color : undefined,
                }}
            />
        </>
    )
}

interface ShiftHandleProps {
    layer: DragLayer | undefined
    id: string
    label: string
    left: number
    right: number
    preview: () => ReactNode
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => void
}

/** The chosen lane's upcoming runs as one thing to drag, or to move with the arrows once focused. */
function ShiftHandle({ layer, id, label, left, right, preview, onKeyDown }: ShiftHandleProps) {
    const draw = (ref?: (element: HTMLElement | null) => void, press?: object) => (
        <span
            ref={ref}
            {...press}
            title={label}
            role="button"
            tabIndex={0}
            aria-label={label}
            aria-keyshortcuts="ArrowLeft ArrowRight Shift+ArrowLeft Shift+ArrowRight"
            onKeyDown={onKeyDown}
            data-shift-handle
            className="absolute inset-y-1 z-3 cursor-grab touch-none rounded-control border border-dashed border-primary/50 bg-primary/5 outline-offset-focus-inset hover:bg-primary/10 focus-visible:outline-focus focus-visible:outline-ring focus-visible:outline-solid active:cursor-grabbing"
            // From the current time to two spacing steps past the last run, so the whole stretch ahead is taken.
            style={{ left: percent(left), width: `calc(${percent(Math.max(right - left, 0))} + var(--spacing) * 2)` }}
        >
            <GripVertical aria-hidden className="absolute top-1/2 left-0.5 size-3.5 -translate-y-1/2 text-primary" />
        </span>
    )
    if (layer === undefined) return draw()
    return (
        <layer.ShiftDrag id={id} label={label} preview={preview}>
            {({ ref, press }) => draw(ref, press)}
        </layer.ShiftDrag>
    )
}

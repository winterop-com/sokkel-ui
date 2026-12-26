'use client'

import { Pause, Play, StepBack, StepForward } from 'lucide-react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'

import { cn } from '../lib/cn'
import { dateTimeWriter } from '../lib/dates'
import { axisShare, tickLabeler, timelineMs, timelineTicks, type TimelineTime } from '../lib/time-axis'
import { useLocale, useWords } from '../lib/words'
import { Dot } from './Dot'
import { IconButton } from './IconButton'
import { TimeGrid, TimeTicks } from './time-axis'
import { Button } from './ui/button'
import { PLAYBACK_TIMELINE_PART, scrubTime, stepTime } from './PlaybackTimeline.shared'

export { LIVE_SNAP, PLAYBACK_TIMELINE_PART, PLAYBACK_TIMELINE_WORDS, scrubTime, stepTime } from './PlaybackTimeline.shared'

export type { TimelineTime } from '../lib/time-axis'

export interface PlaybackTimelineWords {
    /** The word of the live button, of the readout while live, and of the chip at the live edge. */
    live: string
    /** The name of the live button during playback of the past, which tells that a press returns to live. */
    goLive: string
    play: string
    pause: string
    stepBack: string
    stepForward: string
    /** The name of the playhead, as a slider, when there is no `label` for the subject. */
    position: string
}

/** How often playing moves the time on, in milliseconds. */
const FRAME = 250

/** How many steps Page Up and Page Down move. */
const PAGE = 10

/** The tallest count among bins, at least 1 so an empty strip draws nothing. */
function peak(counts: readonly number[]): number {
    return Math.max(1, ...counts.filter((count) => Number.isFinite(count)))
}

function percent(value: number): string {
    return `${String(value * 100)}%`
}

export interface PlaybackTimelineProps {
    /** Where the axis starts. */
    from: TimelineTime
    /** Where the axis ends. */
    to: TimelineTime
    /** The live edge, drawn as a line with its chip. The default is `to`. Playback never goes past it. */
    live?: TimelineTime
    /** The shown time, in milliseconds since the epoch. It is null while live. */
    value: number | null
    /** Called with the new time after a scrub, a step or playback, or with null when it returns to live. */
    onValueChange: (value: number | null) => void
    /** Whether it plays, when the app controls it. Without it, the timeline keeps this state itself, from `defaultPlaying`. */
    playing?: boolean
    defaultPlaying?: boolean
    onPlayingChange?: (playing: boolean) => void
    /** The speed of playback as a multiple of real time. For example, 60 plays a minute each second. */
    rate?: number
    /** The length of a step, in milliseconds. The default is a minute. With Shift, the arrow keys move by one tick. */
    step?: number
    /** Counts over time, in bins of equal size from `from` to `to`, drawn as a strip of bars above the tick labels. */
    activity?: readonly number[]
    /** The subject of the playback ("Harbor watch"), which names the playhead for a screen reader. */
    label?: string
    /** The IANA time zone of the ticks and the readout. The default is that of the browser. */
    timeZone?: string
    locale?: string
    words?: Partial<PlaybackTimelineWords>
    className?: string
}

/**
 * A time control to look back at past events, such as the tracks on a map an hour ago. It has an
 * axis with day and hour ticks in the time zone, with a mark at the live edge. A strip above the
 * tick labels shows the activity, as counts in plain SVG bars. A person drags the playhead or moves
 * it with the keys.
 *
 * Play moves the time forward at `rate` times real time. Step back and Step forward move it by
 * `step`, and Live returns to now. The time also returns to live when a drag, a step or playback
 * reaches the live edge. A drag that ends within a few pixels of that edge does the same. The app
 * controls the time (`value`, null while live), so that a map can show the same time. The axis is
 * that of `RunTimeline`, drawn by the same parts.
 */
export function PlaybackTimeline({
    from: fromTime,
    to: toTime,
    live: liveTime,
    value,
    onValueChange,
    playing: heldPlaying,
    defaultPlaying = false,
    onPlayingChange,
    rate = 60,
    step = 60_000,
    activity,
    label,
    timeZone,
    locale,
    words: given,
    className,
}: PlaybackTimelineProps) {
    const words = useWords(PLAYBACK_TIMELINE_PART, given)
    const providerLocale = useLocale()
    const shownLocale = locale ?? providerLocale
    const from = timelineMs(fromTime)
    const to = timelineMs(toTime)
    const live = Math.min(liveTime === undefined ? to : timelineMs(liveTime), to)
    const isLive = value === null

    const [axis, setAxis] = useState<HTMLDivElement | null>(null)
    const [width, setWidth] = useState(0)
    useLayoutEffect(() => {
        if (axis === null) return
        setWidth(axis.clientWidth)
        const observer = new ResizeObserver(() => setWidth(axis.clientWidth))
        observer.observe(axis)
        return () => observer.disconnect()
    }, [axis])
    const { step: tick, ticks } = useMemo(() => timelineTicks(from, to, width || 640, timeZone), [from, to, width, timeZone])
    const tickWords = useMemo(() => tickLabeler(shownLocale, timeZone, tick), [shownLocale, timeZone, tick])
    const readout = useMemo(
        () =>
            dateTimeWriter(shownLocale, {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hourCycle: 'h23',
                timeZone,
            }),
        [shownLocale, timeZone],
    )

    const [ownPlaying, setOwnPlaying] = useState(defaultPlaying)
    const playing = (heldPlaying ?? ownPlaying) && !isLive
    const setPlaying = (next: boolean) => {
        if (heldPlaying === undefined) setOwnPlaying(next)
        onPlayingChange?.(next)
    }

    // Playing reads the latest time and handlers on each frame, so the timer is not started again as they change.
    const latest = useRef({ value, onValueChange, setPlaying, live, rate })
    latest.current = { value, onValueChange, setPlaying, live, rate }
    useEffect(() => {
        if (!playing) return
        const timer = window.setInterval(() => {
            const now = latest.current
            if (now.value === null) return
            const next = now.value + FRAME * now.rate
            if (next >= now.live) {
                now.onValueChange(null)
                now.setPlaying(false)
            } else now.onValueChange(next)
        }, FRAME)
        return () => window.clearInterval(timer)
    }, [playing])

    const move = (next: number | null) => {
        if (next !== value) onValueChange(next)
        if (next === null && playing) setPlaying(false)
    }
    const scrubAt = (event: PointerEvent<HTMLDivElement>) => {
        const box = event.currentTarget.getBoundingClientRect()
        move(scrubTime(event.clientX - box.left, box.width, from, to, live))
    }
    const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
        const by = event.shiftKey ? tick : step
        const moves: Record<string, () => number | null> = {
            ArrowLeft: () => stepTime(value, -by, from, live),
            ArrowDown: () => stepTime(value, -by, from, live),
            ArrowRight: () => stepTime(value, by, from, live),
            ArrowUp: () => stepTime(value, by, from, live),
            PageDown: () => stepTime(value, -by * PAGE, from, live),
            PageUp: () => stepTime(value, by * PAGE, from, live),
            Home: () => from,
            End: () => null,
        }
        const found = moves[event.key]
        if (found === undefined) return
        event.preventDefault()
        move(found())
    }

    const shown = value ?? live
    const headAt = axisShare(shown, from, to)
    const said = isLive ? words.live : readout.format(shown)
    const counts = activity ?? []
    const tallest = peak(counts)

    return (
        <div
            data-slot="playback-timeline"
            data-live={isLive || undefined}
            className={cn('flex min-w-0 flex-col rounded-surface border border-border bg-card text-sm text-card-foreground', className)}
        >
            <div className="flex min-w-0 items-center gap-1 border-b border-border px-2 py-1">
                <IconButton label={words.stepBack} size="sm" variant="ghost" onClick={() => move(stepTime(value, -step, from, live))}>
                    <StepBack />
                </IconButton>
                <IconButton
                    label={playing ? words.pause : words.play}
                    size="sm"
                    variant="ghost"
                    disabled={isLive}
                    onClick={() => setPlaying(!playing)}
                >
                    {playing ? <Pause /> : <Play />}
                </IconButton>
                <IconButton
                    label={words.stepForward}
                    size="sm"
                    variant="ghost"
                    disabled={isLive}
                    onClick={() => move(stepTime(value, step, from, live))}
                >
                    <StepForward />
                </IconButton>
                <span
                    data-slot="playback-readout"
                    aria-live="off"
                    className={cn('min-w-0 truncate px-1 font-mono text-xs tabular-nums', isLive ? 'text-good-ink' : 'text-foreground')}
                >
                    {said}
                </span>
                <Button
                    size="sm"
                    variant={isLive ? 'ghost' : 'outline'}
                    aria-pressed={isLive}
                    title={isLive ? undefined : words.goLive}
                    onClick={() => move(null)}
                    className="ms-auto shrink-0"
                >
                    <Dot color={isLive ? 'var(--good)' : 'var(--faint)'} size="sm" className={cn(isLive && 'animate-live')} />
                    {words.live}
                </Button>
            </div>
            <div className="px-3 pt-2">
                <div
                    ref={setAxis}
                    data-slot="playback-axis"
                    className="relative cursor-pointer touch-none select-none"
                    onPointerDown={(event) => {
                        if (event.button !== 0) return
                        event.currentTarget.setPointerCapture(event.pointerId)
                        scrubAt(event)
                        // Focus the playhead, so the keys go on from where the press left it.
                        event.currentTarget.querySelector<HTMLElement>('[role="slider"]')?.focus({ preventScroll: true })
                        event.preventDefault()
                    }}
                    onPointerMove={(event) => {
                        if (event.currentTarget.hasPointerCapture(event.pointerId)) scrubAt(event)
                    }}
                >
                    <div data-slot="playback-strip" className="relative h-8 overflow-hidden rounded-mini bg-muted/50">
                        <TimeGrid from={from} to={to} ticks={ticks} mark={live} />
                        {counts.length > 0 && (
                            <svg
                                aria-hidden
                                viewBox={`0 0 ${String(counts.length)} ${String(tallest)}`}
                                preserveAspectRatio="none"
                                className="absolute inset-0 size-full"
                            >
                                {counts.map((count, index) => {
                                    const height = Number.isFinite(count) ? Math.max(count, 0) : 0
                                    const binStart = from + ((to - from) * index) / counts.length
                                    return (
                                        <rect
                                            key={index}
                                            x={index + 0.1}
                                            width={0.8}
                                            y={tallest - height}
                                            height={height}
                                            fill="currentColor"
                                            fillOpacity={binStart <= shown ? 0.55 : 0.3}
                                            className={binStart <= shown ? 'text-primary' : 'text-muted-foreground'}
                                        />
                                    )
                                })}
                            </svg>
                        )}
                    </div>
                    <TimeTicks from={from} to={to} ticks={ticks} width={width} label={tickWords} mark={{ at: live, label: words.live }} />
                    <span
                        role="slider"
                        tabIndex={0}
                        aria-label={label ?? words.position}
                        aria-valuemin={from}
                        aria-valuemax={live}
                        aria-valuenow={shown}
                        aria-valuetext={said}
                        aria-keyshortcuts="ArrowLeft ArrowRight Shift+ArrowLeft Shift+ArrowRight PageUp PageDown Home End"
                        onKeyDown={onKeyDown}
                        data-slot="playback-head"
                        className="absolute top-0 z-2 h-8 w-3 -translate-x-1/2 cursor-ew-resize rounded-mini outline-none focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid"
                        style={{ left: percent(headAt) }}
                    >
                        <span
                            aria-hidden
                            className={cn('absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2', isLive ? 'bg-good' : 'bg-foreground')}
                        />
                        <span
                            aria-hidden
                            className={cn(
                                'absolute -top-1 left-1/2 size-2.5 -translate-x-1/2 rounded-full',
                                isLive ? 'bg-good' : 'bg-foreground',
                            )}
                        />
                    </span>
                </div>
            </div>
        </div>
    )
}

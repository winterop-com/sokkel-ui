'use client'

import { useRef, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'

import { cn } from '../lib/cn'
import { FINGER_TALL } from '../lib/finger'
import type { DetectionSpan } from '../lib/detections'
import { TRACK_COLORS } from '../lib/tracks'
import { useWords } from '../lib/words'
import { formatTime } from './media/time'
import { DETECTION_TIMELINE_PART } from './DetectionTimeline.shared'

export { DETECTION_TIMELINE_MESSAGES, DETECTION_TIMELINE_PART, DETECTION_TIMELINE_WORDS } from './DetectionTimeline.shared'

export type { DetectionSpan }

/** A time range on the timeline: the span of a detection, and whether it needs attention. */
export interface TimelineSpan extends DetectionSpan {
    /** The span needs attention. It is in the critical color, on the lane for alerts. */
    alert?: boolean
}

export interface DetectionTimelineWords {
    /** The name of the timeline for a screen reader. */
    timeline: string
    /** The lane of the spans that need attention. */
    alerts: string
    /** The name of a span as a button that moves to it, from what it is and its start time. */
    seek: (name: string, time: string) => string
    /** The name of the playhead, as a slider. */
    position: string
}

export interface DetectionTimelineProps {
    /** The time ranges in which things were seen, such as those that `detectionSpans` makes from detections. */
    spans: readonly TimelineSpan[]
    /** The length of the video, in seconds. */
    duration: number
    /** The current time of the video, in seconds, for the playhead. */
    time?: number
    /**
     * Lets the user change the time of the video. A press on a span goes to its start, and a press
     * at another point of a lane goes to that moment. The playhead is a slider, which the keys move.
     */
    onSeek?: (seconds: number) => void
    /**
     * The step of an arrow key for the playhead, in seconds. With Shift, the arrows move by a tick
     * of the axis. Page Up and Page Down move ten steps.
     */
    step?: number
    /** The labels that have a lane, in this order. The default is every label, in the order of its first detection. */
    labels?: readonly string[]
    words?: Partial<DetectionTimelineWords>
    className?: string
}

/** The ticks along the axis: about five, on a step a reader counts in. */
const STEPS = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600]

/** How many steps Page Up and Page Down move. */
const PAGE = 10

/**
 * The things that were seen in a video, as a playback bar with marks. The first lane is for the
 * spans that need attention, in the critical color. Then there is a lane for each kind of thing
 * (each label). Each span is in the track color of its affiliation. A playhead is at the current
 * moment, and the time is along the bottom.
 *
 * With `onSeek`, a press on a span goes to its start, and a press at another point of a lane goes to
 * that moment. Thus the timeline controls the player above it. The playhead is a slider, as in
 * `PlaybackTimeline`. The arrows move a step, Shift with an arrow moves a tick, and Page Up and Page
 * Down move ten steps. Home and End go to the ends. `labels` sets which kinds show, and their order.
 */
export function DetectionTimeline({ spans, duration, time, onSeek, step = 1, labels, words: given, className }: DetectionTimelineProps) {
    const words = useWords(DETECTION_TIMELINE_PART, given)
    const length = duration > 0 ? duration : 1
    const share = (seconds: number) => Math.min(1, Math.max(0, seconds / length))
    const kinds = labels ?? [...new Set(spans.map((span) => span.label ?? ''))]
    const alerts = spans.filter((span) => span.alert === true)
    const lanes = [
        ...(alerts.length > 0 ? [{ key: 'alerts', name: words.alerts, spans: alerts, alert: true }] : []),
        ...kinds.map((kind) => ({
            key: kind,
            name: kind,
            spans: spans.filter((span) => span.alert !== true && (span.label ?? '') === kind),
            alert: false,
        })),
    ]
    const tick = STEPS.find((one) => length / one <= 6) ?? 3600
    const ticks = Array.from({ length: Math.floor(length / tick) + 1 }, (_, index) => index * tick)
    const head = useRef<HTMLSpanElement>(null)
    const seekAt = (event: PointerEvent<HTMLDivElement>) => {
        if (onSeek === undefined || event.target !== event.currentTarget) return
        const box = event.currentTarget.getBoundingClientRect()
        onSeek(share(((event.clientX - box.left) / box.width) * length) * length)
        // Focus the playhead, so the keys go on from where the press left it.
        head.current?.focus({ preventScroll: true })
    }
    const shown = Math.min(length, Math.max(0, time ?? 0))
    const onHeadKey = (event: KeyboardEvent<HTMLElement>) => {
        if (onSeek === undefined) return
        const by = event.shiftKey ? tick : step
        const to: Record<string, number> = {
            ArrowLeft: shown - by,
            ArrowDown: shown - by,
            ArrowRight: shown + by,
            ArrowUp: shown + by,
            PageDown: shown - by * PAGE,
            PageUp: shown + by * PAGE,
            Home: 0,
            End: length,
        }
        const next = to[event.key] as number | undefined
        if (next === undefined) return
        event.preventDefault()
        onSeek(Math.min(length, Math.max(0, next)))
    }

    return (
        <div
            role="group"
            aria-label={words.timeline}
            data-slot="detection-timeline"
            className={cn('grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-xs max-md:gap-y-0', className)}
        >
            {onSeek !== undefined && lanes.length > 0 && (
                // Across every lane's track, under the lanes' presses: the playhead as one slider.
                <div
                    data-slot="detection-scrub"
                    className="pointer-events-none relative z-1"
                    style={{ gridColumn: 2, gridRow: `1 / ${String(lanes.length + 1)}` }}
                >
                    <span
                        ref={head}
                        role="slider"
                        tabIndex={0}
                        aria-label={words.position}
                        aria-valuemin={0}
                        aria-valuemax={length}
                        aria-valuenow={shown}
                        aria-valuetext={formatTime(shown)}
                        aria-keyshortcuts="ArrowLeft ArrowRight Shift+ArrowLeft Shift+ArrowRight PageUp PageDown Home End"
                        onKeyDown={onHeadKey}
                        data-slot="detection-head"
                        className="absolute -inset-y-0.5 w-3 -translate-x-1/2 rounded-mini outline-none focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid"
                        style={{ left: `${String(share(shown) * 100)}%` }}
                    />
                </div>
            )}
            {lanes.map((lane, index) => (
                <div
                    key={lane.key}
                    data-slot="detection-lane"
                    className="col-span-2 grid grid-cols-subgrid items-center max-md:py-3"
                    style={{ gridRow: index + 1 }}
                >
                    <span className={cn('truncate text-muted-foreground', lane.alert && 'font-medium text-critical-ink')}>{lane.name}</span>
                    <div
                        onPointerUp={seekAt}
                        className={cn(
                            'relative h-5 rounded-mini bg-muted/60',
                            // Below md the lanes stand a finger apart and each track's hit area is a finger tall, under its spans.
                            onSeek !== undefined && [FINGER_TALL, 'isolate cursor-pointer max-md:after:-z-1'],
                        )}
                    >
                        {lane.spans.map((span) => {
                            const style = {
                                left: `${String(share(span.start) * 100)}%`,
                                width: `max(0.25rem, ${String((share(span.end) - share(span.start)) * 100)}%)`,
                                backgroundColor:
                                    span.alert === true
                                        ? 'var(--critical)'
                                        : span.affiliation === undefined
                                          ? 'var(--primary)'
                                          : TRACK_COLORS[span.affiliation],
                            } satisfies CSSProperties
                            const name = span.label === undefined ? span.id : `${span.label} ${span.id}`
                            return onSeek === undefined ? (
                                <span
                                    key={`${span.id}-${String(span.start)}`}
                                    data-slot="detection-span"
                                    className="absolute inset-y-1 rounded-mini opacity-85"
                                    style={style}
                                />
                            ) : (
                                <button
                                    key={`${span.id}-${String(span.start)}`}
                                    type="button"
                                    data-slot="detection-span"
                                    aria-label={words.seek(name, formatTime(span.start))}
                                    onClick={() => onSeek(span.start)}
                                    className="absolute inset-y-1 cursor-pointer rounded-mini opacity-85 outline-none hover:opacity-100 focus-visible:ring-focus focus-visible:ring-ring/50"
                                    style={style}
                                />
                            )
                        })}
                        {time !== undefined && (
                            <span
                                aria-hidden
                                data-slot="detection-playhead"
                                className="pointer-events-none absolute -inset-y-0.5 w-0.5 -translate-x-1/2 rounded-full bg-foreground"
                                style={{ left: `${String(share(time) * 100)}%` }}
                            />
                        )}
                    </div>
                </div>
            ))}
            <span style={{ gridRow: lanes.length + 1 }} />
            <div aria-hidden className="relative h-4 text-2xs text-muted-foreground tabular-nums" style={{ gridRow: lanes.length + 1 }}>
                {ticks.map((tick, index) => (
                    <span
                        key={tick}
                        className={cn('absolute top-0', index === 0 ? '' : share(tick) > 0.97 ? '-translate-x-full' : '-translate-x-1/2')}
                        style={{ left: `${String(share(tick) * 100)}%` }}
                    >
                        {formatTime(tick)}
                    </span>
                ))}
            </div>
        </div>
    )
}

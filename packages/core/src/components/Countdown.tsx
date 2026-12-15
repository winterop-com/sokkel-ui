'use client'

import { useEffect, useRef, type ReactNode } from 'react'

import { useClock } from '../hooks/use-clock'
import { cn } from '../lib/cn'
import { useWords } from '../lib/words'
import { COUNTDOWN_PART, countdownAt, countdownMs, countdownText, type CountdownTime } from './Countdown.shared'

export {
    COUNTDOWN_MESSAGES,
    COUNTDOWN_PART,
    COUNTDOWN_WORDS,
    countdownAt,
    countdownMs,
    countdownText,
    type CountdownTime,
} from './Countdown.shared'

/** The words a countdown says. */
export interface CountdownWords {
    /** The time left, as a screen reader hears the bar's value: "0:42 left". */
    left: (remaining: string) => string
    /** In place of the time once the end has passed. */
    ended: string
}

export interface CountdownProps {
    /** When the time began: the bar is full here. */
    start: CountdownTime
    /** The deadline: the bar is empty here. */
    end: CountdownTime
    /**
     * The moment to draw it at. Without it the countdown keeps time itself, a few times a second,
     * until the end; with it, it is drawn at that moment and moves only when `now` does, as a story
     * or a test holds it still.
     */
    now?: CountdownTime
    /** The seconds before the end at which it turns to the critical tone. */
    critical?: number
    /** What it counts down to, before the time: "Offer ends", "Code works for". */
    label?: ReactNode
    /** `bar`, a line under the label and the time; `ring`, a small ring before the time. */
    shape?: 'bar' | 'ring'
    /** Called once when the time runs out, or at once when it has run out already. */
    onExpire?: () => void
    words?: Partial<CountdownWords>
    className?: string
}

/** How often a countdown keeping its own time reads the clock, for a bar that empties smoothly. */
const TICK = 250

/**
 * The time left before a deadline: a bar (or a small ring) that empties by itself from `start` to
 * `end`, and the time left as a clock writes it, in the critical tone for its last `critical`
 * seconds and quiet once the time is up, when it says so and calls `onExpire`. The app gives the two
 * moments and never ticks a clock of its own; `now` draws it at a fixed moment instead.
 */
export function Countdown({
    start,
    end,
    now: fixed,
    critical = 10,
    label,
    shape = 'bar',
    onExpire,
    words: said,
    className,
}: CountdownProps) {
    const words = useWords(COUNTDOWN_PART, said)
    const from = countdownMs(start) ?? 0
    const to = countdownMs(end) ?? from
    const held = fixed === undefined ? null : (countdownMs(fixed) ?? from)
    // Its own clock runs until the end, then stops.
    const clock = useClock(held === null && Date.now() < to ? TICK : null)
    const now = held ?? clock?.getTime() ?? Date.now()
    const { seconds, share } = countdownAt(from, to, now)
    const over = seconds === 0
    const urgent = !over && seconds <= critical
    const told = useRef<number | null>(null)
    const latest = useRef(onExpire)
    latest.current = onExpire
    useEffect(() => {
        if (!over || told.current === to) return
        told.current = to
        latest.current?.()
    }, [over, to])
    const time = over ? words.ended : countdownText(seconds)
    const tone = over ? 'ended' : urgent ? 'critical' : 'running'
    const ink = over ? 'text-muted-foreground' : urgent ? 'text-critical-ink' : 'text-foreground'
    const fill = urgent ? 'bg-critical' : 'bg-primary'
    const meter = {
        role: 'progressbar' as const,
        'aria-valuemin': 0,
        'aria-valuemax': 100,
        'aria-valuenow': Math.round(share * 100),
        'aria-valuetext': over ? words.ended : words.left(countdownText(seconds)),
    }
    const value = <span className={cn('text-sm font-medium whitespace-nowrap tabular-nums', ink)}>{time}</span>
    if (shape === 'ring') {
        const radius = 6
        const around = 2 * Math.PI * radius
        return (
            <span data-tone={tone} className={cn('inline-flex min-w-0 items-center gap-2', className)}>
                <svg
                    {...meter}
                    aria-label={typeof label === 'string' ? label : undefined}
                    viewBox="0 0 16 16"
                    className="size-4 shrink-0 -rotate-90"
                >
                    <circle cx="8" cy="8" r={radius} fill="none" strokeWidth="2" className="stroke-muted" />
                    <circle
                        cx="8"
                        cy="8"
                        r={radius}
                        fill="none"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeDasharray={around}
                        strokeDashoffset={around * (1 - share)}
                        className={urgent ? 'stroke-critical' : 'stroke-primary'}
                    />
                </svg>
                {label !== undefined && <span className="min-w-0 truncate text-sm text-muted-foreground">{label}</span>}
                {value}
            </span>
        )
    }
    return (
        <div data-tone={tone} className={cn('flex min-w-0 flex-col gap-1.5', className)}>
            <div className="flex min-w-0 items-baseline justify-between gap-3">
                {label !== undefined && <span className="min-w-0 truncate text-sm text-muted-foreground">{label}</span>}
                <span className="ml-auto">{value}</span>
            </div>
            <div
                {...meter}
                aria-label={typeof label === 'string' ? label : undefined}
                className="relative h-1 w-full overflow-hidden rounded-full bg-muted"
            >
                <div className={cn('h-full rounded-full', fill)} style={{ width: `${String(share * 100)}%` }} />
            </div>
        </div>
    )
}

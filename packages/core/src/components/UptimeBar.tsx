'use client'

import { useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import { useStatus } from './StatusProvider'
import { useLocale, useWords } from '../lib/words'
import { UPTIME_BAR_PART, daysThatFit, formatUptime, formatUptimeDay, overallUptime, uptimeColor } from './UptimeBar.shared'

export {
    UPTIME_BAR_MESSAGES,
    UPTIME_BAR_PART,
    UPTIME_BAR_WORDS,
    daysThatFit,
    formatUptime,
    formatUptimeDay,
    overallUptime,
    uptimeColor,
} from './UptimeBar.shared'

/** One day in the record of a service. */
export interface UptimeDay {
    /** The day, `YYYY-MM-DD`. */
    date: string
    /** The part of the day that it was up, from 0 to 1, or null when there is no measurement. */
    uptime: number | null
    /** The state of the day, which the status map must know. The default comes from its uptime. */
    status?: string
    /** What happened that day, such as its incidents. The line under the bars shows it while the user points at the day. */
    note?: ReactNode
}

export interface UptimeBarWords {
    /** The uptime of the shown days. It gets the uptime as text. */
    uptime: (percent: string) => string
    /** The text under the first shown day. It gets the number of days before today. */
    since: (days: number) => string
    /** The text under the last day. */
    today: string
    /** The text for a day without a measurement. */
    noData: string
}

export interface UptimeBarProps {
    /** The days, the oldest first. The last one is today. */
    days: readonly UptimeDay[]
    /** The subject of the record, for a screen reader: `api, the last 90 days`. */
    label: string
    /** The minimum width of a day, in pixels. If the box is too narrow for every day at this width, the oldest days do not show. */
    minBarWidth?: number
    /** The format of an uptime. The default is `99.95%`. */
    format?: (uptime: number) => string
    /** The format of a day in the line under the bars. The default is `Nov 3, 2026`, in the locale of the provider. */
    formatDay?: (date: string) => string
    /** Called with the day that the user presses, or selects with Enter, for example to list its incidents. */
    onSelect?: (day: UptimeDay) => void
    words?: Partial<UptimeBarWords>
    className?: string
}

/**
 * The record of the last days as a row of bars, such as the uptime of a service on a status page.
 * There is one bar for each day, with the oldest at the left and today at the right. A day has the
 * color of its state from the status map. Without a state, the color comes from its uptime: good, a
 * warning for a small loss, and critical for more. A day without a measurement is muted.
 *
 * Under the bars, the first shown day tells how long ago it was, and the last one tells that it is
 * today. Between them is the uptime of the shown days. When the user points at a day, or moves to
 * it with the arrow keys, its date, its uptime and its note show there instead. If the box is too
 * narrow for every day at `minBarWidth`, it shows the latest ones that fit.
 */
export function UptimeBar({
    days,
    label,
    minBarWidth = 3,
    format = formatUptime,
    formatDay,
    onSelect,
    words: given,
    className,
}: UptimeBarProps) {
    const words = useWords(UPTIME_BAR_PART, given)
    const locale = useLocale()
    const strip = useRef<HTMLDivElement>(null)
    const [fit, setFit] = useState(days.length)
    const [active, setActive] = useState<number | null>(null)

    useLayoutEffect(() => {
        const node = strip.current
        if (node === null) return
        const measure = () => setFit(daysThatFit(node.clientWidth, minBarWidth))
        measure()
        if (typeof ResizeObserver === 'undefined') return
        const observer = new ResizeObserver(measure)
        observer.observe(node)
        return () => observer.disconnect()
    }, [minBarWidth])

    const shown = useMemo(() => days.slice(Math.max(0, days.length - fit)), [days, fit])
    const overall = useMemo(() => overallUptime(shown), [shown])
    const pointed = active === null ? undefined : shown[active]

    const move = (event: KeyboardEvent<HTMLDivElement>) => {
        const last = shown.length - 1
        const from = active ?? last
        const to =
            event.key === 'ArrowLeft'
                ? Math.max(0, from - 1)
                : event.key === 'ArrowRight'
                  ? Math.min(last, from + 1)
                  : event.key === 'Home'
                    ? 0
                    : event.key === 'End'
                      ? last
                      : undefined
        if (to !== undefined) {
            event.preventDefault()
            setActive(to)
        } else if (event.key === 'Enter' && pointed !== undefined) onSelect?.(pointed)
    }

    return (
        <div className={cn('flex min-w-0 flex-col gap-1.5', className)}>
            <div
                ref={strip}
                role="img"
                aria-label={overall === null ? label : `${label}: ${words.uptime(format(overall))}`}
                tabIndex={0}
                className="flex h-7 gap-px rounded-mini outline-none focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid"
                onKeyDown={move}
                onBlur={() => setActive(null)}
                onPointerLeave={() => setActive(null)}
            >
                {shown.map((day, index) => (
                    <UptimeDayBar
                        key={day.date}
                        day={day}
                        active={index === active}
                        onPoint={() => setActive(index)}
                        onPress={onSelect === undefined ? undefined : () => onSelect(day)}
                    />
                ))}
            </div>
            <div className="flex items-baseline gap-3 text-xs text-muted-foreground tabular-nums">
                <span className="shrink-0">{words.since(shown.length - 1)}</span>
                <span aria-live="polite" className="min-w-0 flex-1 truncate text-center">
                    {pointed !== undefined ? (
                        <>
                            <span className="text-foreground">
                                {formatDay === undefined ? formatUptimeDay(pointed.date, locale) : formatDay(pointed.date)}
                            </span>
                            {' · '}
                            {pointed.uptime === null ? words.noData : format(pointed.uptime)}
                            {pointed.note !== undefined && <> · {pointed.note}</>}
                        </>
                    ) : overall === null ? (
                        words.noData
                    ) : (
                        words.uptime(format(overall))
                    )}
                </span>
                <span className="shrink-0">{words.today}</span>
            </div>
        </div>
    )
}

function UptimeDayBar({ day, active, onPoint, onPress }: { day: UptimeDay; active: boolean; onPoint: () => void; onPress?: () => void }) {
    const look = useStatus(day.status ?? '')
    const color = day.status === undefined ? uptimeColor(day.uptime) : look.css
    return (
        <span
            aria-hidden
            data-active={active || undefined}
            className={cn(
                'min-w-0 flex-1 rounded-mini transition-opacity data-active:opacity-60',
                onPress !== undefined && 'cursor-pointer',
            )}
            style={{ background: color }}
            onPointerEnter={onPoint}
            onPointerDown={onPoint}
            onClick={onPress}
        />
    )
}

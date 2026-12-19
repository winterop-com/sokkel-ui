'use client'

import { CalendarRange, ChevronDown, Pause, Play, RefreshCw } from 'lucide-react'
import { lazy, Suspense, useId, useRef, useState } from 'react'
import type { DateRange } from 'react-day-picker'

import { cn } from '../../lib/cn'
import { Button } from '../ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from '../ui/dropdown-menu'
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover'
import { Spinner } from '../ui/spinner'
import { useLocale, useWords } from '../../lib/words'
import {
    DEFAULT_PRESETS,
    PRESET_SPANS,
    REFRESH_INTERVALS,
    REFRESH_PART,
    TIME_RANGE_PART,
    atTime,
    closedDays,
    presetDays,
    presetFits,
    rangeFits,
    rangeLabel,
    refreshInterval,
    sameRange,
    timeOfDay,
    type RangeLimits,
} from './TimeRange.shared'

export {
    DEFAULT_PRESETS,
    REFRESH_INTERVALS,
    REFRESH_MESSAGES,
    REFRESH_PART,
    REFRESH_WORDS,
    TIME_RANGE_MESSAGES,
    TIME_RANGE_PART,
    TIME_RANGE_WORDS,
    atTime,
    closedDays,
    daysSpanned,
    presetDays,
    presetFits,
    presetSpan,
    rangeFits,
    rangeLabel,
    refreshInterval,
    sameRange,
    timeOfDay,
    type RangeLimits,
} from './TimeRange.shared'

/** The calendar and its date library, fetched when the picker is first pointed at, focused or opened. */
const loadCalendar = () => import('../ui/calendar')
const Calendar = lazy(() => loadCalendar().then((module) => ({ default: module.Calendar })))
/** The fields a custom range's times are typed in, fetched with the calendar by a picker that takes times. */
const loadTimes = () => import('./range-times')
const RangeTimes = lazy(() => loadTimes().then((module) => ({ default: module.RangeTimes })))

/**
 * A named range a dashboard covers: relative, as the last hour or the last 7 days, ending on today
 * (or on the picker's `max` where that falls before today), or absolute, as a quarter, with `from`
 * and `to`.
 */
export interface RangePreset {
    id: string
    label: string
    /**
     * How many days a relative preset reaches back, a part of one for hours (`1 / 24` for the last
     * hour), so a picker with `min` or `maxDays` turns it off where it reaches further; the default
     * presets know their own.
     */
    days?: number
    /** The first day an absolute preset covers, with `to`; a picker turns it off where a day it covers falls outside `min`, `max` or `maxDays`. */
    from?: Date
    /** The last day an absolute preset covers, with `from`. */
    to?: Date
}

/** What a dashboard covers: a preset, or a custom span of days, or of moments when the picker takes times. */
export type TimeRangeValue = { preset: string } | { from: Date; to: Date }

const draftOf = (value: TimeRangeValue): DateRange | undefined => ('from' in value ? { from: value.from, to: value.to } : undefined)

/** The times a custom range starts and ends at: a custom value's own, or the whole of its days. */
const timesOf = (value: TimeRangeValue): [string, string] =>
    'from' in value ? [timeOfDay(value.from), timeOfDay(value.to)] : ['00:00', '23:59']

/** The words a time range picker says; `range` writes a custom span for a reader. */
export interface TimeRangeWords {
    custom: string
    apply: string
    /** The fields a custom range's times are typed in, with `times`. */
    start: string
    end: string
    /** A span's two ends, each already written in the locale (`rangeLabel`). */
    between: (from: string, to: string) => string
    /** The default presets' names (`DEFAULT_PRESETS`): the last hours and the last days, by how many. */
    lastHours: (count: number) => string
    lastDays: (count: number) => string
    /** The longest span a custom range may cover, with `maxDays`: `At most 14 days`. */
    longest: (count: number) => string
    range: (from: Date, to: Date) => string
}

export interface TimeRangePickerProps {
    value: TimeRangeValue
    onValueChange: (value: TimeRangeValue) => void
    presets?: readonly RangePreset[]
    /** The month the calendar shows first. */
    defaultMonth?: Date
    /** The day the calendar marks as today, and the relative presets end on; the clock's day when omitted. */
    today?: Date
    /**
     * Whether a custom range takes a time of day at each end, typed or picked in two fields under
     * the calendar; whole days from midnight to midnight when off.
     */
    times?: boolean
    /** The clock the times are written on: 24-hour (`14:30`) or 12-hour (`2:30 PM`). */
    clock?: 12 | 24
    /**
     * The earliest day a range may start on: the calendar offers none before it, and a preset that
     * reaches back further is turned off.
     */
    min?: Date
    /**
     * The latest day a range may end on: the calendar offers none after it, and Apply waits for one
     * that keeps to it. Where it falls before `today`, the relative presets end on it (`presetSpan`),
     * and an absolute preset reaching past it is turned off.
     */
    max?: Date
    /**
     * The most days a custom range may cover, its first and last day each counted whole, as a server
     * that reads at most two weeks takes 14. Once a first day is picked the calendar offers none
     * further from it, and a preset that reaches back further is turned off.
     */
    maxDays?: number
    /** Whether the popover is open, held from outside with `onOpenChange`. */
    open?: boolean
    /** Whether the popover starts open when `open` is not given. */
    defaultOpen?: boolean
    onOpenChange?: (open: boolean) => void
    words?: Partial<TimeRangeWords>
    className?: string
}

/**
 * The range a dashboard covers: a trigger naming the current range, opening a list of presets
 * beside a calendar for a custom span. Choosing a preset applies it at once; a custom span applies
 * with the Apply button. With `times`, a custom span starts and ends at a time of day, typed or
 * picked under the calendar (the whole of its days, `00:00` to `23:59`, until one is changed), and
 * Apply waits for an end after the start. `min`, `max` and `maxDays` hold a range to the days an app
 * can show: the calendar offers no day outside them and says the longest span beside its heading.
 * A relative preset ends on today, or on `max` where that falls before today, and keeps its length:
 * one that would start before `min` or run longer than `maxDays` is turned off, never shortened, as
 * is an absolute preset with a day outside them. An app resolves a preset to the same days with
 * `presetSpan`. The calendar loads when the trigger is first pointed at or focused, with a spinner
 * in its place until it arrives.
 *
 * Left to itself the popover opens and closes on its own, starting at `defaultOpen`; `open` with
 * `onOpenChange` holds it from outside.
 */
export function TimeRangePicker({
    value,
    onValueChange,
    presets = DEFAULT_PRESETS,
    defaultMonth,
    today,
    times = false,
    clock = 24,
    min,
    max,
    maxDays,
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    words: given,
    className,
}: TimeRangePickerProps) {
    const own = useWords(TIME_RANGE_PART)
    const locale = useLocale()
    const words: TimeRangeWords = {
        ...own,
        range: (from, to) => rangeLabel(from, to, locale, clock, given?.between ?? own.between),
        ...given,
    }
    /** A preset's name: a default one's in the words, an app's own as it gives it. */
    const nameOf = (preset: RangePreset) => {
        const span = DEFAULT_PRESETS.includes(preset) ? PRESET_SPANS[preset.id] : undefined
        return span === undefined ? preset.label : words[span[0]](span[1])
    }
    const limits: RangeLimits = { min, max, maxDays }
    const day = today ?? new Date()
    /** Whether a preset covers more days than `maxDays`, which the longest span beside the heading explains. */
    const tooLong = (preset: RangePreset) => {
        const days = presetDays(preset)
        return maxDays !== undefined && days !== undefined && Math.ceil(days) > maxDays
    }
    const id = useId()
    const prefetch = () => {
        void loadCalendar()
        if (times) void loadTimes()
    }
    const [ownOpen, setOwnOpen] = useState(defaultOpen)
    const open = openProp ?? ownOpen
    const setOpen = (next: boolean) => {
        if (openProp === undefined) setOwnOpen(next)
        onOpenChange?.(next)
    }
    const chosenRef = useRef<HTMLButtonElement>(null)
    const [draft, setDraft] = useState<DateRange | undefined>(() => draftOf(value))
    const [[start, end], setTimes] = useState<[string, string]>(() => timesOf(value))
    // A range changed from outside replaces the span being picked; an equal one built afresh does not.
    const [basis, setBasis] = useState(value)
    if (!sameRange(basis, value)) {
        setBasis(value)
        setDraft(draftOf(value))
        setTimes(timesOf(value))
    }
    const picked =
        draft?.from === undefined || draft.to === undefined
            ? null
            : times
              ? { from: atTime(draft.from, start), to: atTime(draft.to, end) }
              : { from: draft.from, to: draft.to }
    const ready = picked !== null && (!times || picked.from < picked.to) && rangeFits(picked.from, picked.to, limits)
    // While one day is picked, the first of a range, the next pick stretches the range from it, so
    // the days further from it than maxDays reach are closed.
    const first =
        draft?.from !== undefined && (draft.to === undefined || draft.to.toDateString() === draft.from.toDateString())
            ? draft.from
            : undefined
    const longestId = `${id}-longest`
    const label =
        'preset' in value
            ? (presets.flatMap((preset) => (preset.id === value.preset ? [nameOf(preset)] : []))[0] ?? value.preset)
            : words.range(value.from, value.to)
    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger
                render={
                    <Button variant="outline" size="sm" className={cn('gap-1.5', className)} onPointerEnter={prefetch} onFocus={prefetch} />
                }
            >
                <CalendarRange aria-hidden />
                {label}
                <ChevronDown className="text-muted-foreground" aria-hidden />
            </PopoverTrigger>
            <PopoverContent align="end" initialFocus={chosenRef} className="flex w-auto flex-row gap-0 p-0">
                <ul className="flex w-40 flex-col gap-0.5 border-r border-border p-1.5">
                    {presets.map((preset) => {
                        const chosen = 'preset' in value && value.preset === preset.id
                        const off = !presetFits(preset, day, limits)
                        return (
                            <li key={preset.id}>
                                <button
                                    ref={chosen ? chosenRef : undefined}
                                    type="button"
                                    aria-pressed={chosen}
                                    aria-disabled={off || undefined}
                                    aria-describedby={off && tooLong(preset) ? longestId : undefined}
                                    onClick={() => {
                                        if (off) return
                                        onValueChange({ preset: preset.id })
                                        setOpen(false)
                                    }}
                                    className={cn(
                                        'flex h-8 w-full items-center rounded-md px-2 text-left text-sm outline-none focus-visible:outline-focus focus-visible:outline-ring focus-visible:outline-solid',
                                        off ? 'cursor-not-allowed opacity-disabled' : 'hover:bg-hover',
                                        chosen && 'bg-secondary font-medium',
                                    )}
                                >
                                    {nameOf(preset)}
                                </button>
                            </li>
                        )
                    })}
                </ul>
                <div className="flex flex-col max-sm:hidden">
                    <p className="flex items-baseline justify-between gap-3 px-3 pt-2.5 text-xs text-muted-foreground">
                        <span className="font-medium">{words.custom}</span>
                        {maxDays !== undefined && <span id={longestId}>{words.longest(maxDays)}</span>}
                    </p>
                    <Suspense
                        fallback={
                            <div className="flex h-72 w-106 items-center justify-center">
                                <Spinner className="text-muted-foreground" />
                            </div>
                        }
                    >
                        <Calendar
                            mode="range"
                            numberOfMonths={2}
                            defaultMonth={defaultMonth}
                            today={today}
                            startMonth={min}
                            endMonth={max}
                            disabled={closedDays(first, limits)}
                            // The calendar's own guard counts nights: a span of 14 days is 13 of them.
                            max={maxDays === undefined ? undefined : Math.max(0, maxDays - 1)}
                            selected={draft}
                            onSelect={setDraft}
                        />
                        {times && <RangeTimes id={id} start={start} end={end} clock={clock} words={words} onValueChange={setTimes} />}
                    </Suspense>
                    <div className="flex justify-end border-t border-border p-2">
                        <Button
                            size="sm"
                            aria-disabled={!ready || undefined}
                            className={cn(!ready && 'cursor-not-allowed opacity-disabled')}
                            onClick={() => {
                                if (picked === null || !ready) return
                                onValueChange(picked)
                                setOpen(false)
                            }}
                        >
                            {words.apply}
                        </Button>
                    </div>
                </div>
            </PopoverContent>
        </Popover>
    )
}

/** The words a refresh control says; `seconds` writes an interval. */
export interface RefreshWords {
    refresh: string
    every: string
    off: string
    /** The pause button's label while refreshing by itself runs, and while it is paused. */
    pause: string
    resume: string
    /** An interval in the menu, given in whole seconds under a minute and in minutes from one. */
    seconds: (value: number, unit: 'second' | 'minute') => string
}

export interface RefreshControlProps {
    onRefresh: () => void
    refreshing?: boolean
    /** Seconds between refreshes; 0 is never. */
    interval: number
    onIntervalChange: (seconds: number) => void
    /** The intervals the menu offers, in seconds, 0 for never; `REFRESH_INTERVALS` when omitted. */
    intervals?: readonly number[]
    /**
     * Whether refreshing by itself is paused, keeping the interval for when it resumes. Given with
     * `onPausedChange`, a pause button stands between the refresh and the menu while an interval is set.
     */
    paused?: boolean
    onPausedChange?: (paused: boolean) => void
    /** When it last refreshed: `updated 2 min ago`. */
    updated?: string
    words?: Partial<RefreshWords>
}

/**
 * Refreshing a dashboard: a button that refreshes now and spins while it does, a menu choosing how
 * often it refreshes by itself, which closes on a choice, and when it last did, already written for
 * a reader. With
 * `onPausedChange`, a pause button holds the refreshing a while without losing the interval, as
 * while reading a moment of a live dashboard. `useRefresh` runs the app's refresh on the interval
 * and pause the control sets, and gives it `onRefresh` and `refreshing`.
 */
export function RefreshControl({
    onRefresh,
    refreshing = false,
    interval,
    onIntervalChange,
    intervals = REFRESH_INTERVALS,
    paused = false,
    onPausedChange,
    updated,
    words: given,
}: RefreshControlProps) {
    const words = useWords(REFRESH_PART, given)
    const pausable = onPausedChange !== undefined && interval > 0
    return (
        <div className="flex items-center gap-2">
            {updated !== undefined && <span className="text-xs text-muted-foreground max-sm:hidden">{updated}</span>}
            <div className="flex items-center rounded-control border border-border">
                <Button
                    variant="ghost"
                    size="sm"
                    className="rounded-r-none"
                    aria-label={words.refresh}
                    title={words.refresh}
                    onClick={onRefresh}
                >
                    <RefreshCw className={cn(refreshing && 'animate-spin')} aria-hidden />
                </Button>
                {pausable && (
                    <Button
                        variant="ghost"
                        size="sm"
                        className="rounded-none border-l border-border"
                        aria-label={paused ? words.resume : words.pause}
                        aria-pressed={paused}
                        title={paused ? words.resume : words.pause}
                        onClick={() => onPausedChange(!paused)}
                    >
                        {paused ? <Play aria-hidden /> : <Pause aria-hidden />}
                    </Button>
                )}
                <DropdownMenu>
                    <DropdownMenuTrigger
                        render={
                            <Button
                                variant="ghost"
                                size="sm"
                                className={cn(
                                    'rounded-l-none border-l border-border px-2 tabular-nums',
                                    pausable && paused && 'text-muted-foreground',
                                )}
                                aria-label={words.every}
                            />
                        }
                    >
                        {interval === 0 ? words.off : words.seconds(...refreshInterval(interval))}
                        <ChevronDown className="text-muted-foreground" aria-hidden />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-36">
                        <DropdownMenuRadioGroup value={String(interval)} onValueChange={(next) => onIntervalChange(Number(next))}>
                            {intervals.map((seconds) => (
                                <DropdownMenuRadioItem key={seconds} value={String(seconds)} closeOnClick>
                                    {seconds === 0 ? words.off : words.seconds(...refreshInterval(seconds))}
                                </DropdownMenuRadioItem>
                            ))}
                        </DropdownMenuRadioGroup>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </div>
    )
}

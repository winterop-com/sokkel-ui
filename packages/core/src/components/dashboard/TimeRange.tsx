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
 * A range of a dashboard with a name. A relative range, such as the last hour or the last 7 days, ends
 * today, or on the picker's `max` when that is before today. An absolute range, such as a quarter, has
 * `from` and `to`.
 */
export interface RangePreset {
    id: string
    label: string
    /**
     * The number of days that a relative preset covers. For hours, it is a part of a day (`1 / 24` for
     * the last hour). A picker with `min` or `maxDays` uses it to disable a preset that is too long. The
     * default presets have their own values.
     */
    days?: number
    /**
     * The first day of an absolute preset, with `to`. A picker disables the preset when one of its days
     * is outside `min`, `max` or `maxDays`.
     */
    from?: Date
    /** The last day of an absolute preset, with `from`. */
    to?: Date
}

/** The range of a dashboard: a preset, or a custom range of days. When the picker takes times, the custom range is between two moments. */
export type TimeRangeValue = { preset: string } | { from: Date; to: Date }

const draftOf = (value: TimeRangeValue): DateRange | undefined => ('from' in value ? { from: value.from, to: value.to } : undefined)

/** The times a custom range starts and ends at: a custom value's own, or the whole of its days. */
const timesOf = (value: TimeRangeValue): [string, string] =>
    'from' in value ? [timeOfDay(value.from), timeOfDay(value.to)] : ['00:00', '23:59']

/** The words of a time range picker. `range` writes a custom range as text. */
export interface TimeRangeWords {
    custom: string
    apply: string
    /** The fields for the times of a custom range, with `times`. */
    start: string
    end: string
    /** The two ends of a range, each already in the text of the locale (`rangeLabel`). */
    between: (from: string, to: string) => string
    /** The names of the default presets (`DEFAULT_PRESETS`), the last hours and the last days, from their number. */
    lastHours: (count: number) => string
    lastDays: (count: number) => string
    /** The maximum length of a custom range, with `maxDays`: `At most 14 days`. */
    longest: (count: number) => string
    range: (from: Date, to: Date) => string
}

export interface TimeRangePickerProps {
    value: TimeRangeValue
    onValueChange: (value: TimeRangeValue) => void
    presets?: readonly RangePreset[]
    /** The first month that the calendar shows. */
    defaultMonth?: Date
    /** The day that the calendar marks as today, and the last day of the relative presets. The default is the day of the clock. */
    today?: Date
    /**
     * Whether a custom range has a time of day at each end. The user types or picks it in two fields
     * below the calendar. When this is off, the range has whole days from midnight to midnight.
     */
    times?: boolean
    /** The clock for the times: 24-hour (`14:30`) or 12-hour (`2:30 PM`). */
    clock?: 12 | 24
    /**
     * The earliest first day of a range. The calendar offers no day before it, and a preset that starts
     * earlier is disabled.
     */
    min?: Date
    /**
     * The latest last day of a range. The calendar offers no day after it, and Apply is not available
     * for a range that goes past it. When it is before `today`, the relative presets end on it
     * (`presetSpan`). An absolute preset that goes past it is disabled.
     */
    max?: Date
    /**
     * The maximum number of days in a custom range. Its first and last day each count as a full day, so
     * use 14 for a server that reads a maximum of two weeks. After the user picks a first day, the
     * calendar offers no day that would make the range too long. A preset that is too long is disabled.
     */
    maxDays?: number
    /** Whether the popover is open, when the app controls it with `onOpenChange`. */
    open?: boolean
    /** Whether the popover is open at the start, when there is no `open`. */
    defaultOpen?: boolean
    onOpenChange?: (open: boolean) => void
    words?: Partial<TimeRangeWords>
    className?: string
}

/**
 * The control for the time range of a dashboard, with presets and a calendar. Its trigger shows the
 * current range, and opens a list of presets beside a calendar for a custom range. A preset applies
 * immediately, and a custom range applies with the Apply button.
 *
 * With `times`, a custom range starts and ends at a time of day, which the user types or picks below the
 * calendar. Until the user changes a time, the range has whole days, `00:00` to `23:59`. Apply is not
 * available until the end is after the start.
 *
 * `min`, `max` and `maxDays` limit a range to the days that an app can show. The calendar offers no day
 * outside them, and shows the maximum length beside its heading. A relative preset ends today, or on
 * `max` when that is before today, and keeps its length. A preset that is outside the limits is
 * disabled, and never gets shorter. This is so for a relative preset that would start before `min` or is
 * longer than `maxDays`, and for an absolute preset with a day outside them. An app gets the same days
 * for a preset with `presetSpan`.
 *
 * The calendar loads when the pointer or the focus first gets to the trigger. A spinner is in its place
 * until it loads. By default, the popover controls its own state and starts with `defaultOpen`. With
 * `open` and `onOpenChange`, the app controls it.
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

/** The words of a refresh control. `seconds` writes an interval. */
export interface RefreshWords {
    refresh: string
    every: string
    off: string
    /** The label of the pause button, while the automatic refresh runs and while it is paused. */
    pause: string
    resume: string
    /** An interval in the menu: in whole seconds below one minute, and in minutes from one minute up. */
    seconds: (value: number, unit: 'second' | 'minute') => string
}

export interface RefreshControlProps {
    onRefresh: () => void
    refreshing?: boolean
    /** The number of seconds between refreshes. 0 means never. */
    interval: number
    onIntervalChange: (seconds: number) => void
    /** The intervals in the menu, in seconds, with 0 for never. The default is `REFRESH_INTERVALS`. */
    intervals?: readonly number[]
    /**
     * Whether the automatic refresh is paused. The interval stays for when it continues. With
     * `onPausedChange`, a pause button is between the refresh button and the menu while there is an
     * interval.
     */
    paused?: boolean
    onPausedChange?: (paused: boolean) => void
    /** When the last refresh was: `updated 2 min ago`. */
    updated?: string
    words?: Partial<RefreshWords>
}

/**
 * The control that refreshes a dashboard, now or on an interval. A button refreshes now, and spins
 * during the refresh. A menu sets the interval of the automatic refresh, and closes on a choice. A text
 * gives the time of the last refresh, in the app's own words.
 *
 * With `onPausedChange`, a pause button stops the automatic refresh and keeps the interval, for example
 * while someone reads a live dashboard. `useRefresh` runs the app's refresh on the interval and the
 * pause of this control, and gives it `onRefresh` and `refreshing`.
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
    const every = interval === 0 ? words.off : words.seconds(...refreshInterval(interval))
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
                                aria-label={`${words.every}: ${every}`}
                            />
                        }
                    >
                        {every}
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

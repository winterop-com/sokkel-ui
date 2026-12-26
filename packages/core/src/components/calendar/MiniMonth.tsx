'use client'

import { addMonths, isSameDay, isSameMonth, isWithinInterval, startOfDay } from 'date-fns'
import { ChevronLeft, ChevronRight } from 'lucide-react'

import { cn } from '../../lib/cn'
import { useWords } from '../../lib/words'
import { monthDays } from './MonthGrid.shared'
import { MINI_MONTH_PART } from './MiniMonth.shared'

export { MINI_MONTH_MESSAGES, MINI_MONTH_PART, MINI_MONTH_WORDS } from './MiniMonth.shared'

export interface MiniMonthWords {
    previous: string
    next: string
    /** The title of the month above the grid. */
    title: (month: Date) => string
    /** The one-letter name of a weekday, above its column. */
    weekday: (date: Date) => string
    /** The number of a day in its month. */
    dayNumber: (date: Date) => string
    /** The full name of a day, for a screen reader. */
    day: (date: Date) => string
}

export interface MiniMonthProps {
    month: Date
    onMonthChange?: (month: Date) => void
    /** The chosen day. */
    value?: Date
    onValueChange?: (day: Date) => void
    now?: Date
    /** The days in view in the main calendar. They have a light ground. */
    range?: { start: Date; end: Date }
    /** The days that have a dot. */
    marked?: readonly Date[]
    weekStartsOn?: 0 | 1
    className?: string
    words?: Partial<MiniMonthWords>
}

/**
 * A small month for the sidebar of a calendar. It shows the title of the month with back and
 * forward buttons, and the days in whole weeks. Today has the accent color, and the chosen day has
 * a ring. The days in `range`, such as the week in view, have a light ground. A day in `marked` has
 * a dot under its number, for a day with events. A press on a day chooses it.
 */
export function MiniMonth({
    month,
    onMonthChange,
    value,
    onValueChange,
    now,
    range,
    marked = [],
    weekStartsOn = 1,
    className,
    words: given,
}: MiniMonthProps) {
    const words = useWords(MINI_MONTH_PART, given)
    const days = monthDays(month, weekStartsOn)
    const inRange = (day: Date) =>
        range !== undefined && isWithinInterval(day, { start: startOfDay(range.start), end: startOfDay(range.end) })
    return (
        <div className={cn('flex w-full flex-col gap-1 text-sm', className)}>
            <div className="flex items-center gap-1 pl-1.5">
                <span className="flex-1 truncate font-medium">{words.title(month)}</span>
                <button
                    type="button"
                    aria-label={words.previous}
                    title={words.previous}
                    className="flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-hover hover:text-foreground"
                    onClick={() => onMonthChange?.(addMonths(month, -1))}
                >
                    <ChevronLeft className="size-4" aria-hidden />
                </button>
                <button
                    type="button"
                    aria-label={words.next}
                    title={words.next}
                    className="flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-hover hover:text-foreground"
                    onClick={() => onMonthChange?.(addMonths(month, 1))}
                >
                    <ChevronRight className="size-4" aria-hidden />
                </button>
            </div>
            <div className="grid grid-cols-7 text-center">
                {days.slice(0, 7).map((day) => (
                    <span key={day.toISOString()} aria-hidden className="py-1 text-xs text-faint">
                        {words.weekday(day)}
                    </span>
                ))}
                {days.map((day, index) => {
                    const today = now !== undefined && isSameDay(day, now)
                    const chosen = value !== undefined && isSameDay(day, value)
                    const washed = inRange(day)
                    const startOfRow = index % 7 === 0 || (index > 0 && !inRange(days[index - 1]))
                    const endOfRow = index % 7 === 6 || (index < days.length - 1 && !inRange(days[index + 1]))
                    return (
                        <span
                            key={day.toISOString()}
                            className={cn(
                                'flex justify-center py-px',
                                washed && 'bg-secondary',
                                washed && startOfRow && 'rounded-l-md',
                                washed && endOfRow && 'rounded-r-md',
                            )}
                        >
                            <button
                                type="button"
                                aria-label={words.day(day)}
                                aria-pressed={chosen}
                                aria-current={today ? 'date' : undefined}
                                className={cn(
                                    'relative flex size-7 items-center justify-center rounded-md text-xs tabular-nums outline-none hover:bg-foreground/10 focus-visible:outline-focus focus-visible:outline-ring focus-visible:outline-solid',
                                    !isSameMonth(day, month) && 'text-faint',
                                    chosen && !today && 'ring-1 ring-primary',
                                    today && 'bg-primary font-medium text-primary-foreground hover:bg-primary',
                                )}
                                onClick={() => onValueChange?.(day)}
                            >
                                {words.dayNumber(day)}
                                {marked.some((mark) => isSameDay(mark, day)) && (
                                    <span
                                        aria-hidden
                                        className={cn(
                                            'absolute bottom-0.5 size-1 rounded-full',
                                            today ? 'bg-primary-foreground' : 'bg-muted-foreground',
                                        )}
                                    />
                                )}
                            </button>
                        </span>
                    )
                })}
            </div>
        </div>
    )
}

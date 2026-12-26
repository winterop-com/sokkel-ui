'use client'

import { isSameDay } from 'date-fns'

import { cn } from '../../lib/cn'
import { useWords } from '../../lib/words'
import { DAY_STRIP_PART } from './DayStrip.shared'

export { DAY_STRIP_MESSAGES, DAY_STRIP_PART, DAY_STRIP_WORDS } from './DayStrip.shared'

/** The words of a day strip. Each is a formatter, so that an app can write dates in its own way. */
export interface DayStripWords {
    /** The one-letter name of a weekday, above its number. */
    weekday: (date: Date) => string
    /** The number of a day in its month. */
    dayNumber: (date: Date) => string
    /** The full name of a day, for a screen reader. */
    day: (date: Date) => string
}

export interface DayStripProps {
    days: readonly Date[]
    /** The chosen day. */
    value: Date
    today: Date
    onValueChange: (day: Date) => void
    className?: string
    words?: Partial<DayStripWords>
}

/**
 * A row of days for the user to choose from, as above the agenda in the week view of a phone. Each
 * day has its letter above its number. Today is in the primary ink, and the chosen day is filled.
 */
export function DayStrip({ days, value, today, onValueChange, className, words: given }: DayStripProps) {
    const words = useWords(DAY_STRIP_PART, given)
    return (
        <div className={cn('grid gap-1', className)} style={{ gridTemplateColumns: `repeat(${String(days.length)}, minmax(0, 1fr))` }}>
            {days.map((day) => {
                const isChosen = isSameDay(day, value)
                const isToday = isSameDay(day, today)
                return (
                    <button
                        key={day.toISOString()}
                        type="button"
                        aria-pressed={isChosen}
                        aria-label={words.day(day)}
                        onClick={() => onValueChange(day)}
                        className="flex flex-col items-center gap-1 rounded-control py-1 text-xs outline-none focus-visible:ring-focus focus-visible:ring-ring/50"
                    >
                        <span className={cn('text-muted-foreground', isToday && 'text-primary-ink')}>{words.weekday(day)}</span>
                        <span
                            className={cn(
                                'flex size-8 items-center justify-center rounded-full text-sm tabular-nums',
                                isChosen && 'bg-primary font-medium text-primary-foreground',
                                isToday && !isChosen && 'font-medium text-primary-ink',
                            )}
                        >
                            {words.dayNumber(day)}
                        </span>
                    </button>
                )
            })}
        </div>
    )
}

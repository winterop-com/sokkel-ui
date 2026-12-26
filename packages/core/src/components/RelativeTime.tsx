'use client'

import { useState } from 'react'

import { useClock } from '../hooks/use-clock'
import { cn } from '../lib/cn'
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip'
import { exactTime, relativeTime, tickFor } from './RelativeTime.shared'

export { exactTime, relativeTime, tickFor } from './RelativeTime.shared'

/** How a time shows relative to now. Without an option, the words stay as they are by default. */
export interface RelativeTimeOptions {
    locale?: string
    /** The style of Intl: `long` is "3 minutes ago", `short` is "3 min. ago", and `narrow` is the shortest. */
    length?: Intl.RelativeTimeFormatStyle
    /** `auto` gives "yesterday" and "last week". `always` uses only numbers, "1 day ago". */
    numeric?: Intl.RelativeTimeFormatNumeric
    /** How to make a distance a whole unit. `trunc` removes the part (89 minutes is 1 hour), and `round` takes the nearest unit. */
    rounding?: 'trunc' | 'round'
    /** Within this number of milliseconds before or after now, the text is "now". The default is a minute. */
    nowWithin?: number
    /** The word for now. The default is the word from Intl ("now"). */
    now?: string
    /** More than this number of milliseconds before or after now, the text is the date and not a distance. */
    horizon?: number
    /** The format of the date after the horizon: Intl options or a function. The default is a medium date. */
    horizonDate?: Intl.DateTimeFormatOptions | ((date: Date) => string)
    /** The time zone of the date after the horizon. */
    timeZone?: string
}

export interface RelativeTimeWords {
    /** The word for a time within `nowWithin` of now. The default is the word from Intl ("now"). */
    now?: string
}

export interface RelativeTimeProps extends Omit<RelativeTimeOptions, 'now' | 'locale' | 'timeZone'> {
    date: Date | string | number
    /** The time to count from. The default is the clock. */
    now?: Date
    locale?: string
    timeZone?: string
    /** The format of the exact time on hover: Intl options or the app's own function. The default is a full date and time. */
    exact?: Intl.DateTimeFormatOptions | ((date: Date) => string)
    /**
     * With false, the time is not a tab stop. Use it for a time inside a row that is already a tab
     * stop (a link). The title still gives the exact time.
     */
    focusable?: boolean
    words?: RelativeTimeWords
    className?: string
}

/**
 * A time relative to now, "3 minutes ago", with the exact time on hover and on focus. Without
 * `now`, it has its own clock and updates its words when they can change. That is every 15 seconds
 * within an hour, every minute within a day, then each hour. Give `now` if the app has one clock
 * for a full list, or if a story must render the same each time.
 *
 * `locale` and `timeZone` set the words and the exact time for the reader. `length` is the style of
 * Intl, and `short` gives "3 min. ago". `numeric`, `rounding`, `nowWithin`, `horizon` and `exact`
 * set the app's own conventions. `relativeTime` and `exactTime` give the same text for use in a
 * sentence.
 */
export function RelativeTime({
    date,
    now: given,
    locale,
    timeZone,
    exact: exactFormat,
    focusable = true,
    words,
    className,
    ...options
}: RelativeTimeProps) {
    const when = date instanceof Date ? date : new Date(date)
    // The clock it reads, shared with every other time that reads itself again as often.
    const [period, setPeriod] = useState(() => tickFor(when.getTime() - Date.now()))
    const clock = useClock(given === undefined ? period : null)
    const now = given ?? clock ?? new Date()
    const distance = when.getTime() - now.getTime()
    const wanted = tickFor(distance)
    if (given === undefined && wanted !== period) setPeriod(wanted)

    // A date that cannot be read is shown as it was given, so a reader still sees what the app had.
    if (Number.isNaN(when.getTime()))
        return typeof date === 'string' && date !== '' ? <span className={cn('whitespace-nowrap', className)}>{date}</span> : null
    const exact = exactTime(when, { locale, timeZone, exact: exactFormat })
    const text = relativeTime(when, now, { ...options, locale, timeZone, now: words?.now })
    if (!focusable)
        return (
            <time dateTime={when.toISOString()} title={exact} className={cn('whitespace-nowrap tabular-nums', className)}>
                {text}
            </time>
        )
    return (
        <Tooltip>
            <TooltipTrigger
                render={
                    <time
                        dateTime={when.toISOString()}
                        tabIndex={0}
                        className={cn(
                            'rounded-mini whitespace-nowrap tabular-nums outline-none focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid',
                            className,
                        )}
                    />
                }
            >
                {text}
            </TooltipTrigger>
            <TooltipContent>{exact}</TooltipContent>
        </Tooltip>
    )
}

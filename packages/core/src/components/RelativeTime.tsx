'use client'

import { useState } from 'react'

import { useClock } from '../hooks/use-clock'
import { cn } from '../lib/cn'
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip'
import { exactTime, relativeTime, tickFor } from './RelativeTime.shared'

export { exactTime, relativeTime, tickFor } from './RelativeTime.shared'

/** How a time is said relative to now; every option leaves the words as they were when left out. */
export interface RelativeTimeOptions {
    locale?: string
    /** Intl's style: `long` "3 minutes ago", `short` "3 min. ago", `narrow` the shortest. */
    length?: Intl.RelativeTimeFormatStyle
    /** `auto` says "yesterday" and "last week"; `always` keeps to numbers, "1 day ago". */
    numeric?: Intl.RelativeTimeFormatNumeric
    /** How a distance is cut to a whole unit: `trunc` drops the part (89 minutes is 1 hour), `round` takes the nearest. */
    rounding?: 'trunc' | 'round'
    /** Within this many milliseconds either way the time is said as now; a minute when left out. */
    nowWithin?: number
    /** The word for now; Intl's own ("now") when left out. */
    now?: string
    /** Past this many milliseconds either way the time is said as its date rather than a distance. */
    horizon?: number
    /** How the date past the horizon is spelled: Intl options or a function; a medium date when left out. */
    horizonDate?: Intl.DateTimeFormatOptions | ((date: Date) => string)
    /** The zone the date past the horizon is spelled in. */
    timeZone?: string
}

export interface RelativeTimeWords {
    /** The word for a time within `nowWithin` of now; Intl's own ("now") when left out. */
    now?: string
}

export interface RelativeTimeProps extends Omit<RelativeTimeOptions, 'now' | 'locale' | 'timeZone'> {
    date: Date | string | number
    /** The moment to count from; without it, the clock. */
    now?: Date
    locale?: string
    timeZone?: string
    /** How the exact instant on hover is spelled: Intl options or the app's own function; a full date and time when left out. */
    exact?: Intl.DateTimeFormatOptions | ((date: Date) => string)
    /** False drops its own focus stop, for a time inside a row that is already one (a link); its instant is still its title. */
    focusable?: boolean
    words?: RelativeTimeWords
    className?: string
}

/**
 * A time said relative to now, "3 minutes ago", with the exact instant on hover and on focus. With
 * no `now` it keeps its own clock and reads itself again as the words may change: every 15 seconds
 * within an hour, every minute within a day, then hourly. An app that holds one clock for a whole
 * list, or a story that must render the same each time, passes `now`. `locale` and `timeZone` say
 * the words and the instant as the reader wants them; `length` is Intl's style, `short` giving
 * "3 min. ago". `numeric`, `rounding`, `nowWithin`, `horizon` and `exact` carry an app's own
 * conventions; `relativeTime` and `exactTime` spell the same in a sentence.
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

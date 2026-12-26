'use client'

import { useState } from 'react'

import { useClock } from '../hooks/use-clock'
import { cn } from '../lib/cn'
import { dateTimeWriter } from '../lib/dates'
import { useLocale, useWords } from '../lib/words'
import { Dot } from './Dot'
import { DAY, FRESHNESS_PART, FRESHNESS_THRESHOLDS, freshnessOf, freshnessText, freshnessTick } from './Freshness.shared'

export {
    FRESHNESS_MESSAGES,
    FRESHNESS_PART,
    FRESHNESS_THRESHOLDS,
    FRESHNESS_WORDS,
    freshnessOf,
    freshnessText,
    freshnessTick,
} from './Freshness.shared'

/** How fresh a reading is: just received, not long ago, getting old, or too old to trust. */
export type FreshnessState = 'live' | 'recent' | 'stale' | 'lost'

/** The ages, in milliseconds, at which a reading changes from one state to the next. */
export interface FreshnessThresholds {
    /** Below this age, the reading is live. The default is 5 seconds. */
    live: number
    /** From this age, the reading is stale and shows in a quieter color. The default is a minute. */
    stale: number
    /** From this age, the reading is lost and shows in the warning tone. The default is five minutes. */
    lost: number
}

export interface FreshnessWords {
    /** The text while a reading is live. */
    live: string
    /** The text when there is no reading. */
    never: string
    seconds: (count: number) => string
    minutes: (count: number) => string
    hours: (count: number) => string
    days: (count: number) => string
    /** The mark's tooltip, with the full time of the last reading. */
    updated: (time: string) => string
}

const INK: Record<FreshnessState, string> = {
    live: 'text-good-ink',
    recent: 'text-muted-foreground',
    stale: 'text-muted-foreground',
    lost: 'text-warning-ink',
}

/** The dot before the words: pulsing while live, hollow and faint once stale, in the warning tone once lost. */
const DOT: Partial<Record<FreshnessState, string>> = { live: 'var(--good)', stale: 'var(--faint)', lost: 'var(--warning)' }

/** A time: a `Date`, milliseconds since the epoch, or an ISO 8601 text. */
export type FreshnessTime = Date | number | string

function msOf(time: FreshnessTime | null | undefined): number | null {
    if (time === null || time === undefined) return null
    const ms = time instanceof Date ? time.getTime() : typeof time === 'number' ? time : Date.parse(time)
    return Number.isNaN(ms) ? null : ms
}

export interface FreshnessProps {
    /** The time of the last reading. It is null or not given when there is none. */
    at?: FreshnessTime | null
    /** The current time for the age. Without it, all marks share a clock. */
    now?: FreshnessTime
    /** The ages at which it changes from live to recent, stale and lost. Those that are not given keep their defaults. */
    thresholds?: Partial<FreshnessThresholds>
    /** Shows a dot before the words while the reading is live (the dot pulses), stale (the dot is hollow) or lost. The default is on. */
    dot?: boolean
    words?: Partial<FreshnessWords>
    /** The locale of the time in the tooltip. */
    locale?: string
    /** The time zone of the time in the tooltip. */
    timeZone?: string
    className?: string
}

/**
 * How fresh a reading is, such as that of a track or a sensor in a console. It shows "Live" for a
 * new reading, and then "3 s ago", "2 min ago". A stale reading is in a quieter color, and a lost
 * one is in the warning tone. The tooltip has the time of the reading.
 *
 * Without `now`, the mark reads the time from a clock that all marks share. The clock is one timer,
 * also when a list draws many marks. It runs each second while a reading is less than a minute old,
 * and less often after that. A story, or a list that has its own clock, passes `now`.
 */
export function Freshness({
    at,
    now: given,
    thresholds: partial,
    dot = true,
    words: givenWords,
    locale,
    timeZone,
    className,
}: FreshnessProps) {
    const words = useWords(FRESHNESS_PART, givenWords)
    const providerLocale = useLocale()
    const thresholds = { ...FRESHNESS_THRESHOLDS, ...partial }
    const when = msOf(at)
    const fixed = msOf(given)
    // The clock it reads, shared with every mark that reads as often.
    const [period, setPeriod] = useState(() => freshnessTick(when === null ? Infinity : Date.now() - when))
    const clock = useClock(fixed === null && when !== null ? period : null)
    const now = fixed ?? clock?.getTime() ?? Date.now()
    const age = when === null ? null : now - when
    if (fixed === null && age !== null && freshnessTick(age) !== period) setPeriod(freshnessTick(age))
    const state = freshnessOf(age, thresholds)
    const text = freshnessText(age, words, thresholds.live)
    const color = DOT[state]
    const title =
        when === null
            ? undefined
            : words.updated(
                  dateTimeWriter(locale ?? providerLocale, {
                      dateStyle: age !== null && age >= DAY ? 'medium' : undefined,
                      timeStyle: 'medium',
                      timeZone,
                  }).format(when),
              )
    return (
        <span
            data-slot="freshness"
            data-state={state}
            title={title}
            className={cn('inline-flex items-center gap-1.5 text-xs whitespace-nowrap tabular-nums', INK[state], className)}
        >
            {dot && color !== undefined && (
                <Dot color={color} size="sm" outline={state === 'stale'} className={cn(state === 'live' && 'animate-live')} />
            )}
            {when === null ? text : <time dateTime={new Date(when).toISOString()}>{text}</time>}
        </span>
    )
}

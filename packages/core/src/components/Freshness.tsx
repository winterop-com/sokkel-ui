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

/** How fresh a reading is: just in, a while ago, getting old, or too old to trust. */
export type FreshnessState = 'live' | 'recent' | 'stale' | 'lost'

/** Where a reading moves from one state to the next, in milliseconds of age. */
export interface FreshnessThresholds {
    /** Younger than this it is live: 5 seconds by default. */
    live: number
    /** From this age it is stale, drawn quieter: a minute by default. */
    stale: number
    /** From this age it is lost, drawn in the warning tone: five minutes by default. */
    lost: number
}

export interface FreshnessWords {
    /** Said while a reading is live. */
    live: string
    /** Said where there has been no reading at all. */
    never: string
    seconds: (count: number) => string
    minutes: (count: number) => string
    hours: (count: number) => string
    days: (count: number) => string
    /** The mark's tooltip: when the last reading came, the time spelled out. */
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
    /** When the last reading came; null or left out where none has. */
    at?: FreshnessTime | null
    /** The moment to count from; without it, a clock shared by every mark. */
    now?: FreshnessTime
    /** Where it turns from live to recent, stale and lost; any left out keep their defaults. */
    thresholds?: Partial<FreshnessThresholds>
    /** A dot before the words while live (pulsing), stale (hollow) or lost; on by default. */
    dot?: boolean
    words?: Partial<FreshnessWords>
    /** The locale the tooltip's time is spelled in. */
    locale?: string
    /** The zone the tooltip's time is spelled in. */
    timeZone?: string
    className?: string
}

/**
 * How fresh a reading is, as a console says it of a track or a sensor: "Live" while it is just in,
 * then "3 s ago", "2 min ago", drawn quieter once it is stale and in the warning tone once it is lost,
 * with the time of the reading in its tooltip. Without `now` it reads the time from a clock every
 * mark shares, a single timer however many marks a list draws, each second while a reading is under
 * a minute old and less often after; a story or a list that holds its own clock passes `now`.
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

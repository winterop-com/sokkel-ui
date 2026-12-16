'use client'
import { TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '../lib/cn'
import { useWords } from '../lib/words'
import { DUE_TEXT_PART, dueState } from './DueText.shared'

export { DUE_TEXT_MESSAGES, DUE_TEXT_PART, DUE_TEXT_WORDS, dueState } from './DueText.shared'

/** Where a date falls against today: passed, near, or later. */
export type DueState = 'overdue' | 'near' | 'later'

export interface DueTextWords {
    /** How the date is written, given today. */
    date: (date: Date, now: Date) => string
    /** The tooltip, with where the date falls; none when it returns undefined. */
    title: (date: Date, state: DueState) => string | undefined
    /** What it says when there is no date. */
    none: string
    /** How an expiry (`kind="expiry"`) is written, given today: with its year, as an expiry is often years off. */
    expiryDate: (date: Date, now: Date) => string
    /** An expiry's tooltip, with where it falls: Expires, or Expired once passed. */
    expiryTitle: (date: Date, state: DueState) => string | undefined
}

/** What the date is: a date something is due by, or a date something expires on. */
export type DueKind = 'due' | 'expiry'

export interface DueTextProps {
    /** The date; without one the text says `words.none`. */
    date: Date | undefined
    now: Date
    /** `due` by default; `expiry` writes the date with its year and its tooltip as Expires or Expired. */
    kind?: DueKind
    nearDays?: number
    done?: boolean
    quiet?: boolean
    icon?: ReactNode
    alert?: boolean
    words?: Partial<DueTextWords>
    className?: string
}

/**
 * A date toned by how near it is: one that has passed in the critical ink and one that is near in
 * the warning ink, both in medium weight, and any other in the muted ink (or the surrounding color
 * with `quiet={false}`). `now` is today, so the tone never depends on the clock; `nearDays` is how
 * many days ahead still count as near, with 0 meaning today only. A `done` thing's date is never
 * toned. `icon` sits before the date always, and `alert` puts a warning mark there while the date
 * is toned. `kind="expiry"` is for a date something expires on: the date with its year, and its
 * tooltip Expires or Expired in place of Due or Overdue.
 */
export function DueText({
    date,
    now,
    kind = 'due',
    nearDays = 0,
    done = false,
    quiet = true,
    icon,
    alert = false,
    words: given,
    className,
}: DueTextProps) {
    const words = useWords(DUE_TEXT_PART, given)
    const state = date === undefined || done ? 'later' : dueState(date, now, nearDays)
    const toned = state !== 'later'
    const mark = alert && toned ? <TriangleAlert aria-hidden /> : icon
    return (
        <span
            title={date === undefined ? undefined : (kind === 'expiry' ? words.expiryTitle : words.title)(date, state)}
            className={cn(
                'inline-flex max-w-full min-w-0 items-center gap-1 tabular-nums [&_svg]:size-3.5 [&_svg]:shrink-0',
                state === 'overdue' && 'font-medium text-critical-ink',
                state === 'near' && 'font-medium text-warning-ink',
                !toned && quiet && 'text-muted-foreground',
                className,
            )}
        >
            {mark}
            <span className="truncate">
                {date === undefined ? words.none : (kind === 'expiry' ? words.expiryDate : words.date)(date, now)}
            </span>
        </span>
    )
}

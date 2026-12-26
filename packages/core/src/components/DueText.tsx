'use client'
import { TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '../lib/cn'
import { useWords } from '../lib/words'
import { DUE_TEXT_PART, dueState } from './DueText.shared'

export { DUE_TEXT_MESSAGES, DUE_TEXT_PART, DUE_TEXT_WORDS, dueState } from './DueText.shared'

/** Where a date is compared with today: passed, near, or later. */
export type DueState = 'overdue' | 'near' | 'later'

export interface DueTextWords {
    /** The text of the date, given today. */
    date: (date: Date, now: Date) => string
    /** The tooltip, which gives the state of the date. There is no tooltip when it returns undefined. */
    title: (date: Date, state: DueState) => string | undefined
    /** The text when there is no date. */
    none: string
    /** The text of an expiry date (`kind="expiry"`), given today. It includes the year, because an expiry date is often years ahead. */
    expiryDate: (date: Date, now: Date) => string
    /** The tooltip of an expiry date, which gives its state: Expires, or Expired after the date. */
    expiryTitle: (date: Date, state: DueState) => string | undefined
}

/** The type of the date: a date when something is due, or a date when something expires. */
export type DueKind = 'due' | 'expiry'

export interface DueTextProps {
    /** The date. Without one, the text is `words.none`. */
    date: Date | undefined
    now: Date
    /** `due` by default. `expiry` writes the date with its year, and its tooltip is Expires or Expired. */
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
 * A date with a tone that shows how near it is. A date that has passed is in the critical ink, and
 * a near date is in the warning ink, both in medium weight. All other dates are in the muted ink,
 * or in the surrounding color with `quiet={false}`.
 *
 * `now` is today, so the tone never depends on the clock. `nearDays` is the number of days ahead
 * that count as near, and 0 means today only. The date of a `done` thing never has a tone. `icon`
 * always shows before the date. `alert` replaces it with a warning mark while the date has a tone.
 *
 * `kind="expiry"` is for a date when something expires. It shows the date with its year, and its
 * tooltip is Expires or Expired and not Due or Overdue.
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

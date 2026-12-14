'use client'

import { cn } from '../lib/cn'
import { formatMoney, type MoneyDisplay, type MoneySign } from '../lib/money'
import { useLocale, useWords } from '../lib/words'
import { MONEY_PART } from './Money.shared'

export { MONEY_MESSAGES, MONEY_PART, MONEY_WORDS } from './Money.shared'

/** The words a sum says. */
export interface MoneyWords {
    /** A sum with the one it replaces, as a screen reader hears it: "Was $90.00, now $72.00". */
    was: (was: string, now: string) => string
}

export interface MoneyProps {
    /** The sum in whole minor units of its currency: 7250 is 72.50 NOK. */
    value: number
    /** The currency, an ISO 4217 code: `NOK`, `USD`, `JPY`. */
    currency: string
    /**
     * The sum this one replaces, in the same minor units: drawn before it struck through in the
     * muted ink, and said as the former sum ("Was $90.00, now $72.00").
     */
    was?: number
    /** The digits after the decimal mark: the currency's own when left out (2 for NOK, 0 for JPY). */
    exponent?: number
    /** How the currency is named: its symbol by default, or a narrow symbol, its code, its name, or nothing. */
    display?: MoneyDisplay
    /** When the sum is written with a sign: a minus alone by default, `always` for a change such as `+$4.00`. */
    sign?: MoneySign
    /** A whole sum without its decimals: `kr 50` rather than `kr 50,00`. */
    trim?: boolean
    /** The locale the sum is written in; the `LocaleProvider`'s by default. */
    locale?: string
    words?: Partial<MoneyWords>
    className?: string
}

/**
 * A sum of money given in minor units, written in the locale with its currency's decimals and its
 * symbol or code, a negative sum with the minus sign (U+2212), in tabular figures and never broken
 * across lines, so a column of sums in a table or a ledger lines up. It is the value of a `Stat`, a
 * table's cell or a row's `aside`.
 *
 * `was` draws the sum it replaces before it, struck through in the muted ink, and the sum in the
 * foreground ink even in a muted aside, as a price lowered from 90 to 72; a screen reader hears both
 * in one phrase rather than two bare figures.
 */
export function Money({ value, currency, was, exponent, display, sign, trim, locale, words: said, className }: MoneyProps) {
    const provided = useLocale()
    const words = useWords(MONEY_PART, said)
    const write = (minor: number) => formatMoney(minor, currency, { locale: locale ?? provided, exponent, display, sign, trim })
    const now = write(value)
    if (was === undefined) return <span className={cn('whitespace-nowrap tabular-nums', className)}>{now}</span>
    const before = write(was)
    return (
        <span className={cn('inline-flex items-baseline gap-1.5 whitespace-nowrap tabular-nums', className)}>
            <span className="sr-only">{words.was(before, now)}</span>
            <s aria-hidden className="text-muted-foreground">
                {before}
            </s>
            <span aria-hidden className="text-foreground">
                {now}
            </span>
        </span>
    )
}

'use client'

import { cn } from '../lib/cn'
import { formatMoney, type MoneyDisplay, type MoneySign } from '../lib/money'
import { useLocale, useWords } from '../lib/words'
import { MONEY_PART } from './Money.shared'

export { MONEY_MESSAGES, MONEY_PART, MONEY_WORDS } from './Money.shared'

/** The words of a sum. */
export interface MoneyWords {
    /** A sum with the previous sum that it replaces, for a screen reader: "Was $90.00, now $72.00". */
    was: (was: string, now: string) => string
}

export interface MoneyProps {
    /** The sum as an integer in minor units of its currency: 7250 is 72.50 NOK. */
    value: number
    /** The currency, an ISO 4217 code: `NOK`, `USD`, `JPY`. */
    currency: string
    /**
     * The previous sum, in the same minor units. It shows before the current sum, struck through in
     * the muted ink. A screen reader reads it as the previous sum ("Was $90.00, now $72.00").
     */
    was?: number
    /** The number of digits after the decimal mark. The default is that of the currency (2 for NOK, 0 for JPY). */
    exponent?: number
    /** How the currency shows: its symbol (the default), a narrow symbol, its code, its name, or nothing. */
    display?: MoneyDisplay
    /** When the sum has a sign. By default, only a negative sum has one. `always` is for a change such as `+$4.00`. */
    sign?: MoneySign
    /** Omits the decimals of a sum without a fraction: `kr 50` and not `kr 50,00`. */
    trim?: boolean
    /** The locale for the format of the sum. The default is that of the `LocaleProvider`. */
    locale?: string
    words?: Partial<MoneyWords>
    className?: string
}

/**
 * A sum of money given in minor units, written in the locale with its currency's decimals and its
 * symbol or code. A negative sum has the minus sign (U+2212). The figures are tabular and never
 * break across lines, so that a column of sums in a table or a ledger aligns. Use it as the value
 * of a `Stat`, a table's cell or a row's `aside`.
 *
 * `was` shows the previous sum before the current one, struck through in the muted ink. An example
 * is a price that went from 90 to 72. The current sum is then in the foreground ink, also in a
 * muted aside. A screen reader reads both in one phrase and not as two numbers with no context.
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

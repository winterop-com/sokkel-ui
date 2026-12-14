'use client'

import { cn } from '../lib/cn'
import { formatMoney, type MoneyDisplay, type MoneySign } from '../lib/money'
import { useLocale } from '../lib/words'

export interface MoneyProps {
    /** The sum in whole minor units of its currency: 7250 is 72.50 NOK. */
    value: number
    /** The currency, an ISO 4217 code: `NOK`, `USD`, `JPY`. */
    currency: string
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
    className?: string
}

/**
 * A sum of money given in minor units, written in the locale with its currency's decimals and its
 * symbol or code, a negative sum with the minus sign (U+2212), in tabular figures and never broken
 * across lines, so a column of sums in a table or a ledger lines up. It is the value of a `Stat`, a
 * table's cell or a row's `aside`.
 */
export function Money({ value, currency, exponent, display, sign, trim, locale, className }: MoneyProps) {
    const provided = useLocale()
    return (
        <span className={cn('whitespace-nowrap tabular-nums', className)}>
            {formatMoney(value, currency, { locale: locale ?? provided, exponent, display, sign, trim })}
        </span>
    )
}

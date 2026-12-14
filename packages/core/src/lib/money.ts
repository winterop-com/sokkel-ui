/**
 * Sums of money held as whole minor units of a currency (cents, øre, yen), written in a locale with
 * the currency's own decimals, a true minus sign and the currency's symbol or code, and read back
 * from what is typed.
 */
import { localeNumber, movePoint, type NumberFormat } from './numbers'

/** How a sum names its currency: its symbol (`$`, `kr`, `NOK` where a locale has no symbol for it), a narrow symbol, its code, its name, or nothing. */
export type MoneyDisplay = 'symbol' | 'narrowSymbol' | 'code' | 'name' | 'none'

/** When a sum is written with a sign: a minus alone (`auto`), a plus before a gain too (`always`), or a plus before a gain and none on nothing (`exceptZero`). */
export type MoneySign = 'auto' | 'always' | 'exceptZero'

/** How a sum is written. */
export interface MoneyOptions {
    /** The locale, a BCP 47 tag; `en-US` by default. */
    locale?: string
    /** The digits after the decimal mark, and so the minor units in one: the currency's own when left out (2 for NOK, 0 for JPY, 3 for KWD). */
    exponent?: number
    /** How the currency is named; its symbol by default. */
    display?: MoneyDisplay
    /** When the sum is written with a sign; a minus alone by default. */
    sign?: MoneySign
    /** A whole sum without its decimals: `kr 50` rather than `kr 50,00`. */
    trim?: boolean
}

/** The minus sign (U+2212) a sum is written with, in place of a hyphen. */
export const MINUS = '−'

const exponents = new Map<string, number>()

/** The digits after the decimal mark a currency is written with, from ISO 4217 as `Intl` knows it: 2 for NOK and USD, 0 for JPY, 3 for KWD. */
export function currencyExponent(currency: string): number {
    const code = currency.toUpperCase()
    let exponent = exponents.get(code)
    if (exponent === undefined) {
        exponent = new Intl.NumberFormat('en-US', { style: 'currency', currency: code }).resolvedOptions().maximumFractionDigits ?? 2
        exponents.set(code, exponent)
    }
    return exponent
}

/** A sum in minor units as a number of whole units: 7250 with exponent 2 is 72.5. */
export function toMajor(minor: number, exponent: number): number {
    return movePoint(minor, -exponent)
}

/** A number of whole units in minor units, unrounded: 72.5 with exponent 2 is 7250, and 0.125 is 12.5, finer than one minor unit. */
export function toMinor(major: number, exponent: number): number {
    return movePoint(major, exponent)
}

const writers = new Map<string, Intl.NumberFormat>()

/** A writer for sums in one currency, locale and manner, made once. */
function writerOf(currency: string, locale: string, exponent: number, display: MoneyDisplay, sign: MoneySign, trim: boolean) {
    const key = [currency, locale, exponent, display, sign, trim].join('|')
    let writer = writers.get(key)
    if (writer === undefined) {
        writer = new Intl.NumberFormat(locale, {
            ...(display === 'none' ? { style: 'decimal' } : { style: 'currency', currency, currencyDisplay: display }),
            minimumFractionDigits: exponent,
            maximumFractionDigits: exponent,
            signDisplay: sign,
            ...(trim ? { trailingZeroDisplay: 'stripIfInteger' } : {}),
        } as Intl.NumberFormatOptions)
        writers.set(key, writer)
    }
    return writer
}

/** The pieces of a sum as `Intl` writes them, the minus as the minus sign. */
function partsOf(minor: number, currency: string, options: MoneyOptions): Intl.NumberFormatPart[] {
    const { locale = 'en-US', display = 'symbol', sign = 'auto', trim = false } = options
    const exponent = options.exponent ?? currencyExponent(currency)
    const writer = writerOf(currency.toUpperCase(), locale, exponent, display, sign, trim)
    return writer.formatToParts(toMajor(minor, exponent)).map((part) => (part.type === 'minusSign' ? { ...part, value: MINUS } : part))
}

/**
 * A sum given in minor units written in a locale (`en-US` by default) with its currency's decimals:
 * 7250 NOK is `NOK 72.50` in `en-US` and `72,50 kr` in `nb-NO`, and -1500 USD is `−$15.00`, with
 * the minus sign (U+2212) where `Intl` writes a hyphen.
 */
export function formatMoney(minor: number, currency: string, options: MoneyOptions = {}): string {
    return partsOf(minor, currency, options)
        .map((part) => part.value)
        .join('')
}

/** Where a locale writes a currency's mark against the number, and the mark itself: `$` before in `en-US`, `kr` after in `nb-NO`. */
export function currencyMark(
    currency: string,
    { locale = 'en-US', display = 'symbol' }: { locale?: string; display?: MoneyDisplay } = {},
): { text: string; before: boolean } | null {
    if (display === 'none') return null
    const parts = partsOf(100, currency, { locale, display, exponent: 0 })
    const at = parts.findIndex((part) => part.type === 'currency')
    if (at < 0) return null
    const number = parts.findIndex((part) => part.type === 'integer')
    return { text: parts[at].value, before: at < number }
}

/**
 * How a money field writes and reads a sum in minor units, without the currency's mark: in a
 * locale's marks and groups (`en-US` by default) with the currency's decimals, `1,250.50` in `en-US`
 * and `1 250,50` in `nb-NO`. What is typed is read back unrounded, so text finer than one minor unit
 * reads as a fraction of one, which the field refuses.
 */
export function moneyNumber(currency: string, { locale = 'en-US', exponent }: { locale?: string; exponent?: number } = {}): NumberFormat {
    const places = exponent ?? currencyExponent(currency)
    const number = localeNumber(locale, { minimumFractionDigits: places, maximumFractionDigits: places })
    return {
        format: (minor) => number.format(toMajor(minor, places)).replace(/^-/, MINUS),
        parse: (text) => {
            const major = number.parse(text)
            return major === null ? null : toMinor(major, places)
        },
    }
}

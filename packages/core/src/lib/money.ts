/**
 * Sums of money as integer minor units of a currency (cents, øre, yen). The functions write a sum in
 * a locale, with the currency's own decimals, a true minus sign and the currency's symbol or code.
 * They also read a sum from typed text.
 */
import { localeNumber, movePoint, type NumberFormat } from './numbers'

/**
 * How a sum shows its currency: its symbol, a narrow symbol, its code, its name, or nothing. The
 * symbol is `$` or `kr`, or `NOK` where a locale has no symbol for it.
 */
export type MoneyDisplay = 'symbol' | 'narrowSymbol' | 'code' | 'name' | 'none'

/**
 * The sign of a sum: only a minus (`auto`), also a plus before a gain (`always`), or a plus before a
 * gain and no sign on zero (`exceptZero`).
 */
export type MoneySign = 'auto' | 'always' | 'exceptZero'

/** How to write a sum. */
export interface MoneyOptions {
    /** The locale, a BCP 47 tag. The default is `en-US`. */
    locale?: string
    /**
     * The number of digits after the decimal mark, which also sets the number of minor units in one
     * unit. The default is that of the currency (2 for NOK, 0 for JPY, 3 for KWD).
     */
    exponent?: number
    /** How the sum shows its currency. The default is its symbol. */
    display?: MoneyDisplay
    /** The sign of the sum. The default is only a minus. */
    sign?: MoneySign
    /** Writes a sum in full units without its decimals: `kr 50` and not `kr 50,00`. */
    trim?: boolean
}

/** The minus sign (U+2212) of a sum, in place of a hyphen. */
export const MINUS = '−'

const exponents = new Map<string, number>()

/**
 * The number of digits after the decimal mark for a currency, from ISO 4217 as in `Intl`: 2 for NOK
 * and USD, 0 for JPY, 3 for KWD.
 */
export function currencyExponent(currency: string): number {
    const code = currency.toUpperCase()
    let exponent = exponents.get(code)
    if (exponent === undefined) {
        exponent = new Intl.NumberFormat('en-US', { style: 'currency', currency: code }).resolvedOptions().maximumFractionDigits ?? 2
        exponents.set(code, exponent)
    }
    return exponent
}

/** Changes a sum in minor units into a number of full units: 7250 with exponent 2 is 72.5. */
export function toMajor(minor: number, exponent: number): number {
    return movePoint(minor, -exponent)
}

/**
 * Changes a number of full units into minor units, without rounding: 72.5 with exponent 2 is 7250.
 * 0.125 is 12.5, which is finer than one minor unit.
 */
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
 * Writes a sum in minor units in a locale (the default is `en-US`) with the decimals of its
 * currency. 7250 NOK is `NOK 72.50` in `en-US` and `72,50 kr` in `nb-NO`. -1500 USD is `−$15.00`,
 * with the minus sign (U+2212) where `Intl` writes a hyphen.
 */
export function formatMoney(minor: number, currency: string, options: MoneyOptions = {}): string {
    return partsOf(minor, currency, options)
        .map((part) => part.value)
        .join('')
}

/**
 * The mark of a currency in a locale, and whether it is before the number: `$` is before it in
 * `en-US`, and `kr` is after it in `nb-NO`.
 */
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
 * How a money field writes and reads a sum in minor units, without the mark of the currency. It uses
 * the marks and groups of a locale (the default is `en-US`) and the decimals of the currency:
 * `1,250.50` in `en-US` and `1 250,50` in `nb-NO`. It reads typed text without rounding. Thus text
 * finer than one minor unit gives a fraction of a unit, which the field refuses.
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

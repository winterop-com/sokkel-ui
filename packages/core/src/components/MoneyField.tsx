'use client'

import { currencyExponent, currencyMark, formatMoney, moneyNumber, toMajor, toMinor, type MoneyDisplay } from '../lib/money'
import { useLocale, useWords } from '../lib/words'
import { NumberField, NUMBER_FIELD_PART, type NumberFieldProps, type NumberFieldWords } from './NumberField'

export interface MoneyFieldProps extends Omit<NumberFieldProps, 'integer' | 'places' | 'prefix' | 'suffix' | 'format' | 'parse'> {
    /** The currency, an ISO 4217 code: `NOK`, `USD`, `JPY`. */
    currency: string
    /**
     * The number of digits after the decimal mark, which also sets the number of minor units in one
     * unit. The default is that of the currency (2 for NOK, 0 for JPY).
     */
    exponent?: number
    /** How the currency shows beside the number, before or after it as in the locale: its symbol (the default), its code, or nothing. */
    display?: Exclude<MoneyDisplay, 'name'>
    /** The locale that writes and reads the sum. The default is that of the `LocaleProvider`. */
    locale?: string
    /** How far the arrow keys and the stepper move the sum, in minor units. The default is one major unit (100 for NOK). */
    step?: number
}

/**
 * A sum of money that a person types. The value is an integer in minor units of its currency (øre,
 * cents, yen). `value`, `min`, `max` and `step` are all in minor units, so 7250 NOK shows as
 * `72.50`.
 *
 * The sum has the locale's marks and groups. Its number of decimals comes from the currency, or
 * from `exponent`. The currency's symbol or code is before or after it, as in the locale. The field
 * shows an issue for a sum with a fraction of a minor unit and does not accept it. The message for
 * a bound includes the currency. All other functions are those of `NumberField`: the stepper, the
 * arrow keys, scrub and the sizes.
 */
export function MoneyField({
    currency,
    exponent: given,
    display = 'symbol',
    locale: localeGiven,
    value,
    defaultValue,
    onValueChange,
    min,
    max,
    step,
    words: said,
    ...field
}: MoneyFieldProps) {
    const provided = useLocale()
    const locale = localeGiven ?? provided
    const exponent = given ?? currencyExponent(currency)
    const words = useWords(NUMBER_FIELD_PART, said)
    const number = moneyNumber(currency, { locale, exponent })
    const mark = currencyMark(currency, { locale, display })
    const major = (minor: number | null | undefined) => (minor === null || minor === undefined ? minor : toMajor(minor, exponent))
    const money = (minor: number) => formatMoney(minor, currency, { locale, exponent, display })
    const bounded: Partial<NumberFieldWords> = {
        ...words,
        under: () => words.under(money(min ?? 0)),
        over: () => words.over(money(max ?? 0)),
        use: (bound) => words.use(money(min !== undefined && bound === number.format(min) ? min : (max ?? 0))),
    }
    return (
        <NumberField
            {...field}
            places={exponent}
            value={major(value)}
            defaultValue={major(defaultValue)}
            onValueChange={
                onValueChange === undefined
                    ? undefined
                    : (next) => onValueChange(next === null ? null : Math.round(toMinor(next, exponent)))
            }
            min={major(min) ?? undefined}
            max={major(max) ?? undefined}
            step={toMajor(step ?? toMinor(1, exponent), exponent)}
            format={(amount) => number.format(toMinor(amount, exponent))}
            parse={(text) => {
                const minor = number.parse(text)
                return minor === null ? null : toMajor(minor, exponent)
            }}
            prefix={mark?.before === true ? mark.text : undefined}
            suffix={mark?.before === false ? mark.text : undefined}
            words={bounded}
        />
    )
}

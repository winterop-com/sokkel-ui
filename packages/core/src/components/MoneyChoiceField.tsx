'use client'

import { useState } from 'react'

import { formatMoney, type MoneyDisplay } from '../lib/money'
import { useLocale, useWords } from '../lib/words'
import { Field, type RequiredMark } from './Field'
import { MONEY_CHOICE_FIELD_PART } from './MoneyChoiceField.shared'
import { MoneyField } from './MoneyField'
import { Segmented, type SegmentedVariant } from './Segmented'

export { MONEY_CHOICE_FIELD_PART, MONEY_CHOICE_FIELD_WORDS } from './MoneyChoiceField.shared'

/** The words a money choice field says. */
export interface MoneyChoiceFieldWords {
    /** The choice that opens the field for a sum of one's own. */
    other: string
    /** The label of the field Other opens. */
    amount: string
}

export interface MoneyChoiceFieldProps {
    id: string
    label: string
    /** A short note beside the label. */
    hint?: string
    /** A sentence between the label and the choices: what the question asks. */
    description?: string
    /** A sentence under the field. */
    help?: string
    required?: boolean
    requiredMark?: RequiredMark
    /** The sums offered, in minor units of the currency: `[5000, 10000, 25000]`. */
    amounts: readonly number[]
    /** The currency, an ISO 4217 code. */
    currency: string
    /** The digits after the decimal mark: the currency's own when left out. */
    exponent?: number
    /** How the currency is named: its symbol by default. */
    display?: Exclude<MoneyDisplay, 'name'>
    /** The locale the sums are written in; the `LocaleProvider`'s by default. */
    locale?: string
    /** The sum chosen or typed, in minor units, held from outside with `onValueChange`; null for none. */
    value?: number | null
    /** The sum it starts with when `value` is not given; none by default, so nothing is chosen until a press. */
    defaultValue?: number | null
    /** Called with each sum chosen or typed that reads, and null when the typed sum is emptied. */
    onValueChange?: (value: number | null) => void
    /** The least sum that may be typed, in minor units. */
    min?: number
    /** The most that may be typed, in minor units. */
    max?: number
    /** How the choices are drawn; the segmented control's track by default. */
    variant?: SegmentedVariant
    disabled?: boolean
    /** The typed field's placeholder. */
    placeholder?: string
    className?: string
    words?: Partial<MoneyChoiceFieldWords>
}

/**
 * A sum of money chosen from a few, or typed: the sums offered as one segmented choice, whole sums
 * written without their decimals, and Other last, which opens a `MoneyField` under the choices with
 * the focus in it, its sum held to `min` and `max`. The value is in minor units, whichever way it was
 * given; nothing is chosen until a press unless a value is given, and a value that is none of the
 * sums offered opens Other with it.
 */
export function MoneyChoiceField({
    id,
    label,
    hint,
    description,
    help,
    required,
    requiredMark,
    amounts,
    currency,
    exponent,
    display,
    locale: localeGiven,
    value,
    defaultValue,
    onValueChange,
    min,
    max,
    variant,
    disabled,
    placeholder,
    className,
    words: said,
}: MoneyChoiceFieldProps) {
    const provided = useLocale()
    const locale = localeGiven ?? provided
    const words = useWords(MONEY_CHOICE_FIELD_PART, said)
    const [own, setOwn] = useState<number | null>(defaultValue ?? null)
    const current = value === undefined ? own : value
    const offered = (sum: number | null) => sum !== null && amounts.includes(sum)
    const [other, setOther] = useState(() => current !== null && !offered(current))
    const [pressed, setPressed] = useState(false)
    const change = (next: number | null) => {
        if (value === undefined) setOwn(next)
        if (!Object.is(next, current)) onValueChange?.(next)
    }
    const chosen = other ? 'other' : offered(current) ? String(current) : ''
    return (
        <div className={className}>
            <Field
                id={id}
                label={label}
                hint={hint}
                description={description}
                help={other ? undefined : help}
                required={required}
                requiredMark={requiredMark}
            >
                <Segmented
                    id={id}
                    label={label}
                    size="md"
                    fill
                    variant={variant}
                    disabled={disabled}
                    value={chosen}
                    options={[
                        ...amounts.map((sum) => ({
                            value: String(sum),
                            label: formatMoney(sum, currency, { locale, exponent, display, trim: true }),
                        })),
                        { value: 'other', label: words.other },
                    ]}
                    onValueChange={(next) => {
                        if (next === 'other') {
                            setOther(true)
                            setPressed(true)
                            return
                        }
                        setOther(false)
                        change(Number(next))
                    }}
                />
            </Field>
            {other && (
                <MoneyField
                    id={`${id}-other`}
                    label={words.amount}
                    help={help}
                    className="mt-3"
                    currency={currency}
                    exponent={exponent}
                    display={display}
                    locale={locale}
                    min={min}
                    max={max}
                    required={required}
                    disabled={disabled}
                    placeholder={placeholder}
                    autoFocus={pressed}
                    value={current}
                    onValueChange={change}
                />
            )}
        </div>
    )
}

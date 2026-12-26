'use client'

import { useState } from 'react'

import { formatMoney, type MoneyDisplay } from '../lib/money'
import { useLocale, useWords } from '../lib/words'
import { Field, type RequiredMark } from './Field'
import { MONEY_CHOICE_FIELD_PART } from './MoneyChoiceField.shared'
import { MoneyField } from './MoneyField'
import { Segmented, type SegmentedVariant } from './Segmented'

export { MONEY_CHOICE_FIELD_PART, MONEY_CHOICE_FIELD_WORDS } from './MoneyChoiceField.shared'

/** The words of a money choice field. */
export interface MoneyChoiceFieldWords {
    /** The choice that opens the field for a different sum. */
    other: string
    /** The label of the field that Other opens. */
    amount: string
}

export interface MoneyChoiceFieldProps {
    id: string
    label: string
    /** A short note beside the label. */
    hint?: string
    /** A sentence between the label and the choices that explains the question. */
    description?: string
    /** A sentence under the field. */
    help?: string
    required?: boolean
    requiredMark?: RequiredMark
    /** The sums to choose from, in minor units of the currency: `[5000, 10000, 25000]`. */
    amounts: readonly number[]
    /** The currency, an ISO 4217 code. */
    currency: string
    /** The number of digits after the decimal mark. The default is that of the currency. */
    exponent?: number
    /** How the currency shows. The default is its symbol. */
    display?: Exclude<MoneyDisplay, 'name'>
    /** The locale for the format of the sums. The default is that of the `LocaleProvider`. */
    locale?: string
    /** The chosen or typed sum, in minor units, when the app controls it with `onValueChange`. Null is no sum. */
    value?: number | null
    /** The sum at the start when `value` is not given. The default is none, so that nothing is chosen until a press. */
    defaultValue?: number | null
    /** Called with each chosen sum, and with each typed sum that the field can read. It gets null when the typed field is empty. */
    onValueChange?: (value: number | null) => void
    /** The lowest sum that a person can type, in minor units. */
    min?: number
    /** The highest sum that a person can type, in minor units. */
    max?: number
    /** The look of the choices. The default is the track of the segmented control. */
    variant?: SegmentedVariant
    disabled?: boolean
    /** The placeholder of the field for a typed sum. */
    placeholder?: string
    className?: string
    words?: Partial<MoneyChoiceFieldWords>
}

/**
 * A sum of money that a person chooses from a few sums, or types. The sums are one segmented
 * choice, and those without a fraction show no decimals. The last choice is Other. It opens a
 * `MoneyField` under the choices, which gets the focus and applies `min` and `max`.
 *
 * The value is always in minor units. Without a given value, nothing is chosen until a press. A
 * value that is not one of the sums opens Other with that value.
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

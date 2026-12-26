'use client'

import { Minus, Plus } from 'lucide-react'

import { useWords } from '../lib/words'
import { readNumber, stepNumber, withinPlaces, writeNumber } from '../lib/numbers'
import { TypedField, type EntryFieldProps } from './entry'
import { FRAME_BUTTON, type FieldSize } from './entry.shared'
import { type FieldWords } from './Field'
import { NUMBER_FIELD_PART } from './NumberField.shared'

export { NUMBER_FIELD_MESSAGES, NUMBER_FIELD_PART, NUMBER_FIELD_WORDS } from './NumberField.shared'

export type { EntryFieldProps } from './entry'

/** The words of a number field. Each bound is written in the field's own number format. */
export interface NumberFieldWords extends FieldWords {
    /** The text when the typed text is not a number. */
    unreadable: string
    /** The text when a person types a fraction in a field for integers. */
    whole: string
    /** The text when a number has more decimals than the field's `places`. */
    places: (count: number) => string
    /** The text that shows how to write a number, from a correct sample. */
    example: (sample: string) => string
    /** The text for a number below `min`. */
    under: (min: string) => string
    /** The text for a number above `max`. */
    over: (max: string) => string
    /** The action that sets the value to the bound that the number is outside. */
    use: (bound: string) => string
    /** The button that increases the value by one step. */
    increase: string
    /** The button that decreases the value by one step. */
    decrease: string
}

export interface NumberFieldProps extends EntryFieldProps<number> {
    /** How far the arrow keys and the stepper move the value. The steps are on a grid from `min`, or from 0. */
    step?: number
    /** Permits only integers. The field shows an issue for a typed fraction and does not accept it. */
    integer?: boolean
    /**
     * The maximum number of decimals, such as 2 for a sum of money. The field shows an issue for a
     * number with more decimals and does not accept it. `0` is the same as `integer`.
     */
    places?: number
    /** Buttons at the input's end that decrease and increase the value. */
    stepper?: boolean
    /** Text before the number, such as a currency: `$`. */
    prefix?: string
    /** Text after the number, such as its unit: `ms`, `%`, `kr`. */
    suffix?: string
    /** Writes the value in the input. The default is plain digits with a point. `localeNumber` gives the format of a locale. */
    format?: (value: number) => string
    /** Reads the typed text, or returns null for text that is not a number. It must read the output of `format`. */
    parse?: (text: string) => number | null
    /**
     * Lets a person drag the label sideways to change the number, within `min` and `max`. Each
     * pixel is one `step`, or a tenth of a step with Shift. With `bare` in a `PropertyRow`, the
     * row's label is the handle.
     */
    scrub?: boolean
    /** The height and text size of the frame: `md` in a form, `sm` and `xs` in a dense row, such as a row of an inspector. */
    size?: FieldSize
    words?: Partial<NumberFieldWords>
}

/**
 * A number that a person types, in one format, with its unit before or after it. `parse` reads the
 * typed text, and `format` writes it again when the person leaves the field. If the text is not a
 * number, the value is null and the field shows an issue. This is also the case for a fraction in
 * an `integer` field, and for more decimals than `places`. The field keeps a number outside `min`
 * and `max`, and shows an issue with an action that sets it to the bound.
 *
 * The up and down arrow keys move the value by `step`. With Shift, or with Page Up and Page Down,
 * they move it by ten steps. The value stays within the bounds. `stepper` adds buttons that do the
 * same and keep the focus in the input.
 *
 * `scrub` makes the label a handle, as for the numbers of an inspector. A sideways drag moves the
 * value by one step for each pixel, or by a tenth of a step with Shift. `size` makes the field
 * small for a dense row.
 */
export function NumberField({
    step = 1,
    integer: wholeOnly = false,
    places,
    stepper = false,
    format = writeNumber,
    parse = readNumber,
    scrub = false,
    size = 'md',
    words: said,
    ...field
}: NumberFieldProps) {
    const words = useWords(NUMBER_FIELD_PART, said)
    const { min, max } = field
    const integer = wholeOnly || places === 0
    const fits = (number: number) => (integer ? Number.isInteger(number) : places === undefined || withinPlaces(number, places))
    const by = (entry: { value: number | null; set: (value: number) => void }, steps: number) =>
        entry.set(stepNumber(entry.value, steps, { step, min, max }))
    return (
        <TypedField
            inputMode={integer && (min ?? 0) >= 0 ? 'numeric' : 'decimal'}
            {...field}
            size={size}
            scrub={scrub ? { step } : undefined}
            read={(text) => {
                const number = parse(text)
                return number === null || !fits(number) ? null : number
            }}
            write={format}
            before={(value, other) => value < other}
            unreadable={(text) => ({
                tone: 'critical',
                text: parse(text) === null ? words.unreadable : integer ? words.whole : words.places(places ?? 0),
                detail: words.example(format(integer ? 1250 : 1250.5)),
            })}
            bounds={words}
            fieldWords={words}
            onKeyDown={(event, entry) => {
                const steps = { ArrowUp: 1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[event.key]
                if (steps === undefined) return
                event.preventDefault()
                by(entry, event.shiftKey ? steps * 10 : steps)
            }}
            end={(entry) =>
                stepper && (
                    <>
                        {[
                            {
                                steps: -1,
                                label: words.decrease,
                                Icon: Minus,
                                stop: min !== undefined && entry.value !== null && entry.value <= min,
                            },
                            {
                                steps: 1,
                                label: words.increase,
                                Icon: Plus,
                                stop: max !== undefined && entry.value !== null && entry.value >= max,
                            },
                        ].map(({ steps, label, Icon, stop }) => (
                            <button
                                key={label}
                                type="button"
                                tabIndex={-1}
                                aria-label={label}
                                title={label}
                                disabled={stop}
                                className={FRAME_BUTTON}
                                onPointerDown={(event) => event.preventDefault()}
                                onClick={() => by(entry, steps)}
                            >
                                <Icon className="size-3.5" aria-hidden />
                            </button>
                        ))}
                    </>
                )
            }
        />
    )
}

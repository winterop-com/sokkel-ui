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

/** The words a number field says; each bound is written as the field writes a number. */
export interface NumberFieldWords extends FieldWords {
    /** Said when what is typed is not a number. */
    unreadable: string
    /** Said when a field of whole numbers is given a fraction. */
    whole: string
    /** Said when a number has more decimals than the field's `places`. */
    places: (count: number) => string
    /** How a number is written, from one written that way. */
    example: (sample: string) => string
    /** Said of a number under `min`. */
    under: (min: string) => string
    /** Said of a number over `max`. */
    over: (max: string) => string
    /** The action that puts in the bound a number passed. */
    use: (bound: string) => string
    /** The button that steps the value up. */
    increase: string
    /** The button that steps the value down. */
    decrease: string
}

export interface NumberFieldProps extends EntryFieldProps<number> {
    /** How far the arrow keys and the stepper move the value; steps fall on a grid from `min`, or from 0. */
    step?: number
    /** Only whole numbers: a fraction typed is said and not taken. */
    integer?: boolean
    /** The most decimals a number takes, such as 2 for a sum of money: one typed with more is said and not taken. `0` is `integer`. */
    places?: number
    /** Buttons at the input's end that step the value down and up. */
    stepper?: boolean
    /** Text before the number, such as a currency: `$`. */
    prefix?: string
    /** Text after the number, such as its unit: `ms`, `%`, `kr`. */
    suffix?: string
    /** Writes the value in the input; plain digits with a point by default. `localeNumber` gives a locale's. */
    format?: (value: number) => string
    /** Reads what is typed, or gives null for text that is not a number; it reads what `format` writes. */
    parse?: (text: string) => number | null
    /**
     * Dragging the label sideways changes the number: a `step` a pixel, a tenth of one with Shift,
     * kept within `min` and `max`. Drawn `bare` in a `PropertyRow`, the row's label is the handle.
     */
    scrub?: boolean
    /** The frame's height and text: `md` in a form, `sm` and `xs` in a dense row such as an inspector's. */
    size?: FieldSize
    words?: Partial<NumberFieldWords>
}

/**
 * A number typed in, written in one format, with its unit before or after it. What is typed is
 * read by `parse` and written again by `format` once the field is left; text that is not a number
 * (or a fraction in an `integer` field, or more decimals than `places`) keeps the value as it was and
 * is said. A number outside
 * `min` and `max` is kept and said, with an action that puts in the bound.
 *
 * The up and down arrows step the value by `step`, ten steps with Shift or Page Up and Page Down,
 * kept within the bounds; `stepper` adds buttons that do the same, which keep the focus in the
 * input. `scrub` makes the label a handle: a drag sideways moves the value a step a pixel, a tenth
 * of a step with Shift, as an inspector's numbers move. `size` draws it small for a dense row.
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

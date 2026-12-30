/**
 * Functions for the numbers in a field: they write a number, read it from text, and step it up and
 * down by a fixed amount inside bounds.
 */

/** How a number field writes its value and reads typed text. `parse` returns null for text that is not a number. */
export interface NumberFormat {
    format: (value: number) => string
    parse: (text: string) => number | null
}

/** A plain number: digits with an optional sign, a point before the decimals and an exponent. */
export const NUMBER_PATTERN = /^[+-]?(\d+(\.\d*)?|\.\d+)(e[+-]?\d+)?$/i

/**
 * Reads the number in `text`, or returns null when it is not a finite number. The text is digits
 * with an optional sign, a point before the decimals and an optional exponent (`1e-7`), as
 * `writeNumber` writes them. The function drops spaces and underscores between the digits, and
 * reads the minus sign (−) as a hyphen.
 */
export function readNumber(text: string): number | null {
    const typed = text.replace(/[\s_]/g, '').replace(/^−/, '-')
    if (!NUMBER_PATTERN.test(typed)) return null
    const value = Number(typed)
    return Number.isFinite(value) ? value : null
}

/** Writes a number in a plain form, with a point before its decimals and without groups of digits. */
export function writeNumber(value: number): string {
    return String(value)
}

/**
 * Writes a count or a place for an English default word. A number has grouped thousands, as in the
 * ICU messages of the catalogs ("1,200"). A string stays as it is.
 */
export function writeCount(value: number | string): string {
    return typeof value === 'number' ? value.toLocaleString('en-US') : value
}

/** The plain format: `writeNumber` and `readNumber`. */
export const PLAIN_NUMBER: NumberFormat = { format: writeNumber, parse: readNumber }

/** Marks a locale writes around a number to keep its direction, which reading drops. */
const DIRECTION_MARKS = /[\u061c\u200e\u200f]/g

/**
 * Writes and reads a number in the form of a locale, with its decimal mark, its digit groups and
 * its digits: `3 600,5` in `nb-NO`.
 *
 * To read a number, the function uses the decimal mark of the locale. It drops the group marks when
 * they are between complete groups of digits. Thus in `de-DE`, `1.250,5` and `1250,5` give 1250.5,
 * and `3.5` gives no number. For a locale that groups digits with a space, it also reads a plain
 * space. It reads the digits of the locale (`١٢٫٥` in `ar-EG`) and also 0 to 9.
 */
export function localeNumber(locale: string, options: Intl.NumberFormatOptions = {}): NumberFormat {
    const writer = new Intl.NumberFormat(locale, { maximumFractionDigits: 20, ...options })
    const { numberingSystem } = writer.resolvedOptions()
    const marks = new Intl.NumberFormat(locale, { numberingSystem, useGrouping: true }).formatToParts(-12345.6)
    const mark = (type: string, fallback: string) => marks.find((part) => part.type === type)?.value ?? fallback
    const [group, decimal, minus] = [mark('group', ','), mark('decimal', '.'), mark('minusSign', '-')]
    const digitWriter = new Intl.NumberFormat(locale, { numberingSystem, useGrouping: false })
    const digits = new Map(Array.from({ length: 10 }, (_, digit) => [digitWriter.format(digit), String(digit)]))
    const spaced = /^\s$/.test(group)
    return {
        format: (value) => writer.format(value),
        parse: (text) => {
            let plain = [...text.replace(DIRECTION_MARKS, '').trim()].map((char) => digits.get(char) ?? char).join('')
            plain = plain.replace(minus, '-').replace(/^−/, '-')
            if (spaced) plain = plain.replace(/\s+/g, group)
            const [whole = '', fraction, ...rest] = plain.split(decimal)
            if (rest.length > 0) return null
            if (whole.includes(group)) {
                const groupAt = group.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
                if (!new RegExp(`^[+-]?\\d{1,3}(${groupAt}\\d{2,3})*${groupAt}\\d{3}$`).test(whole)) return null
            }
            const read = whole.split(group).join('') + (fraction === undefined ? '' : `.${fraction}`)
            return readNumber(read)
        },
    }
}

/** How many decimals a number has. A small number is written with an exponent: `1e-7` has seven. `toFixed` takes 100 at most. */
function decimals(value: number): number {
    const [digits, power = '0'] = String(value).split('e')
    const point = digits.indexOf('.')
    const written = point < 0 ? 0 : digits.length - point - 1
    return Math.min(100, Math.max(0, written - Number(power)))
}

/**
 * Moves the point of a number `places` to the right, or to the left when negative. It uses the
 * written form, so 1.005 moved 2 is 100.5 and not 100.49999. Use it to change full units into minor
 * units and back.
 */
export function movePoint(value: number, places: number): number {
    if (places === 0 || !Number.isFinite(value)) return value
    const [digits, power = '0'] = String(value).split('e')
    return Number(`${digits}e${String(Number(power) + places)}`)
}

/** Whether a number has a maximum of `places` decimals. */
export function withinPlaces(value: number, places: number): boolean {
    return Number.isInteger(movePoint(value, places))
}

/** Keeps a number between `min` and `max`. Each of the two is optional. */
export function clampNumber(value: number, min?: number, max?: number): number {
    return Math.min(max ?? Infinity, Math.max(min ?? -Infinity, value))
}

/**
 * The number that is `by` steps of `step` from `value`, inside the bounds. The grid of steps starts
 * at `min` (or 0). A value between two steps moves to the next step in that direction. With a step
 * of five, 7 goes up to 10 and down to 5. Without a value, the start is 0, inside the bounds.
 */
export function stepNumber(
    value: number | null,
    by: number,
    { step = 1, min, max }: { step?: number; min?: number; max?: number } = {},
): number {
    if (value === null) return clampNumber(0, min, max)
    const origin = min ?? 0
    const at = (value - origin) / step
    const near = Math.round(at)
    const steps = Math.abs(at - near) < 1e-9 ? near + by : by > 0 ? Math.floor(at) + by : Math.ceil(at) + by
    const places = Math.max(decimals(step), decimals(origin))
    return clampNumber(Number((origin + steps * step).toFixed(places)), min, max)
}

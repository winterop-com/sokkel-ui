'use client'

import { useState } from 'react'

import { useScrub } from '../hooks/use-scrub'
import { SCRUB_HANDLE } from '../hooks/use-scrub.shared'
import { cn } from '../lib/cn'
import { useWords } from '../lib/words'
import { type FieldSize } from './entry.shared'
import { NumberField } from './NumberField'
import { AXIS_TAG, VECTOR_COLUMNS, VECTOR_FIELD_PART } from './VectorField.shared'

export { AXIS_TAG, VECTOR_FIELD_PART, VECTOR_FIELD_WORDS } from './VectorField.shared'

export type { FieldSize } from './entry.shared'

/** One axis of a vector. */
export type VectorAxis = 'x' | 'y' | 'z' | 'w'

/** The axes of a vector: two, three or four. */
export type VectorAxes = 'xy' | 'xyz' | 'xyzw'

/** The words of a vector field: the name of each axis, which is the name of its number field. */
export type VectorFieldWords = Record<VectorAxis, string>

export interface VectorFieldProps {
    /** The id of the input of the first axis, to which `htmlFor` of a `PropertyRow` can refer. The others add `-y`, `-z` and `-w`. */
    id: string
    /** The name of the vector. A screen reader reads it as the name of the group and before each axis. */
    label: string
    /** One number for each axis, when the app controls them with `onValueChange`. */
    value?: readonly number[]
    /** The numbers at the start, when there is no `value`. The default is zeros. */
    defaultValue?: readonly number[]
    /** Called with the numbers of all axes each time one changes. */
    onValueChange?: (value: number[]) => void
    axes?: VectorAxes
    /** The change of an axis for each press of an arrow key, and for each pixel of a drag on its tag. With Shift, it is a tenth of this. */
    step?: number
    /** The number of decimals of each number. By default, a number stays as the user typed it. */
    precision?: number
    /** The height and text of the fields: `md` in a form, `sm` and `xs` in a dense row such as in an inspector. */
    size?: FieldSize
    disabled?: boolean
    readOnly?: boolean
    words?: Partial<VectorFieldWords>
    className?: string
}

/**
 * Two, three or four numbers in one row, as for a position, a rotation or a scale in the inspector of
 * a 3D tool. Each axis is a number field with a tag before it in the color of the axis (X red, Y
 * green, Z blue, W violet).
 *
 * A sideways drag on a tag changes that axis by one `step` for each pixel, and by a tenth of it with
 * Shift. The arrow keys change the focused axis by one step. If the user empties an axis, it keeps
 * its number, and shows it again after the user leaves the field.
 *
 * On a phone, the axes wrap, so that each one has space for its number and a tag that is wide enough
 * to drag. Two axes stay side by side, three are one below the other, and four are in two rows of
 * two.
 */
export function VectorField({
    id,
    label,
    value,
    defaultValue,
    onValueChange,
    axes = 'xyz',
    step = 0.1,
    precision,
    size = 'md',
    disabled = false,
    readOnly = false,
    words: said,
    className,
}: VectorFieldProps) {
    const words = useWords(VECTOR_FIELD_PART, said)
    const names = [...axes] as VectorAxis[]
    const [own, setOwn] = useState<readonly number[]>(() => defaultValue ?? names.map(() => 0))
    const current = names.map((_, at) => (value ?? own)[at] ?? 0)
    const change = (at: number, next: number) => {
        const vector = current.map((number, index) => (index === at ? next : number))
        if (value === undefined) setOwn(vector)
        onValueChange?.(vector)
    }
    return (
        <div
            role="group"
            aria-label={label}
            data-slot="vector-field"
            className={cn('grid w-full min-w-0 gap-1', VECTOR_COLUMNS[axes], className)}
        >
            {names.map((axis, at) => (
                <VectorAxisField
                    key={axis}
                    id={at === 0 ? id : `${id}-${axis}`}
                    label={`${label} ${words[axis]}`}
                    axis={axis}
                    name={words[axis]}
                    value={current[at]}
                    onValueChange={(next) => change(at, next)}
                    step={step}
                    precision={precision}
                    size={size}
                    disabled={disabled}
                    readOnly={readOnly}
                />
            ))}
        </div>
    )
}

/** One axis: its tag, which scrubs it, and its number. */
function VectorAxisField({
    id,
    label,
    axis,
    name,
    value,
    onValueChange,
    step,
    precision,
    size,
    disabled,
    readOnly,
}: {
    id: string
    label: string
    axis: VectorAxis
    name: string
    value: number
    onValueChange: (value: number) => void
    step: number
    precision?: number
    size: FieldSize
    disabled: boolean
    readOnly: boolean
}) {
    const handle = useScrub({ value, step, onScrub: onValueChange, disabled: disabled || readOnly })
    // Emptied, the field keeps the number; drawn afresh once left, it writes it again.
    const [emptied, setEmptied] = useState(0)
    const [empty, setEmpty] = useState(false)
    return (
        <div className="flex min-w-0">
            <span
                aria-hidden
                data-slot="vector-axis"
                data-axis={axis}
                {...handle}
                className={cn(
                    'flex w-4 shrink-0 items-center justify-center rounded-s-control font-mono text-2xs font-semibold text-on-fill max-md:w-7',
                    AXIS_TAG[axis],
                    handle !== undefined && SCRUB_HANDLE,
                    disabled && 'opacity-disabled',
                )}
            >
                {name}
            </span>
            <NumberField
                key={emptied}
                id={id}
                label={label}
                bare
                size={size}
                value={value}
                onValueChange={(next) => {
                    setEmpty(next === null)
                    if (next !== null) onValueChange(next)
                }}
                onBlur={() => {
                    if (!empty) return
                    setEmpty(false)
                    setEmptied((count) => count + 1)
                }}
                step={step}
                format={precision === undefined ? undefined : (number) => number.toFixed(precision)}
                disabled={disabled}
                readOnly={readOnly}
                className="rounded-s-none border-s-0"
            />
        </div>
    )
}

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

/** The axes a vector has: two, three or four. */
export type VectorAxes = 'xy' | 'xyz' | 'xyzw'

/** The words a vector field says: each axis's name, which names its number. */
export type VectorFieldWords = Record<VectorAxis, string>

export interface VectorFieldProps {
    /** The first axis's input id, which a `PropertyRow`'s `htmlFor` names; the others add `-y`, `-z` and `-w`. */
    id: string
    /** What the vector is, said to a screen reader as the group's name and before each axis. */
    label: string
    /** One number for each axis, held from outside with `onValueChange`. */
    value?: readonly number[]
    /** The numbers it starts with when `value` is not given; zeros by default. */
    defaultValue?: readonly number[]
    /** Called with every axis's number each time one changes. */
    onValueChange?: (value: number[]) => void
    axes?: VectorAxes
    /** How far an arrow key moves an axis, and a drag on its tag a pixel; a tenth with Shift. */
    step?: number
    /** How many decimals each number is written with; as typed when not given. */
    precision?: number
    /** The fields' height and text: `md` in a form, `sm` and `xs` in a dense row such as an inspector's. */
    size?: FieldSize
    disabled?: boolean
    readOnly?: boolean
    words?: Partial<VectorFieldWords>
    className?: string
}

/**
 * Two, three or four numbers in one row, as a 3D tool's inspector writes a position, a rotation or
 * a scale: each axis a number field with a tag before it in the axis's color (X red, Y green, Z blue,
 * W violet). A drag sideways on a tag scrubs that axis, a `step` a pixel and a tenth of one with
 * Shift; the arrow keys step the focused axis. An axis emptied keeps its number, and shows it again
 * once left.
 *
 * On a phone the axes wrap so each has room for its number and a tag wide enough to drag: two axes
 * stay side by side, three stand one under another, and four stand two by two.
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

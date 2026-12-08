'use client'

import { cn } from '../lib/cn'
import { clampNumber } from '../lib/numbers'
import { type FieldSize } from './entry.shared'
import { NumberField } from './NumberField'
import { Slider } from './ui/slider'

export type { FieldSize } from './entry.shared'

export interface SliderFieldProps {
    id: string
    /** The setting's name: shown above the slider, or only said to a screen reader when `inline`. */
    label: string
    value: number
    onValueChange: (value: number) => void
    min?: number
    max: number
    step?: number
    /** Written after the value: `ms`, `px`. */
    unit?: string
    /** How the value is written, such as to one decimal. */
    format?: (value: number) => string
    /** A sentence under the slider. */
    help?: string
    inline?: boolean
    /**
     * The value is a number box that can be typed in, beside the slider, instead of figures: what is
     * typed moves the slider, a number past a bound taken as the bound. `format` then writes a plain
     * number, which the box reads back.
     */
    editable?: boolean
    /** The number box's size with `editable`: `md` in a form, `sm` and `xs` in a dense row such as an inspector's. */
    size?: FieldSize
    className?: string
}

/**
 * A number chosen on a slider, its value written out in figures so the setting reads without
 * dragging. By default the name and the value sit on a line above the slider, with an optional help
 * line under it. `inline` drops the name, which a settings row already says, and writes the value
 * beside the slider instead, the slider filling the rest of its container's width. `editable` makes
 * the value a number box to type in, as an inspector's rows have.
 */
export function SliderField({
    id,
    label,
    value,
    onValueChange,
    min = 0,
    max,
    step = 1,
    unit,
    format = (number) => String(number),
    help,
    inline = false,
    editable = false,
    size = 'md',
    className,
}: SliderFieldProps) {
    const written = editable ? (
        <NumberField
            id={`${id}-value`}
            label={label}
            bare
            size={size}
            value={value}
            onValueChange={(next) => {
                if (next !== null) onValueChange(clampNumber(next, min, max))
            }}
            min={min}
            max={max}
            step={step}
            suffix={unit}
            format={format}
            className={cn('shrink-0', size === 'md' ? 'w-24' : 'w-16')}
        />
    ) : (
        <span className={cn('font-mono text-xs text-muted-foreground tabular-nums', inline && 'w-16 shrink-0 text-right')}>
            {unit === undefined ? format(value) : `${format(value)} ${unit}`}
        </span>
    )
    const slider = (
        <Slider
            id={id}
            aria-label={label}
            aria-describedby={help === undefined ? undefined : `${id}-help`}
            min={min}
            max={max}
            step={step}
            value={[value]}
            onValueChange={(next) => onValueChange(Array.isArray(next) ? next[0] : (next as number))}
        />
    )
    if (inline)
        return (
            <div data-slot="slider-field" className={cn('flex w-full min-w-0 items-center', editable ? 'gap-2' : 'gap-3', className)}>
                <div className="flex min-w-20 flex-1 items-center">{slider}</div>
                {written}
            </div>
        )
    return (
        <div data-slot="slider-field" className={cn('flex min-w-0 flex-col gap-2', className)}>
            <div className={cn('flex justify-between gap-3', editable ? 'items-center' : 'items-baseline')}>
                <label htmlFor={id} className="text-sm font-medium">
                    {label}
                </label>
                {written}
            </div>
            {slider}
            {help !== undefined && (
                <p id={`${id}-help`} className="text-xs text-muted-foreground">
                    {help}
                </p>
            )}
        </div>
    )
}

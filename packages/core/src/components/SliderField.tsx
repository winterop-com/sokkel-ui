'use client'

import { cn } from '../lib/cn'
import { clampNumber } from '../lib/numbers'
import { type FieldSize } from './entry.shared'
import { NumberField } from './NumberField'
import { Slider } from './ui/slider'

export type { FieldSize } from './entry.shared'

export interface SliderFieldProps {
    id: string
    /** The name of the setting. It shows above the slider. With `inline`, only a screen reader reads it. */
    label: string
    value: number
    onValueChange: (value: number) => void
    min?: number
    max: number
    step?: number
    /** The unit after the value: `ms`, `px`. */
    unit?: string
    /** The format of the value, such as with one decimal. */
    format?: (value: number) => string
    /** A sentence under the slider. */
    help?: string
    inline?: boolean
    /**
     * Shows the value in a number box beside the slider, in which the user can type. The typed
     * number moves the slider, and a number outside a limit becomes that limit. `format` must then
     * give a plain number, because the box reads it back.
     */
    editable?: boolean
    /** The size of the number box with `editable`: `md` in a form, `sm` and `xs` in a dense row such as in an inspector. */
    size?: FieldSize
    className?: string
}

/**
 * A number that the user selects on a slider. The value shows as text, so that the user can read the
 * setting without a drag. By default, the name and the value are on a line above the slider, with an
 * optional help line under it. `inline` leaves out the name, which a settings row already shows. It
 * puts the value beside the slider, which fills the remaining width of its container. `editable`
 * makes the value a number box, as in the rows of an inspector.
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

'use client'

import { Radio as RadioPrimitive } from '@base-ui/react/radio'
import { RadioGroup as RadioGroupPrimitive } from '@base-ui/react/radio-group'
import { useState, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import { SWATCH_PICKER_SIZES, type SwatchPickerSize } from './SwatchPicker.shared'

export { SWATCH_PICKER_SIZES, type SwatchPickerSize } from './SwatchPicker.shared'

/** One picture to choose. */
export interface SwatchOption {
    value: string
    label: string
    /** The picture: an image's address (a URL or a data URI), or a node drawn in the tile's picture box. */
    image: string | ReactNode
}

export interface SwatchPickerProps {
    /** The value of the chosen picture, held from outside with `onValueChange`. */
    value?: string
    defaultValue?: string
    onValueChange?: (value: string) => void
    options: readonly SwatchOption[]
    /** How wide a tile is at least: `sm` 64, `md` 88 and `lg` 128 pixels, the row's rest shared evenly. */
    size?: SwatchPickerSize
    /** What the choice is called, for a screen reader. */
    label?: string
    disabled?: boolean
    className?: string
}

/**
 * One of a few pictures to choose, such as a sky, a basemap or a backdrop: a tile each, its picture
 * over its name, as many to a row as the box holds. The chosen picture is ringed in the primary
 * color and its name in the foreground.
 *
 * It is a radio group: the arrow keys move between the tiles and choose, and Tab enters at the
 * chosen one. Left to itself it holds the choice from `defaultValue`; `value` with `onValueChange`
 * holds it from outside.
 */
export function SwatchPicker({
    value,
    defaultValue,
    onValueChange,
    options,
    size = 'md',
    label,
    disabled = false,
    className,
}: SwatchPickerProps) {
    const [own, setOwn] = useState(defaultValue)
    const chosen = value ?? own
    const look = SWATCH_PICKER_SIZES[size]
    return (
        <RadioGroupPrimitive
            data-slot="swatch-picker"
            aria-label={label}
            value={chosen ?? null}
            disabled={disabled}
            onValueChange={(next) => {
                if (value === undefined) setOwn(next as string)
                onValueChange?.(next as string)
            }}
            className={cn('grid gap-1.5', look.grid, disabled && 'opacity-disabled', className)}
        >
            {options.map((option) => {
                const on = option.value === chosen
                return (
                    <RadioPrimitive.Root
                        key={option.value}
                        value={option.value}
                        data-slot="swatch"
                        className={cn(
                            'flex min-w-0 cursor-pointer flex-col gap-1 rounded-md p-1 text-left outline-none hover:bg-hover focus-visible:ring-focus focus-visible:ring-ring data-disabled:cursor-not-allowed',
                            look.text,
                            on ? 'font-medium text-foreground' : 'text-muted-foreground',
                        )}
                    >
                        <span
                            className={cn(
                                'block aspect-[4/3] w-full overflow-hidden rounded-mini',
                                on ? 'ring-2 ring-primary' : 'ring-1 ring-foreground/15',
                            )}
                        >
                            {typeof option.image === 'string' ? (
                                <img src={option.image} alt="" draggable={false} className="block size-full object-cover" />
                            ) : (
                                option.image
                            )}
                        </span>
                        <span className="truncate">{option.label}</span>
                    </RadioPrimitive.Root>
                )
            })}
        </RadioGroupPrimitive>
    )
}

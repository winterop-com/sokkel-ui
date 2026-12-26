'use client'

import { Radio as RadioPrimitive } from '@base-ui/react/radio'
import { RadioGroup as RadioGroupPrimitive } from '@base-ui/react/radio-group'
import { useState, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import { SWATCH_PICKER_SIZES, type SwatchPickerSize } from './SwatchPicker.shared'

export { SWATCH_PICKER_SIZES, type SwatchPickerSize } from './SwatchPicker.shared'

/** One picture to select. */
export interface SwatchOption {
    value: string
    label: string
    /** The picture: the address of an image (a URL or a data URI), or a node in the picture box of the tile. */
    image: string | ReactNode
}

export interface SwatchPickerProps {
    /** The value of the selected picture, when the app controls it with `onValueChange`. */
    value?: string
    defaultValue?: string
    onValueChange?: (value: string) => void
    options: readonly SwatchOption[]
    /**
     * The minimum width of a tile: `sm` is 64, `md` is 88 and `lg` is 128 pixels. The tiles share
     * the remaining space of the row equally.
     */
    size?: SwatchPickerSize
    /** The name of the choice for a screen reader. */
    label?: string
    disabled?: boolean
    className?: string
}

/**
 * A choice of one from a few pictures, such as a sky, a basemap or a backdrop. Each one is a tile
 * with its picture above its name, and a row has as many as fit the box. The selected picture has a
 * ring in the primary color, and its name has the foreground color.
 *
 * It is a radio group. The arrow keys move between the tiles and select one, and Tab goes to the
 * selected one. By default, it keeps the choice itself, and starts at `defaultValue`. The app can
 * control it with `value` and `onValueChange`.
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

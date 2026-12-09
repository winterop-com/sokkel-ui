'use client'

import { useState, type CSSProperties, type ReactNode } from 'react'

import { SCRUB_HANDLE } from '../hooks/use-scrub.shared'
import { type ScrubHandleProps } from '../hooks/use-scrub'
import { cn } from '../lib/cn'
import { PropertyRowScrub } from './property-row-scrub'
import { PROPERTY_LABEL_WIDTH } from './PropertyRow.shared'

export { PROPERTY_LABEL_WIDTH } from './PropertyRow.shared'

export interface PropertyGroupProps {
    /** The width of every row's label column, in steps of the spacing scale: 24 (6rem) by default. */
    labelWidth?: number
    children: ReactNode
    className?: string
}

/**
 * Property rows stacked close, as in an inspector's section, every label column the same width so
 * every control starts at the same line. The width is a CSS variable the rows read, so a row nested
 * anywhere inside the group takes it.
 */
export function PropertyGroup({ labelWidth = PROPERTY_LABEL_WIDTH, children, className }: PropertyGroupProps) {
    return (
        <div
            data-slot="property-group"
            className={cn('grid min-w-0 gap-1', className)}
            style={{ '--property-label': `calc(var(--spacing) * ${String(labelWidth)})` } as CSSProperties}
        >
            {children}
        </div>
    )
}

export interface PropertyRowProps {
    /** The property's name, in the label column. */
    label: ReactNode
    /** The control's id, which the label names; without it the label is text beside a group of controls. */
    htmlFor?: string
    /** The row's height: `sm` a small control's, `xs` an extra small one's. */
    size?: 'xs' | 'sm'
    /** The control, which fills the rest of the row. */
    children: ReactNode
    className?: string
}

/**
 * A compact row of an inspector: the property's name in a label column of a fixed width that its
 * `PropertyGroup` sets (6rem alone), never wrapping and cut short with an ellipsis, and its control
 * filling the rest. A `NumberField` with `scrub` drawn `bare` in it hands the row its handle, so a
 * drag sideways on the label changes the number. On a phone a `sm` row's label is a finger tall and
 * its control is centered in a column at least as tall, so a one-line control (a switch, a number, a
 * select) sits on the label's line, and a taller one (a vector's stacked axes, a text area) keeps the
 * label beside its first line.
 */
export function PropertyRow({ label, htmlFor, size = 'sm', children, className }: PropertyRowProps) {
    const [scrub, setScrub] = useState<ScrubHandleProps>()
    const Label = htmlFor === undefined ? 'span' : 'label'
    return (
        <div
            data-slot="property-row"
            data-size={size}
            className={cn(
                'grid min-w-0 grid-cols-[var(--property-label,calc(var(--spacing)*24))_minmax(0,1fr)] items-center gap-2 text-xs',
                size === 'sm' ? 'min-h-(--density-control-sm) max-md:items-start' : 'min-h-(--density-control-xs)',
                className,
            )}
        >
            <Label
                htmlFor={htmlFor}
                {...scrub}
                className={cn(
                    'truncate text-muted-foreground',
                    size === 'sm' && 'max-md:leading-(--spacing-finger)',
                    scrub !== undefined && [
                        SCRUB_HANDLE,
                        'underline decoration-faint/60 decoration-dotted underline-offset-3 hover:text-foreground',
                    ],
                )}
            >
                {label}
            </Label>
            <div className={cn('flex min-w-0 items-center', size === 'sm' && 'max-md:min-h-(--spacing-finger)')}>
                <PropertyRowScrub.Provider value={setScrub}>{children}</PropertyRowScrub.Provider>
            </div>
        </div>
    )
}

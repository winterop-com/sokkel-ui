'use client'

import { useState, type CSSProperties, type ReactNode } from 'react'

import { SCRUB_HANDLE } from '../hooks/use-scrub.shared'
import { type ScrubHandleProps } from '../hooks/use-scrub'
import { cn } from '../lib/cn'
import { PropertyRowScrub } from './property-row-scrub'
import { PROPERTY_LABEL_WIDTH } from './PropertyRow.shared'

export { PROPERTY_LABEL_WIDTH } from './PropertyRow.shared'

export interface PropertyGroupProps {
    /** The width of the label column of every row, in steps of the spacing scale. The default is 24 (6rem). */
    labelWidth?: number
    children: ReactNode
    className?: string
}

/**
 * Property rows close together, as in a section of an inspector. All the label columns have the
 * same width, so that all the controls start at the same line. The width is a CSS variable that the
 * rows read. Thus a row at any depth inside the group uses it.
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
    /** The control's id, which the label refers to. Without it, the label is text beside a group of controls. */
    htmlFor?: string
    /** The row's height: `sm` is that of a small control, and `xs` is that of an extra small one. */
    size?: 'xs' | 'sm'
    /** The control, which fills the rest of the row. */
    children: ReactNode
    className?: string
}

/**
 * A compact row of an inspector. The property's name is in a label column with a fixed width, which
 * its `PropertyGroup` sets (6rem without a group). The name never wraps, and is cut short with an
 * ellipsis. The control fills the rest of the row. A `NumberField` with `scrub` and `bare` gives
 * its handle to the row, so that a sideways drag on the label changes the number.
 *
 * On a phone, the label of a `sm` row has the height of a touch target. Its control is centered in
 * a column of at least that height. Thus a one-line control (a switch, a number, a select) aligns
 * with the label. For a taller control (a vector's stacked axes, a text area), the label stays
 * beside its first line.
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

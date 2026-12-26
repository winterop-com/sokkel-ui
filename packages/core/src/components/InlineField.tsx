import type { ReactNode } from 'react'

import { cn } from '../lib/cn'

export interface InlineFieldProps {
    /** The control's id, which the label refers to. */
    id: string
    label: ReactNode
    size?: 'md' | 'sm'
    /** The control, which takes `id` itself. */
    children: ReactNode
    className?: string
}

/**
 * A label and its control on one row. The label is at the start in a quiet color and never shrinks
 * or wraps. The control takes the rest of the row. The full row is the label, so a click anywhere
 * on it reaches the control.
 *
 * By default, it is a row of a form with lines between the rows, such as a message that a person
 * writes. It has the line under it and matches the To and Cc rows of a bare `AddressInput`. A bare
 * `Input` in it takes their height and padding. `size="sm"` shows the label in small text beside a
 * small control, such as a select in the head of a section.
 */
export function InlineField({ id, label, size = 'md', children, className }: InlineFieldProps) {
    return (
        <label
            htmlFor={id}
            data-slot="inline-field"
            className={cn(
                'flex min-w-0 items-center',
                size === 'md' ? 'min-h-(--density-control) border-b border-border py-1 text-sm max-md:min-h-finger' : 'gap-2 text-xs',
                className,
            )}
        >
            <span className={cn('shrink-0 whitespace-nowrap text-muted-foreground', size === 'md' && 'pr-1.5 pl-1')}>{label}</span>
            <span
                className={cn(
                    'flex min-w-0 flex-1 items-center',
                    size === 'md' && '*:data-[slot=input]:h-(--density-control-xs) *:data-[slot=input]:px-1',
                )}
            >
                {children}
            </span>
        </label>
    )
}

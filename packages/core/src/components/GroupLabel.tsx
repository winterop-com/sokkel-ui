import type { ReactNode } from 'react'

import { cn } from '../lib/cn'

export interface GroupLabelProps {
    as?: 'p' | 'h2' | 'h3' | 'h4' | 'span' | 'div'
    id?: string
    children: ReactNode
    className?: string
}

/**
 * The small heading over a group of entries: a rail's group, a panel's section, a palette's kind or
 * a table's set of rows. All of them look the same, so that a theme or a change applies to every
 * group.
 */
export function GroupLabel({ as: Tag = 'p', id, children, className }: GroupLabelProps) {
    return (
        <Tag id={id} className={cn('text-xs font-medium tracking-wide text-muted-foreground uppercase', className)}>
            {children}
        </Tag>
    )
}

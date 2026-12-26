'use client'

import { useId, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import { Count, type CountTone } from './Count'
import { GroupLabel } from './GroupLabel'

export interface GroupProps {
    title: ReactNode
    /** The number of entries in the group, beside the title. Zero is not shown. */
    count?: number
    /** `quiet`, the default, is for the number of entries. `critical` is for a group of problems. */
    countTone?: CountTone
    /** The count for a screen reader, such as "3 failed" and not only a number. */
    countLabel?: (count: number) => string
    /** Small controls at the right end of the title's line, such as an icon button to add one. */
    actions?: ReactNode
    /** The title's element: the heading level that is correct on the page. */
    as?: 'h2' | 'h3' | 'h4'
    /** The heading's id. The heading labels the group with or without it. */
    headingId?: string
    children: ReactNode
    className?: string
    /** Classes for the body, for the layout of its content. */
    bodyClassName?: string
}

/**
 * A set of entries under a small title in a panel or an inspector. Examples are a run's steps, a
 * job's inputs or the failed checks. The title is a `GroupLabel`. Beside it is a quiet count of the
 * entries, which does not show for zero. Small actions are at the right end of the line.
 *
 * It draws no box and no line, so that groups can be one above the other inside a `Section` or a
 * sheet. For a part of a page that has its own heading bar, use a `Section`. The title labels the
 * group.
 */
export function Group({
    title,
    count,
    countTone = 'quiet',
    countLabel,
    actions,
    as = 'h3',
    headingId: givenId,
    children,
    className,
    bodyClassName,
}: GroupProps) {
    const ownId = useId()
    const headingId = givenId ?? ownId
    const counted = count !== undefined && count > 0
    return (
        <section aria-labelledby={headingId} className={cn('flex min-w-0 flex-col gap-1.5', className)}>
            <div className={cn('flex min-w-0 items-center gap-1.5', actions !== undefined && 'min-h-(--density-control-xs)')}>
                <GroupLabel as={as} id={headingId} className="min-w-0 truncate">
                    {title}
                </GroupLabel>
                {counted && <Count value={count} size="sm" tone={countTone} label={countLabel?.(count)} className="shrink-0" />}
                {actions !== undefined && <div className="ml-auto flex shrink-0 items-center gap-0.5">{actions}</div>}
            </div>
            <div className={cn('min-w-0', bodyClassName)}>{children}</div>
        </section>
    )
}

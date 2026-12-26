import { Fragment, type ReactNode } from 'react'

import { cn } from '../lib/cn'

export interface MetaLineProps {
    items: readonly ReactNode[]
    separator?: ReactNode
    size?: 'xs' | 'sm'
    tone?: 'muted' | 'strong'
    truncate?: boolean
    inline?: boolean
    className?: string
}

/**
 * Small facts about a thing on one line, with a separator between them. Examples are an artist and
 * a year, or a number of views and an age. The line omits an item that is undefined, null, false or
 * empty, so that an optional fact does not need a condition around it.
 *
 * By default, the line is quiet and small. `size="sm"` writes it at the text size. `tone="strong"`
 * writes it in the foreground color and medium weight. `truncate` keeps it on one line with an
 * ellipsis. `inline` writes it inside a line of another component, such as a card's subtitle, with
 * the size and color of that line.
 */
export function MetaLine({
    items,
    separator = '·',
    size = 'xs',
    tone = 'muted',
    truncate = false,
    inline = false,
    className,
}: MetaLineProps) {
    const shown = items.filter((item) => item !== undefined && item !== null && item !== false && item !== '')
    return (
        <span
            className={cn(
                !inline && [
                    'block min-w-0',
                    size === 'xs' ? 'text-xs' : 'text-sm',
                    tone === 'muted' ? 'text-muted-foreground' : 'font-medium text-foreground',
                ],
                truncate && 'block truncate',
                className,
            )}
        >
            {shown.map((item, index) => (
                <Fragment key={index}>
                    {index > 0 && (
                        <>
                            {' '}
                            <span aria-hidden>{separator}</span>{' '}
                        </>
                    )}
                    {item}
                </Fragment>
            ))}
        </span>
    )
}

'use client'

import { createContext, useContext, type CSSProperties, type ReactNode } from 'react'

import { cn } from '../lib/cn'

/** One fact: its name, its value, and whether the value is a code in mono. */
export interface Description {
    term: ReactNode
    value: ReactNode
    code?: boolean
    /** A number, a time or a duration. Its figures have equal width, so that the values align down the list. */
    numeric?: boolean
    /**
     * Takes the full width of the list. In the side layout, the value goes below its term. Use it for
     * a value that is too long to be beside the term (a JSON body, a rule). In a stacked list with two
     * columns, it takes both columns.
     */
    wide?: boolean
}

export interface DescriptionListProps {
    items: readonly Description[]
    columns?: 1 | 2
    layout?: 'side' | 'stacked' | 'row'
    /**
     * The width of the term column in the side layout. It is a CSS length, or `auto` for the width of
     * the longest term, up to two fifths of the list. Thus every value starts at the same place.
     */
    termWidth?: string
    /** `sm` puts the values at the size of help text with smaller gaps, for a narrow inspector. */
    size?: 'md' | 'sm'
    className?: string
}

/**
 * Facts about one thing as terms and values, such as the state and duration of a run, or the base URL
 * of a service. A missing value is a quiet dash, never an empty space.
 *
 * `layout` sets the place of the pairs:
 *
 * - `side` (the default) puts each term in a column beside its value.
 * - `stacked` puts each term above its value.
 * - `row` puts the pairs one after another in a line that wraps, for a strip of facts below a title.
 *
 * `columns={2}` puts two side or stacked pairs in a row on wide screens. In the side layout, all the
 * pairs share one term column. Thus `termWidth="auto"` aligns the values at the longest term, and a
 * `wide` pair puts its value below its term across the full width. `size="sm"` fits a narrow
 * inspector. The text of a value with `InlineEdit` aligns with the plain values, and its box goes into
 * the gap.
 */
export function DescriptionList({ items, columns = 1, layout = 'side', termWidth = '6rem', size = 'md', className }: DescriptionListProps) {
    const small = size === 'sm'
    const side = layout === 'side'
    const pairGap = small ? 'gap-x-2' : 'gap-x-3'
    // In a group, a one-column side list is a subgrid of the group's tracks and takes its term column.
    const grouped = useContext(GroupContext) && side && columns === 1
    return (
        <dl
            data-size={size}
            data-grouped={grouped ? '' : undefined}
            className={cn(
                small ? 'text-xs leading-4' : 'text-sm leading-5',
                layout === 'row' && (small ? 'flex flex-wrap gap-x-4 gap-y-0.5' : 'flex flex-wrap gap-x-5 gap-y-1'),
                layout !== 'row' && (small ? 'grid gap-y-1' : 'grid gap-y-2'),
                layout === 'stacked' && (small ? 'gap-x-4' : 'gap-x-6'),
                layout === 'stacked' && columns === 2 && 'md:grid-cols-2',
                // The pairs are subgrids of these tracks, so every term in the list shares one column.
                side && [grouped ? 'col-span-full grid-cols-subgrid' : 'grid-cols-[var(--term-width)_minmax(0,1fr)]', pairGap],
                side &&
                    columns === 2 && [
                        'md:grid-cols-[var(--term-width)_minmax(0,1fr)_var(--term-width)_minmax(0,1fr)]',
                        small ? 'md:gap-x-4' : 'md:gap-x-6',
                    ],
                className,
            )}
            style={
                side && !grouped ? ({ '--term-width': termWidth === 'auto' ? 'fit-content(40%)' : termWidth } as CSSProperties) : undefined
            }
        >
            {items.map((item, index) => {
                const empty = item.value === null || item.value === undefined || item.value === ''
                const wide = item.wide === true
                // A term beside its value takes the xs line (16), inside the value's 20, so lining up their baselines keeps the row on the list's line.
                const beside = (side && !wide) || layout === 'row'
                return (
                    <div
                        key={index}
                        className={cn(
                            'min-w-0',
                            (layout === 'stacked' || (side && wide)) && 'flex flex-col gap-0.5',
                            side && (wide ? 'col-span-full' : ['col-span-2 grid grid-cols-subgrid items-baseline', pairGap]),
                            layout === 'row' && 'flex items-baseline gap-1.5',
                            layout === 'stacked' && wide && 'md:col-span-full',
                        )}
                    >
                        <dt className={cn('min-w-0 text-xs text-muted-foreground', small || beside ? 'leading-4' : 'leading-5')}>
                            {item.term}
                        </dt>
                        <dd
                            className={cn(
                                'min-w-0 break-words',
                                // An `InlineEdit`'s box, or an `InlineValue`'s, reaches into the gap before it, so its text starts where a plain value's does.
                                layout !== 'row' &&
                                    '[&>[data-slot^=inline-edit]]:-ml-[calc(--spacing(2.5)+1px)] [&>[data-slot^=inline-edit]]:w-[calc(100%+--spacing(2.5)+1px)]',
                                item.code === true && !empty && 'font-mono',
                                item.numeric === true && 'tabular-nums',
                                empty && 'text-muted-foreground',
                            )}
                        >
                            {empty ? '—' : item.value}
                        </dd>
                    </div>
                )
            })}
        </dl>
    )
}

/** Whether a list is inside a `DescriptionListGroup`, whose term column it takes. */
const GroupContext = createContext(false)

export interface DescriptionListGroupProps {
    /** The lists and the content between them, such as a form or a heading. */
    children: ReactNode
    /**
     * The width of the shared term column: a CSS length, or `auto`. `auto` is the width of the longest
     * term in all the lists (up to two fifths).
     */
    termWidth?: string
    /** `sm` sets the gap between terms and values, as in a list with `size="sm"`. */
    size?: 'md' | 'sm'
    className?: string
}

/**
 * Several lists of facts that share one term column, with other content between them. Use it for the
 * facts of one thing around a form or a heading, so that every value starts at the same place. Each
 * `DescriptionList` inside, with one column in the side layout, uses the column of the group. Thus
 * `termWidth="auto"` sizes the column to the longest term of all the lists. All other content inside
 * takes the full width of the group.
 */
export function DescriptionListGroup({ children, termWidth = '6rem', size = 'md', className }: DescriptionListGroupProps) {
    return (
        <GroupContext value={true}>
            <div
                data-slot="description-list-group"
                className={cn(
                    'grid grid-cols-[var(--term-width)_minmax(0,1fr)] gap-y-4 *:col-span-full',
                    size === 'sm' ? 'gap-x-2' : 'gap-x-3',
                    className,
                )}
                style={{ '--term-width': termWidth === 'auto' ? 'fit-content(40%)' : termWidth } as CSSProperties}
            >
                {children}
            </div>
        </GroupContext>
    )
}

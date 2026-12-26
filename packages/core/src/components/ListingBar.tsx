import type { ReactNode } from 'react'

import { cn } from '../lib/cn'

export interface ListingBarProps {
    /** The search field, first in the bar. It has a fixed width beside the end, and the full width in a narrow bar. */
    search?: ReactNode
    /**
     * The controls that narrow the listing, such as filters. With a `search`, they are on their own
     * line under it and wrap from the left edge. Without one, they are before the end, and under it
     * in a narrow bar.
     */
    toolbar?: ReactNode
    /** The number of entries, in the count's face, at the start of the end. Without it, no count shows. */
    count?: ReactNode
    /** The rest of the end, after the count, such as a sort, a view switch or a menu of columns. */
    end?: ReactNode
    /** Content in place of the search and the tools, such as the bar of a selection. */
    selection?: ReactNode
    className?: string
}

/**
 * The bar above a listing, in the look of the bar of a `DataTable`. The search and the count are on
 * the first line. The tools are on their own line under them and wrap from the left edge. Use it
 * for a page where one search narrows more than one table, or for a listing that is not a table.
 */
export function ListingBar({ search, toolbar, count, end, selection, className }: ListingBarProps) {
    return (
        <div
            data-slot="listing-bar"
            className={cn('@container/bar shrink-0 border-b border-border px-(--density-panel-pad) text-sm', className)}
        >
            <div className="flex min-h-(--density-panel-head) min-w-0 flex-wrap items-center gap-2 gap-y-1.5 py-2">
                {selection ?? (
                    <>
                        {search !== undefined && <div className="w-64 min-w-0 shrink @max-md/bar:w-full">{search}</div>}
                        {/* The tools wrap onto more lines when the bar is too narrow for them, so none is hidden. */}
                        {toolbar !== undefined && (
                            <div
                                className={cn(
                                    'flex min-w-0 flex-wrap items-center gap-2',
                                    search === undefined ? 'flex-1 @max-md/bar:order-last @max-md/bar:basis-full' : 'order-last basis-full',
                                )}
                            >
                                {toolbar}
                            </div>
                        )}
                    </>
                )}
                <div className="ml-auto flex shrink-0 items-center gap-2">
                    {count !== undefined && count !== null && (
                        <span className="shrink-0 font-mono text-xs text-muted-foreground tabular-nums">{count}</span>
                    )}
                    {end}
                </div>
            </div>
        </div>
    )
}

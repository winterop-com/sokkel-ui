import type { ReactNode } from 'react'

import { cn } from '../lib/cn'

/**
 * Where a setting's control sits: `trailing` in a column at the right, level with the title, for a
 * compact control such as a switch or a small button; `below` under the description, for a wide
 * control such as a slider or a choice of several; `auto` trailing while the row has room for it
 * and below once it is narrow.
 */
export type SettingRowLayout = 'auto' | 'trailing' | 'below'

const LAYOUT: Record<SettingRowLayout, { grid: string; control: string }> = {
    trailing: { grid: 'grid-cols-[minmax(0,1fr)_auto]', control: 'col-start-2 row-span-2 row-start-1' },
    below: { grid: 'grid-cols-1', control: 'col-start-1' },
    auto: {
        grid: 'grid-cols-1 @lg:grid-cols-[minmax(0,1fr)_auto]',
        control: 'col-start-1 @lg:col-start-2 @lg:row-span-2 @lg:row-start-1',
    },
}

const NOTE = 'min-w-0 rounded-control bg-muted px-2.5 py-1.5 text-xs text-muted-foreground'

// Over and under a dense row's words stands half of what a row of the density leaves of a body line.
const DENSE: Record<SettingRowLayout, { row: string; words: string; control: string; note: string }> = {
    trailing: {
        row: 'items-center gap-4',
        words: 'flex-1 py-[calc((var(--density-row)-var(--text-sm--line-height))/2)]',
        control: 'max-w-3/5 shrink-0 py-1.5',
        note: 'pb-[calc((var(--density-row)-var(--text-sm--line-height))/2)]',
    },
    below: {
        row: 'flex-col gap-3 py-[calc((var(--density-row)-var(--text-sm--line-height))/2)]',
        words: '',
        control: '',
        note: 'pb-[calc((var(--density-row)-var(--text-sm--line-height))/2)]',
    },
    auto: {
        row: 'flex-col gap-3 py-[calc((var(--density-row)-var(--text-sm--line-height))/2)] @lg:flex-row @lg:items-center @lg:gap-4 @lg:py-0',
        words: '@lg:flex-1 @lg:py-[calc((var(--density-row)-var(--text-sm--line-height))/2)]',
        control: '@lg:max-w-3/5 @lg:shrink-0 @lg:py-1.5',
        note: 'pb-[calc((var(--density-row)-var(--text-sm--line-height))/2)]',
    },
}

/** What stands in a setting's way, said as it appears. */
function RowError({ children }: { children: ReactNode }) {
    return (
        <div role="alert" className="mt-0.5 text-xs text-critical-ink">
            {children}
        </div>
    )
}

export interface SettingRowProps {
    title: ReactNode
    description?: ReactNode
    note?: ReactNode
    /** What stands in the setting's way, under its words, announced as it appears. */
    error?: ReactNode
    control?: ReactNode
    /**
     * As low as the density has a row, what it does in small text and its control in the middle of the
     * row's height: for a `SettingCard`, or many rows in a small window.
     */
    dense?: boolean
    /** Where the control sits; `auto` places it by the row's width. */
    layout?: SettingRowLayout
    className?: string
}

/**
 * One setting: its title and what it does, and its control, placed by `layout`. A note spans the
 * row under both, for what the setting needs or changes elsewhere, and an `error` says under its words
 * what stands in its way.
 */
export function SettingRow({ title, description, note, error, control, dense = false, layout = 'auto', className }: SettingRowProps) {
    const placed = LAYOUT[layout]
    const wrong = error !== undefined && error !== null && error !== false
    if (dense) {
        const fit = DENSE[layout]
        return (
            <div data-slot="setting-row" className={cn('@container min-w-0', className)}>
                <div className={cn('flex min-w-0', fit.row)}>
                    <div className={cn('min-w-0', fit.words)}>
                        <div className="text-sm font-medium">{title}</div>
                        {description !== undefined && <div className="mt-0.5 text-xs text-muted-foreground">{description}</div>}
                        {wrong && <RowError>{error}</RowError>}
                    </div>
                    {control !== undefined && (
                        <div className={cn('flex min-h-(--text-sm--line-height) min-w-0 items-center', fit.control)}>{control}</div>
                    )}
                </div>
                {note !== undefined && (
                    <div className={cn('flex', fit.note)}>
                        <div className={NOTE}>{note}</div>
                    </div>
                )}
            </div>
        )
    }
    return (
        <div data-slot="setting-row" className={cn('@container py-4', className)}>
            <div className={cn('grid items-start gap-x-8', placed.grid)}>
                <div className="col-start-1 row-start-1 text-sm font-medium">{title}</div>
                {(description !== undefined || wrong) && (
                    <div className="col-start-1 row-start-2 min-w-0">
                        {description !== undefined && <div className="mt-0.5 text-sm text-muted-foreground">{description}</div>}
                        {wrong && <RowError>{error}</RowError>}
                    </div>
                )}
                {control !== undefined && (
                    <div
                        className={cn(
                            'flex min-h-(--text-sm--line-height) min-w-0 items-center',
                            placed.control,
                            layout !== 'trailing' && 'mt-3',
                            layout === 'auto' && '@lg:mt-0',
                        )}
                    >
                        {control}
                    </div>
                )}
                {note !== undefined && <div className={cn('col-span-full mt-2 self-start justify-self-start', NOTE)}>{note}</div>}
            </div>
        </div>
    )
}

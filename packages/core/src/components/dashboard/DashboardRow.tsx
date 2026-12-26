'use client'

import { ChevronDown } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '../../lib/cn'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '../ui/collapsible'
import { DashboardGrid } from './DashboardGrid'
import { useWords } from '../../lib/words'
import { DASHBOARD_ROW_PART } from './DashboardRow.shared'

export { DASHBOARD_ROW_MESSAGES, DASHBOARD_ROW_PART, DASHBOARD_ROW_WORDS } from './DashboardRow.shared'

/** The words of a dashboard row. `panels` gives the number of panels in a collapsed row. */
export interface DashboardRowWords {
    panels: (count: number) => string
}

export interface DashboardRowProps {
    title: ReactNode
    /** The number of panels in the row, which shows while the row is collapsed. */
    count?: number
    defaultOpen?: boolean
    open?: boolean
    onOpenChange?: (open: boolean) => void
    dense?: boolean
    actions?: ReactNode
    words?: Partial<DashboardRowWords>
    className?: string
    children: ReactNode
}

/**
 * A group of a dashboard's panels below a heading, such as Overview or Latency, that the user can
 * collapse. A collapsed row shows its number of panels. The panels are in a separate grid, which
 * can be dense.
 */
export function DashboardRow({
    title,
    count,
    defaultOpen = true,
    open,
    onOpenChange,
    dense = true,
    actions,
    words: given,
    className,
    children,
}: DashboardRowProps) {
    const words = useWords(DASHBOARD_ROW_PART, given)
    return (
        <Collapsible
            defaultOpen={defaultOpen}
            open={open}
            onOpenChange={onOpenChange}
            className={cn('group/row flex flex-col gap-1.5', className)}
        >
            <div className="flex h-7 items-center gap-2">
                <CollapsibleTrigger className="flex min-w-0 items-center gap-1 rounded-md pr-1.5 text-sm font-medium outline-none hover:text-foreground focus-visible:outline-focus focus-visible:outline-ring focus-visible:outline-solid">
                    <ChevronDown
                        className="size-4 text-muted-foreground transition-transform group-data-closed/row:-rotate-90"
                        aria-hidden
                    />
                    <span className="truncate">{title}</span>
                    {count !== undefined && (
                        <span className="ml-1 hidden text-xs font-normal text-muted-foreground group-data-closed/row:inline">
                            {words.panels(count)}
                        </span>
                    )}
                </CollapsibleTrigger>
                <span className="h-px flex-1 bg-border" aria-hidden />
                {actions}
            </div>
            <CollapsibleContent>
                <DashboardGrid dense={dense}>{children}</DashboardGrid>
            </CollapsibleContent>
        </Collapsible>
    )
}

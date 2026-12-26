'use client'

import type { ReactNode } from 'react'

import { cn } from '../lib/cn'
import { Button } from './ui/button'
import { useWords } from '../lib/words'
import { SELECTION_BAR_PART } from './SelectionBar.shared'

export { SELECTION_BAR_MESSAGES, SELECTION_BAR_PART, SELECTION_BAR_WORDS } from './SelectionBar.shared'

export interface SelectionBarWords {
    /** The number of selected things. */
    selected: (count: number) => string
    /** The button that empties the selection. */
    clear: string
    /** The accessible name of the bar. */
    label: string
}

export interface SelectionBarProps {
    count: number
    /** Empties the selection. Without it, there is no Clear button. */
    onClear?: () => void
    /** Text or an action directly after the count. */
    offer?: ReactNode
    /** The actions on the selection, after the Clear button. */
    children?: ReactNode
    framed?: boolean
    size?: 'md' | 'sm'
    words?: Partial<SelectionBarWords>
    className?: string
}

/**
 * The number of selected things and the actions for them. It has the count, an optional `offer`
 * after it (such as a button that selects every row on every page), and the actions as `children`.
 * With `onClear`, it also has a Clear button. The bar fills its row, and its actions scroll
 * sideways when the row is too narrow.
 *
 * `framed` makes it a separate bar with a tint and an edge, for a selection in a list that has no
 * bar. Its actions then wrap and do not scroll. `size="sm"` makes the count small and muted, for a
 * compact toolbar.
 */
export function SelectionBar({ count, onClear, offer, children, framed = false, size = 'md', words: given, className }: SelectionBarProps) {
    const words = useWords(SELECTION_BAR_PART, given)
    return (
        <div
            role="group"
            aria-label={words.label}
            className={cn(
                'flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 text-sm',
                framed && 'rounded-control border border-primary/40 bg-primary/8 py-0.5 pr-1 pl-3',
                className,
            )}
        >
            <span
                className={cn('shrink-0 whitespace-nowrap tabular-nums', size === 'sm' ? 'text-xs text-muted-foreground' : 'font-medium')}
            >
                {words.selected(count)}
            </span>
            {offer}
            {onClear !== undefined && (
                <Button variant="ghost" size="xs" onClick={onClear}>
                    {words.clear}
                </Button>
            )}
            {children}
        </div>
    )
}

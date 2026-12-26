'use client'

import { useId, type ComponentProps, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import { useLocale, useWords } from '../lib/words'
import { CONSEQUENCE_LIST_PART } from './ConsequenceList.shared'

export { CONSEQUENCE_LIST_PART, CONSEQUENCE_LIST_WORDS } from './ConsequenceList.shared'

/** One kind of thing that an action also removes or changes: 12 runs, 3 schedules. */
export interface Consequence {
    label: ReactNode
    /** The number of things, at the right end of the row. */
    count?: number
    /** One line below the label that tells what this means. */
    detail?: ReactNode
    icon?: ReactNode
}

export interface ConsequenceListWords {
    /** The heading above things that are lost, with `tone` `critical`. */
    heading: string
    /**
     * The heading above what an action changes, moves or keeps, with `tone` `neutral`. It is also
     * for the facts of an action (free space, removed files).
     */
    changed: string
}

/** Other props, such as `data-*`, `aria-*` and `className`, go to the root. */
export interface ConsequenceListProps extends Omit<ComponentProps<'div'>, 'children'> {
    items: readonly Consequence[]
    /** `critical` when the things are lost. `neutral` when they only move or stay, or when they are facts. */
    tone?: 'critical' | 'neutral'
    /** The heading for this list alone, such as "Moves to grace". Without it, the heading is the one for the `tone` in the words. */
    heading?: ReactNode
    words?: Partial<ConsequenceListWords>
}

/**
 * The things that an action removes or changes together with its object. There is a row for each
 * kind with its count, below a heading that tells what happens to them. The heading of a `critical`
 * list is Also deleted. That of a `neutral` list is What this changes, which also fits a list of
 * facts. `heading` replaces it, and labels the list. Put the list in the body of a confirm dialog,
 * before the button for the action.
 */
export function ConsequenceList({ items, tone = 'critical', heading, className, words: given, ...props }: ConsequenceListProps) {
    const words = useWords(CONSEQUENCE_LIST_PART, given)
    const locale = useLocale()
    const headingId = useId()
    if (items.length === 0) return null
    return (
        <div className={cn('flex flex-col gap-1.5', className)} {...props}>
            <p id={headingId} className={cn('text-xs font-medium', tone === 'critical' ? 'text-critical-ink' : 'text-muted-foreground')}>
                {heading ?? (tone === 'critical' ? words.heading : words.changed)}
            </p>
            <ul
                aria-labelledby={headingId}
                className={cn(
                    'divide-y divide-border overflow-hidden rounded-control border',
                    tone === 'critical' ? 'border-critical/30 bg-critical/4' : 'border-border',
                )}
            >
                {items.map((item, index) => (
                    <li key={index} className="flex items-start gap-2.5 px-3 py-2">
                        {item.icon !== undefined && (
                            <span
                                className="mt-0.5 flex size-4 shrink-0 items-center justify-center text-muted-foreground [&_svg]:size-4"
                                aria-hidden
                            >
                                {item.icon}
                            </span>
                        )}
                        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                            <span className="text-sm leading-5">{item.label}</span>
                            {item.detail !== undefined && <span className="text-xs text-muted-foreground">{item.detail}</span>}
                        </div>
                        {item.count !== undefined && (
                            <span className="shrink-0 font-mono text-sm leading-5 tabular-nums">{item.count.toLocaleString(locale)}</span>
                        )}
                    </li>
                ))}
            </ul>
        </div>
    )
}

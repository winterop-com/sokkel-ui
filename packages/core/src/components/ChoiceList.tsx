'use client'

import type { ReactNode } from 'react'

import { cn } from '../lib/cn'
import { RadioGroup, RadioGroupItem } from './ui/radio-group'

/** One choice in a choice list. */
export interface Choice<T extends string> {
    value: T
    /** The choice's name, or a richer row such as a person. */
    label: ReactNode
    /** A line under the label: what choosing it means. */
    description?: ReactNode
    /** A value at the row's end in tabular figures, such as a price or a count, so the values line up down the list. */
    aside?: ReactNode
}

export interface ChoiceListProps<T extends string> {
    options: readonly Choice<T>[]
    value: T
    onValueChange: (value: T) => void
    /** The list's accessible name, where no visible heading names it. */
    label?: string
    /** The id of a visible heading that names the list. */
    labelledBy?: string
    /**
     * The choice is shown and cannot be changed, such as while its form is sent: a press, the arrows
     * and Space leave it as it is, the list says it is read only to assistive technology, and focus
     * still moves through it.
     */
    readOnly?: boolean
    className?: string
}

/**
 * Pick one of a few choices, each a row with its radio, its name and a line saying what it means.
 * The whole row is pressable and the chosen one is filled, so the choice reads at a glance where a
 * bare radio would be easy to miss. A choice's `aside` stands at the row's end in tabular figures,
 * such as its price (a `Money`) or a count, level with its name. `readOnly` holds the choice as it
 * is, such as while its form is sent.
 */
export function ChoiceList<T extends string>({
    options,
    value,
    onValueChange,
    label,
    labelledBy,
    readOnly = false,
    className,
}: ChoiceListProps<T>) {
    return (
        <RadioGroup
            value={value}
            onValueChange={(next) => onValueChange(next as T)}
            aria-label={label}
            aria-labelledby={labelledBy}
            readOnly={readOnly}
            className={cn('gap-0.5', className)}
        >
            {options.map((choice) => (
                <label
                    key={choice.value}
                    className={cn(
                        'flex items-center gap-3 rounded-control px-2.5 py-2 text-sm',
                        !readOnly && 'cursor-pointer hover:bg-hover',
                        choice.value === value && 'bg-secondary hover:bg-secondary',
                    )}
                >
                    <RadioGroupItem value={choice.value} className={cn(choice.description !== undefined && 'mt-0.5 self-start')} />
                    <span className="flex min-w-0 flex-1 flex-col">
                        <span className={cn(typeof choice.label === 'string' && 'font-medium')}>{choice.label}</span>
                        {choice.description !== undefined && <span className="text-xs text-muted-foreground">{choice.description}</span>}
                    </span>
                    {choice.aside !== undefined && (
                        <span
                            className={cn(
                                'flex shrink-0 items-center gap-2 text-muted-foreground tabular-nums',
                                choice.description !== undefined && 'self-start',
                            )}
                        >
                            {choice.aside}
                        </span>
                    )}
                </label>
            ))}
        </RadioGroup>
    )
}

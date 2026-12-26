'use client'

import type { ReactNode } from 'react'

import { cn } from '../lib/cn'
import { RadioGroup, RadioGroupItem } from './ui/radio-group'

/** One choice in a choice list. */
export interface Choice<T extends string> {
    value: T
    /** The name of the choice, or a richer row such as a person. */
    label: ReactNode
    /** A line below the label that tells what the choice means. */
    description?: ReactNode
    /** A value at the end of the row in tabular figures, such as a price or a count. Thus the values align down the list. */
    aside?: ReactNode
}

export interface ChoiceListProps<T extends string> {
    options: readonly Choice<T>[]
    value: T
    onValueChange: (value: T) => void
    /** The accessible name of the list, where no visible heading names it. */
    label?: string
    /** The id of a visible heading that names the list. */
    labelledBy?: string
    /**
     * Shows the choice, but the user cannot change it, for example while the form is sent. A press,
     * the arrows and Space do not change it. The list says to assistive technology that it is read
     * only, and the focus can still move through it.
     */
    readOnly?: boolean
    className?: string
}

/**
 * A list where the user picks one of a few choices. Each choice is a row with its radio, its name
 * and a line that tells what it means. The full row accepts a press, and the chosen row is filled,
 * so the choice is easier to see than with a radio alone.
 *
 * The `aside` of a choice is at the end of the row in tabular figures, level with its name. Examples
 * are a price (a `Money`) or a count. `readOnly` keeps the choice as it is, for example while its
 * form is sent.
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

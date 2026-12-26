'use client'

import { Calculator } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '../lib/cn'
import { useWords } from '../lib/words'
import { Field } from './Field'
import { describedBy } from './Field.shared'
import { Input } from './ui/input'
import { COMPUTED_FIELD_PART } from './ComputedField.shared'

export { COMPUTED_FIELD_PART, COMPUTED_FIELD_WORDS } from './ComputedField.shared'

/** The words of a computed field. */
export interface ComputedFieldWords {
    /** The text in the place of the value, before the user gives the answers for the calculation. */
    pending: string
    /** The note beside the label. It says that the form calculates the answer, and the user does not type it. */
    computed: string
}

export interface ComputedFieldProps {
    id: string
    label: string
    /** The calculated answer, as the text to show. It is null until the form can calculate it. */
    value: string | null
    /** The unit after the value, such as `m` or `°C`. */
    unit?: string
    /** The reason for the answer: the rule of the calculation, in a sentence. */
    why: ReactNode
    /** The rule as a formula, such as `level - zero`, in the code face below the reason. */
    formula?: string
    /** A sentence between the label and the value that tells what the question asks. */
    description?: ReactNode
    /** Shows the value in figures of equal width, as for a number. */
    numeric?: boolean
    className?: string
    words?: Partial<ComputedFieldWords>
}

/**
 * An answer that a form calculates and does not ask for. The label has a note that says so, and the
 * read-only value is in the place of an input. The reason for the answer is below it, with the rule
 * in the code face. Before the user gives the necessary answers, a text in the place of the value
 * says so. The field takes no focus for typing, and never counts as unanswered.
 */
export function ComputedField({
    id,
    label,
    value,
    unit,
    why,
    formula,
    description,
    numeric = false,
    className,
    words: given,
}: ComputedFieldProps) {
    const words = useWords(COMPUTED_FIELD_PART, given)
    const help = (
        <span className="flex items-start gap-1.5">
            <Calculator aria-hidden className="mt-0.5 size-3.5 shrink-0" />
            <span className="min-w-0">
                {why}
                {formula !== undefined && <span className="block font-mono text-xs">{formula}</span>}
            </span>
        </span>
    )
    return (
        <Field id={id} label={label} hint={words.computed} description={description} help={help} className={className}>
            <Input
                id={id}
                readOnly
                tabIndex={-1}
                value={value === null ? '' : unit === undefined ? value : `${value} ${unit}`}
                placeholder={words.pending}
                aria-describedby={describedBy(id, { help, description })}
                className={cn('cursor-default bg-muted', numeric && 'tabular-nums')}
            />
        </Field>
    )
}

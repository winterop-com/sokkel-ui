'use client'

import { Eraser } from 'lucide-react'
import type { ReactNode } from 'react'

import { Field, type FieldWords, type IssuePlacement } from './Field'
import { shutBy } from './Field.shared'
import { type Issue } from './IssueMark'
import { worst } from './IssueMark.shared'
import { Segmented } from './Segmented'
import { Button } from './ui/button'
import { cn } from '../lib/cn'
import { ISSUE_WITHIN_EDGE } from '../lib/issue-edge'
import { useWords } from '../lib/words'
import { YES_NO_FIELD_PART } from './YesNoField.shared'

export { YES_NO_FIELD_PART, YES_NO_FIELD_WORDS } from './YesNoField.shared'

/** The words a yes or no field says. */
export interface YesNoFieldWords extends FieldWords {
    yes: string
    no: string
    /** The button that takes the answer back. */
    clear: string
    /** Said beside the choice while it is unanswered. */
    unanswered: string
}

export interface YesNoFieldProps {
    id: string
    label: string
    /** The answer: yes, no, or null while unanswered. */
    value: boolean | null
    onValueChange: (value: boolean | null) => void
    required?: boolean
    /** A sentence between the label and the choice: what the question asks. */
    description?: ReactNode
    /** A sentence under the choice. */
    help?: ReactNode
    error?: string | null
    issues?: readonly Issue[]
    /** Where the issues are said: behind the mark at the choice's end (`mark`), or as lines under it in their ink (`below`). */
    issuePlacement?: IssuePlacement
    /** Offers only Yes, for a question whose No is never kept: unanswered stands for it. */
    yesOnly?: boolean
    /**
     * Why the answer cannot be changed now: given, the field is shut and says why on hover, focus and
     * a tap, as a shut button does.
     */
    reason?: ReactNode
    disabled?: boolean
    className?: string
    words?: Partial<YesNoFieldWords>
}

/**
 * A question answered yes or no that may also be left unanswered: Yes and No side by side, neither
 * chosen until one is, and Clear beside them once answered, which takes the answer back, so an
 * optional question never has to keep a No it was not given. While unanswered it says so. A
 * required question has no Clear. `yesOnly` offers Yes alone, for a question that keeps no No.
 */
export function YesNoField({
    id,
    label,
    value,
    onValueChange,
    required = false,
    description,
    help,
    error,
    issues,
    issuePlacement = 'mark',
    yesOnly = false,
    reason,
    disabled: off,
    className,
    words: given,
}: YesNoFieldProps) {
    const words = useWords(YES_NO_FIELD_PART, given)
    const disabled = off === true || shutBy(reason)
    const chosen = value === null ? '' : value ? 'yes' : 'no'
    const tone = worst([...(error === undefined || error === null ? [] : [{ tone: 'critical' as const, text: error }]), ...(issues ?? [])])
    const options = [{ value: 'yes', label: words.yes }, ...(yesOnly ? [] : [{ value: 'no', label: words.no }])]
    return (
        <Field
            id={id}
            label={label}
            required={required}
            words={words}
            description={description}
            help={help}
            error={error}
            issues={issues}
            issuePlacement={issuePlacement}
            reason={reason}
            className={className}
        >
            {/* The choice wears the issue's edge itself, the row keeping the mark's room at its end. */}
            <span
                data-field-edge="own"
                className={cn('flex min-w-0 flex-wrap items-center gap-2', tone !== null && issuePlacement === 'mark' && 'pr-9')}
            >
                <Segmented
                    id={id}
                    size="md"
                    label={label}
                    value={chosen}
                    options={options}
                    disabled={disabled}
                    className={cn(
                        tone !== null && [
                            ISSUE_WITHIN_EDGE[tone],
                            tone === 'critical' ? 'dark:border-critical/80' : 'dark:border-warning/80',
                        ],
                    )}
                    onValueChange={(next) => onValueChange(next === 'yes')}
                />
                {value === null ? (
                    <span className="text-help text-muted-foreground">{words.unanswered}</span>
                ) : (
                    !required && (
                        <Button variant="ghost" size="sm" disabled={disabled} onClick={() => onValueChange(null)}>
                            <Eraser aria-hidden />
                            {words.clear}
                        </Button>
                    )
                )}
            </span>
        </Field>
    )
}

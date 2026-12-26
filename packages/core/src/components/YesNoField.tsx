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

/** The words of a yes or no field. */
export interface YesNoFieldWords extends FieldWords {
    yes: string
    no: string
    /** The button that removes the answer. */
    clear: string
    /** The text beside the choice while there is no answer. */
    unanswered: string
}

export interface YesNoFieldProps {
    id: string
    label: string
    /** The answer: yes, no, or null while there is no answer. */
    value: boolean | null
    onValueChange: (value: boolean | null) => void
    required?: boolean
    /** A sentence between the label and the choice that explains the question. */
    description?: ReactNode
    /** A sentence under the choice. */
    help?: ReactNode
    error?: string | null
    issues?: readonly Issue[]
    /**
     * Where the issues show. `mark` puts them behind the mark at the end of the choice. `below` puts
     * them as lines under it in their ink.
     */
    issuePlacement?: IssuePlacement
    /** Shows only Yes, for a question where the app never keeps a No. No answer then has this meaning. */
    yesOnly?: boolean
    /**
     * Why the user cannot change the answer now. With a reason, the field is disabled and shows the
     * reason on hover, on focus and on a tap, as a disabled button does.
     */
    reason?: ReactNode
    disabled?: boolean
    className?: string
    words?: Partial<YesNoFieldWords>
}

/**
 * A question with the answer yes or no, which can also stay without an answer.
 *
 * Yes and No are side by side, and neither is selected until the user selects one. After an answer,
 * Clear shows beside them and removes the answer. Thus an optional question never has to keep a No
 * that the user did not give. While there is no answer, the field shows this. A required question has
 * no Clear. `yesOnly` shows only Yes, for a question that does not keep a No.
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

'use client'

import { REGEXP_ONLY_DIGITS, REGEXP_ONLY_DIGITS_AND_CHARS } from 'input-otp'
import { Fragment, useState, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import { Field, type FieldWords, type IssuePlacement, type RequiredMark } from './Field'
import { describedBy, shutBy } from './Field.shared'
import { type Issue } from './IssueMark'
import { worst } from './IssueMark.shared'
import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot } from './ui/input-otp'
import { codeFromPaste, codeGroups } from './OneTimeCodeField.shared'

export { codeFromPaste, codeGroups } from './OneTimeCodeField.shared'

export interface OneTimeCodeFieldProps {
    id: string
    label: string
    /** A short note beside the label, such as the address that got the code. */
    hint?: string
    /** A sentence between the label and the places that explains the question. */
    description?: string
    /** A sentence under the places. */
    help?: string
    required?: boolean
    /** How `required` is marked: a star in the label, or the word after it. */
    requiredMark?: RequiredMark
    /** Why the code is refused, as one critical issue, such as the server's message that it is wrong. */
    error?: string | null
    issues?: readonly Issue[]
    /**
     * Where the issues show. `below`, the default, puts them as lines under the places in their
     * ink, because the places are narrower than the row. `mark` puts them behind the issue mark at
     * the row's end.
     */
    issuePlacement?: IssuePlacement
    issueOpen?: boolean
    onIssueOpenChange?: (open: boolean) => void
    /** The code typed until now, when the app controls it with `onValueChange`. */
    value?: string
    /** The code at the start when `value` is not given. */
    defaultValue?: string
    /** Called with the code each time that a person types, pastes or removes a character. */
    onValueChange?: (value: string) => void
    /** Called with the code when every place is filled, for example to send it. */
    onComplete?: (value: string) => void
    /** The number of characters in the code. */
    length?: number
    /** The groups of places, such as `[3, 3]` for two groups of three with a dash between them. The default is one group. */
    groups?: readonly number[]
    /** The characters that a place takes: `digits`, with the number keyboard, or letters and digits. */
    characters?: 'digits' | 'alphanumeric'
    /**
     * Why a person cannot type the code now. With a reason, the field is disabled and shows the
     * reason on hover, on focus and on a tap. The reason is also the field's description, as for a
     * disabled button.
     */
    reason?: ReactNode
    disabled?: boolean
    autoFocus?: boolean
    /** Classes for the field, such as its span in a grid. */
    className?: string
    words?: Partial<FieldWords>
}

/**
 * A short code that a person types into its places, such as the one-time code of a sign-in. It is a
 * `Field` with the places inside, connected in the same way as `TextField`. The label names it, and
 * the help describes it. An issue, such as the server's refusal as `error`, colors the edge of
 * every place. Its text shows under the places, because the reason is the only thing to read on
 * such a form.
 *
 * By default, it takes only digits and uses the number keyboard on a phone. It has
 * `autocomplete="one-time-code"`, so that a phone offers the code from a message. A pasted code
 * fills every place, without its spaces and dashes. `groups` divides the places with a dash.
 * `onComplete` gets the code when every place is filled. `reason` disables the field and shows why.
 */
export function OneTimeCodeField({
    id,
    label,
    hint,
    description,
    help,
    required,
    requiredMark,
    error,
    issues = [],
    issuePlacement = 'below',
    issueOpen,
    onIssueOpenChange,
    value,
    defaultValue = '',
    onValueChange,
    onComplete,
    length = 6,
    groups,
    characters = 'digits',
    reason,
    disabled,
    autoFocus,
    className,
    words,
}: OneTimeCodeFieldProps) {
    const [own, setOwn] = useState(defaultValue)
    const code = value ?? own
    const all: Issue[] = [...(error === undefined || error === null ? [] : [{ tone: 'critical' as const, text: error }]), ...issues]
    const tone = worst(all)
    const invalid = tone === 'critical' || undefined
    const digits = characters === 'digits'
    return (
        <Field
            id={id}
            label={label}
            hint={hint}
            description={description}
            help={help}
            required={required}
            requiredMark={requiredMark}
            issues={all}
            issuePlacement={issuePlacement}
            issueOpen={issueOpen}
            onIssueOpenChange={onIssueOpenChange}
            reason={reason}
            className={className}
            words={words}
        >
            {/* The places wear the issue's edge themselves, the row keeping the mark's room at its end. */}
            <div data-field-edge="own" className={cn('flex min-w-0', tone !== null && issuePlacement !== 'below' && 'pr-9')}>
                <InputOTP
                    id={id}
                    maxLength={length}
                    value={code}
                    onChange={(next: string) => {
                        setOwn(next)
                        onValueChange?.(next)
                    }}
                    onComplete={(done: string) => onComplete?.(done)}
                    pattern={digits ? REGEXP_ONLY_DIGITS : REGEXP_ONLY_DIGITS_AND_CHARS}
                    pasteTransformer={codeFromPaste}
                    inputMode={digits ? 'numeric' : 'text'}
                    autoComplete="one-time-code"
                    autoFocus={autoFocus}
                    disabled={disabled === true || shutBy(reason)}
                    required={required}
                    aria-invalid={invalid}
                    aria-required={required === true || undefined}
                    aria-describedby={describedBy(id, {
                        help,
                        description,
                        reason,
                        issuesBelow: issuePlacement === 'below' && all.length > 0,
                    })}
                    containerClassName="flex-wrap gap-2"
                >
                    {codeGroups(length, groups).map((places, at) => (
                        <Fragment key={at}>
                            {at > 0 && <InputOTPSeparator />}
                            <InputOTPGroup>
                                {places.map((index) => (
                                    <InputOTPSlot key={index} index={index} aria-invalid={invalid} className="font-mono text-base" />
                                ))}
                            </InputOTPGroup>
                        </Fragment>
                    ))}
                </InputOTP>
            </div>
        </Field>
    )
}

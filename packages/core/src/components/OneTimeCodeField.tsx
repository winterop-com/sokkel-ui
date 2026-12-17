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
    /** A short note beside the label, such as where the code was sent. */
    hint?: string
    /** A sentence between the label and the places: what the question asks. */
    description?: string
    /** A sentence under the places. */
    help?: string
    required?: boolean
    /** How `required` is marked: a star in the label, or the word after it. */
    requiredMark?: RequiredMark
    /** Why the code is refused, as one critical issue, such as the server's word that it is wrong. */
    error?: string | null
    issues?: readonly Issue[]
    /**
     * Where the issues are said: as lines under the places in their ink (`below`, the default, as the
     * places stand narrower than the row), or behind the issue mark at the row's end (`mark`).
     */
    issuePlacement?: IssuePlacement
    issueOpen?: boolean
    onIssueOpenChange?: (open: boolean) => void
    /** The code typed so far, held from outside with `onValueChange`. */
    value?: string
    /** The code it starts with when `value` is not given. */
    defaultValue?: string
    /** Called with the code each time a character is typed, pasted or taken away. */
    onValueChange?: (value: string) => void
    /** Called with the code once every place is filled, such as to send it. */
    onComplete?: (value: string) => void
    /** How many characters the code has. */
    length?: number
    /** How the places are grouped, as `[3, 3]` for two groups of three with a dash between; one group by default. */
    groups?: readonly number[]
    /** What a place takes: `digits`, drawn with the number keyboard, or letters and digits. */
    characters?: 'digits' | 'alphanumeric'
    /**
     * Why the code cannot be typed now: given, the field is shut and says why on hover, focus and a
     * tap, and the reason is its description, as a shut button's is.
     */
    reason?: ReactNode
    disabled?: boolean
    autoFocus?: boolean
    /** Classes for the field, such as its span in a grid. */
    className?: string
    words?: Partial<FieldWords>
}

/**
 * A short code typed into its places, such as the one-time code a sign-in sends: a `Field` with
 * the places inside, wired as `TextField` is. The label names it, the help describes it, and an
 * issue (the server's refusal as `error`) edges every place and is said under them, the reason
 * being the one thing to read on such a form. It takes digits
 * only by default, with the number keyboard on a phone, and says `autocomplete="one-time-code"`, so
 * a phone offers the code from a message; a code pasted whole fills every place, the spaces and dashes
 * it is written with left out. `groups` splits the places with a dash, `onComplete` hears the code
 * once every place is filled, and `reason` shuts it and says why.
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

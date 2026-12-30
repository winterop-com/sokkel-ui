'use client'

import type { CSSProperties, HTMLAttributes, ReactNode } from 'react'

import { cn } from '../lib/cn'
import { Field, type FieldWords, type IssuePlacement, type RequiredMark } from './Field'
import { describedBy, shutBy } from './Field.shared'
import { type Issue } from './IssueMark'
import { worst } from './IssueMark.shared'
import { composing, touchTyping } from '../lib/keys'
import { Input } from './ui/input'
import { Textarea } from './ui/textarea'

export interface TextFieldProps {
    id: string
    label: string
    /** A short note beside the label: a unit, a format or a default. */
    hint?: string
    /** The hint is the name of a key, so it shows in the code face. */
    keyHint?: boolean
    /** A sentence between the label and the input that explains the question. */
    description?: string
    /** A sentence under the input. */
    help?: string
    required?: boolean
    /** How `required` is marked: a star in the label, or the word after it. */
    requiredMark?: RequiredMark
    /** The value that applies when the field is empty, under the input: "Default is 30 minutes". */
    fallback?: string
    /** Why the value is refused, as one critical issue. */
    error?: string | null
    issues?: readonly Issue[]
    /**
     * Where the issues show. `mark` puts them behind the issue mark at the input's end. `below` puts them
     * as lines under the input in their ink, for a short form where the reason is the only thing to read.
     */
    issuePlacement?: IssuePlacement
    issueOpen?: boolean
    onIssueOpenChange?: (open: boolean) => void
    /** Shows the value in the code face, for keys and addresses. */
    mono?: boolean
    /** The label is the name of a key, so it also shows in the code face. */
    monoLabel?: boolean
    numeric?: boolean
    multiline?: boolean
    /** The height of a text area in lines. */
    rows?: number
    /** The maximum number of lines of a text area, which grows with its text. After that, it scrolls. */
    maxRows?: number
    type?: string
    value?: string
    defaultValue?: string | number
    placeholder?: string
    inputMode?: HTMLAttributes<HTMLInputElement>['inputMode']
    autoFocus?: boolean
    autoComplete?: string
    readOnly?: boolean
    /**
     * The app processes the value, for example to add or save it. The text is read only, a spinner shows
     * at the control's end, and the focus stays in the field.
     */
    busy?: boolean
    /**
     * Why the user cannot change the value now. With a reason, the field is disabled and shows the reason
     * on hover, on focus and on a tap. The reason is also its description, as for a disabled button.
     */
    reason?: ReactNode
    disabled?: boolean
    onValueChange?: (value: string) => void
    /** Called when the user presses Enter in an input with one line, unless it is busy. */
    onEnter?: () => void
    /**
     * Called with the text of a text area when `submitKey` submits it. The app then sends the text and
     * empties the field. It is not called while the field is busy, read only or disabled. It is also not
     * called for the Enter that ends a word in an input method.
     */
    onSubmit?: (value: string) => void
    /**
     * The key that submits the text of a text area to `onSubmit`.
     *
     * - `enter`: Enter, with or without ⌘ or Ctrl. Shift+Enter starts a new line. On a touch screen, which
     *   has no Shift, Enter also starts a new line, so add a submit button beside the field.
     * - `modEnter`: only ⌘+Enter or Ctrl+Enter. Enter starts a new line. Use it for a text with several
     *   paragraphs.
     */
    submitKey?: 'enter' | 'modEnter'
    /** Called when the user presses Escape in an input with one line, for example to cancel an edit, unless it is busy. */
    onEscape?: () => void
    onBlur?: () => void
    /** Classes for the field, such as its span in a grid. */
    className?: string
    words?: Partial<FieldWords>
}

/**
 * A text input with a label. It is a `Field` with its input inside. The label names the input, and the
 * help line describes it. An issue marks the input as invalid and gives its edge a color. A form thus
 * gives each of these only one time.
 *
 * `multiline` makes it a text area that grows with its text up to `maxRows` lines, and then scrolls.
 * `mono` shows the value in the code face for keys and addresses, and `monoLabel` also the label.
 * `numeric` uses digits of equal width. `busy` makes the value read only, with a spinner at the control's
 * end while the app adds or saves it. Enter submits a text area with `onSubmit`, or only ⌘+Enter with
 * `submitKey` `modEnter`.
 */
export function TextField({
    id,
    label,
    hint,
    keyHint,
    description,
    help,
    required,
    requiredMark,
    fallback,
    error,
    issues = [],
    issuePlacement,
    issueOpen,
    onIssueOpenChange,
    mono = false,
    monoLabel = false,
    numeric = false,
    multiline = false,
    rows,
    maxRows,
    type,
    value,
    defaultValue,
    placeholder,
    inputMode,
    autoFocus,
    autoComplete,
    readOnly,
    busy = false,
    reason,
    disabled,
    onValueChange,
    onEnter,
    onSubmit,
    submitKey = 'enter',
    onEscape,
    onBlur,
    className,
    words,
}: TextFieldProps) {
    const all: Issue[] = [...(error === undefined || error === null ? [] : [{ tone: 'critical' as const, text: error }]), ...issues]
    const invalid = worst(all) === 'critical' || undefined
    const face = cn(mono && 'font-mono', numeric && 'tabular-nums')
    const shared = {
        id,
        value,
        defaultValue,
        placeholder,
        autoFocus,
        readOnly: readOnly === true || busy || undefined,
        disabled: disabled === true || shutBy(reason) || undefined,
        onBlur,
        'aria-busy': busy || undefined,
        spellCheck: mono ? false : undefined,
        'aria-invalid': invalid,
        'aria-required': required === true || undefined,
        'aria-describedby': describedBy(id, {
            help,
            description,
            fallback,
            reason,
            issuesBelow: issuePlacement === 'below' && all.length > 0,
        }),
    }
    return (
        <Field
            id={id}
            label={label}
            hint={hint}
            keyHint={keyHint}
            description={description}
            help={help}
            fallback={fallback}
            required={required}
            requiredMark={requiredMark}
            issues={all}
            issuePlacement={issuePlacement}
            issueOpen={issueOpen}
            onIssueOpenChange={onIssueOpenChange}
            busy={busy}
            reason={reason}
            className={className}
            words={words}
            mono={monoLabel}
        >
            {multiline ? (
                <Textarea
                    {...shared}
                    rows={rows}
                    className={cn(face, maxRows !== undefined && 'overflow-y-auto')}
                    style={maxRows === undefined ? undefined : linesTall(rows, maxRows)}
                    onChange={(event) => onValueChange?.(event.target.value)}
                    onKeyDown={(event) => {
                        if (onSubmit === undefined || busy || readOnly === true) return
                        if (event.key !== 'Enter' || event.shiftKey || event.altKey || composing(event)) return
                        const held = event.metaKey || event.ctrlKey
                        if (!held && (submitKey === 'modEnter' || touchTyping())) return
                        event.preventDefault()
                        if (!event.repeat) onSubmit(event.currentTarget.value)
                    }}
                />
            ) : (
                <Input
                    {...shared}
                    type={type}
                    inputMode={inputMode}
                    autoComplete={autoComplete}
                    className={face}
                    onChange={(event) => onValueChange?.(event.target.value)}
                    onKeyDown={(event) => {
                        if (busy || composing(event)) return
                        if (event.key === 'Enter' && onEnter !== undefined) onEnter()
                        if (event.key === 'Escape' && onEscape !== undefined) onEscape()
                    }}
                />
            )}
        </Field>
    )
}

/** A text area's room past its padding and border, as the framed text area draws them. */
const FRAME = '1rem + 2px'

/** Holds a growing text area between `rows` lines (fewer than `maxRows`) and `maxRows`, after which it scrolls. */
function linesTall(rows: number | undefined, maxRows: number): CSSProperties {
    const most = Math.max(1, Math.floor(maxRows))
    const least = Math.min(most, Math.max(1, Math.floor(rows ?? 4)))
    return { minHeight: `calc(${String(least)}lh + ${FRAME})`, maxHeight: `calc(${String(most)}lh + ${FRAME})` }
}

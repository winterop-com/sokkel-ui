'use client'

import { Eye, EyeOff, KeyRound } from 'lucide-react'
import { useEffect, useId, useRef, useState, type HTMLInputAutoCompleteAttribute, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import { ISSUE_WITHIN_EDGE } from '../lib/issue-edge'
import { FRAME_BUTTON } from './entry.shared'
import { Field, type FieldWords, type IssuePlacement, type RequiredMark } from './Field'
import { describedBy, shutBy } from './Field.shared'
import { type Issue } from './IssueMark'
import { worst } from './IssueMark.shared'
import { RelativeTime } from './RelativeTime'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { useWords } from '../lib/words'
import { SECRET_FIELD_PART } from './SecretField.shared'

export { SECRET_FIELD_MESSAGES, SECRET_FIELD_PART, SECRET_FIELD_WORDS } from './SecretField.shared'

/** The words of a secret field. */
export interface SecretFieldWords extends FieldWords {
    /** The text for a secret that is set, when the app does not give the time. */
    set: string
    /** The text for a secret that was set at a known time. It gets that time relative to now, as a live node to put in the message. */
    setWhen: (when: ReactNode) => ReactNode
    replace: string
    /**
     * The name of Replace. It gets the field's label as it reads in the middle of a sentence:
     * "Replace password". Thus a screen reader can tell the difference between two sealed secrets.
     */
    replaceLabel: (label: string) => string
    cancel: string
    show: string
    hide: string
}

/** A label as it reads mid-sentence: one that opens on a capitalized word is lowercased there; "API token" stays as it is. */
function midSentence(label: string): string {
    return /^[A-Z][a-z]/.test(label) ? label.charAt(0).toLowerCase() + label.slice(1) : label
}

export interface SecretFieldProps {
    id: string
    label: string
    /** A short note beside the label: a unit, a format or a default. */
    hint?: string
    /** A sentence between the label and the input that explains the question. */
    description?: string
    /** A sentence under the input. */
    help?: string
    required?: boolean
    /** How `required` is marked: a star in the label, or the word after it. */
    requiredMark?: RequiredMark
    /** Why the value is refused, as one critical issue. */
    error?: string | null
    issues?: readonly Issue[]
    issueOpen?: boolean
    /**
     * Where the issues show. `mark` puts them behind the issue mark at the input's end. `below` puts
     * them as lines under the input in their ink, for a short form where the reason is the only thing
     * to read.
     */
    issuePlacement?: IssuePlacement

    onIssueOpenChange?: (open: boolean) => void
    /**
     * The new secret that the user typed, or undefined while there is none. Undefined leaves the
     * current secret unchanged, or gives no secret if none is set. It is never the secret that is
     * already set, because the field does not read that back.
     */
    value?: string
    onValueChange?: (value: string | undefined) => void
    /** A secret is already set in the app's own storage. The field shows it as set and sealed until the user presses Replace. */
    sealed?: boolean
    /** When the secret was set. It shows relative to `now`. */
    setAt?: Date | string
    /** The time from which `setAt` counts. The default is the clock. */
    now?: Date
    /** Starts the field open for a new secret, as after a press on Replace. */
    defaultReplacing?: boolean
    placeholder?: string
    /**
     * What the browser can fill in. The default is `new-password`, for a secret that the user sets.
     * Use `current-password` for a box that asks for an existing one, as in a sign-in or a confirm.
     */
    autoComplete?: HTMLInputAutoCompleteAttribute
    /** Shows the text in the code face, as for keys and tokens. */
    mono?: boolean
    readOnly?: boolean
    /**
     * Why the user cannot change the secret now. With a reason, the field is disabled and shows the
     * reason on hover, on focus and on a tap. The reason is also its description, as for a disabled
     * button.
     */
    reason?: ReactNode
    disabled?: boolean
    onBlur?: () => void
    /** Classes for the field, such as its span in a grid. With `bare`, they are for the frame of the input. */
    className?: string
    /** Shows the field without its label and issue mark, for a form that draws its own around it. `label` names the input. */
    bare?: boolean
    words?: Partial<SecretFieldWords>
}

/**
 * A secret that a form sets but never reads back, such as the token or password of a connection. When
 * no secret is set, it is a masked input with Show. When a secret is already set (`sealed`), the
 * field shows that, masked, and with `setAt` also when it was set. The secret stays unchanged unless
 * the user presses Replace. Replace opens an empty input for the new secret. Cancel (or Escape) seals
 * the field again and removes the typed text.
 *
 * The value is the new secret, or undefined for none. Thus a form can tell an unchanged secret from a
 * new one, and leave it out of the submit. `SchemaForm` uses this field for a `writeOnly` property.
 * The field is sealed where `sealed` of `useSchemaForm` tells that a secret is set.
 */
export function SecretField({
    id,
    label,
    hint,
    description,
    help,
    required,
    requiredMark,
    error,
    issues: given = [],
    issuePlacement,
    issueOpen,
    onIssueOpenChange,
    value,
    onValueChange,
    sealed = false,
    setAt,
    now,
    defaultReplacing = false,
    placeholder,
    autoComplete = 'new-password',
    mono = true,
    readOnly = false,
    reason,
    disabled: off = false,
    onBlur,
    className,
    bare = false,
    words: givenWords,
}: SecretFieldProps) {
    const words = useWords(SECRET_FIELD_PART, givenWords)
    const disabled = off || shutBy(reason)
    const [replacing, setReplacing] = useState(defaultReplacing)
    const [shown, setShown] = useState(false)
    const open = !sealed || replacing || value !== undefined
    const statusId = useId()
    const input = useRef<HTMLInputElement>(null)
    const replace = useRef<HTMLButtonElement>(null)
    // Where the focus goes as the field opens or seals, once the other control is drawn.
    const moved = useRef<'input' | 'replace' | null>(null)
    useEffect(() => {
        if (moved.current === 'input') input.current?.focus()
        if (moved.current === 'replace') replace.current?.focus()
        moved.current = null
    }, [open])

    const issues: Issue[] = [...(error === undefined || error === null ? [] : [{ tone: 'critical' as const, text: error }]), ...given]
    const tone = worst(issues)
    const editable = !readOnly && !disabled
    const seal = () => {
        moved.current = 'replace'
        setReplacing(false)
        setShown(false)
        onValueChange?.(undefined)
    }

    const frame = (
        <div
            data-slot="secret-field"
            onPointerDown={(event) => {
                if (!open || (event.target as HTMLElement).closest('button,input,time') !== null) return
                event.preventDefault()
                input.current?.focus()
            }}
            className={cn(
                'flex h-(--density-control) w-full min-w-0 items-center gap-1 rounded-control border border-input bg-field pr-1 pl-2.5 text-base transition-colors max-md:min-h-finger md:text-sm',
                open ? 'cursor-text focus-within:border-ring focus-within:ring-1 focus-within:ring-ring' : 'bg-muted/40',
                disabled && 'cursor-not-allowed bg-input/50 opacity-disabled',
                tone !== null && ISSUE_WITHIN_EDGE[tone],
                bare && className,
            )}
        >
            {open ? (
                <>
                    <Input
                        bare
                        ref={input}
                        id={id}
                        type={shown ? 'text' : 'password'}
                        value={value ?? ''}
                        placeholder={placeholder}
                        autoComplete={autoComplete}
                        spellCheck={false}
                        readOnly={readOnly}
                        disabled={disabled}
                        aria-label={bare && label !== '' ? label : undefined}
                        aria-invalid={tone === 'critical' || undefined}
                        aria-describedby={describedBy(id, {
                            help,
                            description,
                            reason: bare ? undefined : reason,
                            issuesBelow: !bare && issuePlacement === 'below' && issues.length > 0,
                        })}
                        onChange={(event) => onValueChange?.(event.target.value === '' ? undefined : event.target.value)}
                        onKeyDown={(event) => {
                            if (event.key === 'Escape' && sealed && editable) {
                                event.preventDefault()
                                seal()
                            }
                        }}
                        onBlur={onBlur}
                        className={cn('h-full min-w-0 flex-1', mono && 'font-mono')}
                    />
                    {editable && (
                        <button
                            type="button"
                            aria-label={shown ? words.hide : words.show}
                            aria-pressed={shown}
                            title={shown ? words.hide : words.show}
                            className={FRAME_BUTTON}
                            onClick={() => setShown(!shown)}
                        >
                            {shown ? <EyeOff className="size-3.5" aria-hidden /> : <Eye className="size-3.5" aria-hidden />}
                        </button>
                    )}
                    {sealed && editable && (
                        <Button type="button" variant="ghost" size="xs" onClick={seal}>
                            {words.cancel}
                        </Button>
                    )}
                </>
            ) : (
                <>
                    <KeyRound className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                    <span className="shrink-0 font-mono tracking-widest text-muted-foreground select-none" aria-hidden>
                        ••••••••
                    </span>
                    <span id={statusId} className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
                        {setAt === undefined ? words.set : words.setWhen(<RelativeTime date={setAt} now={now} />)}
                    </span>
                    {editable ? (
                        <Button
                            ref={replace}
                            id={id}
                            type="button"
                            variant="ghost"
                            size="xs"
                            // Named for itself, not by the field's label, which points at it.
                            aria-label={label === '' ? words.replace : words.replaceLabel(midSentence(label))}
                            aria-describedby={statusId}
                            onClick={() => {
                                moved.current = 'input'
                                setReplacing(true)
                            }}
                            onBlur={onBlur}
                        >
                            {words.replace}
                        </Button>
                    ) : (
                        <span id={id} tabIndex={-1} />
                    )}
                </>
            )}
        </div>
    )
    if (bare) return frame
    return (
        <Field
            id={id}
            label={label}
            hint={hint}
            description={description}
            help={help}
            required={required}
            requiredMark={requiredMark}
            words={words}
            issues={issues}
            issuePlacement={issuePlacement}
            issueOpen={issueOpen}
            onIssueOpenChange={onIssueOpenChange}
            reason={reason}
            className={className}
        >
            {frame}
        </Field>
    )
}

'use client'

import { useEffect, useId, useRef, useState, type ReactNode } from 'react'

import { DialogShell } from './DialogShell'
import { ProblemLine } from './ProseText'
import { SecretField } from './SecretField'
import { TextField } from './TextField'
import { composing } from '../lib/keys'
import { useWords } from '../lib/words'
import { PROMPT_DIALOG_PART } from './PromptDialog.shared'

export { PROMPT_DIALOG_PART, PROMPT_DIALOG_WORDS } from './PromptDialog.shared'

/** The words of a prompt dialog. */
export interface PromptDialogWords {
    submit: string
    /** The text of Submit while an async `onSubmit` runs. */
    submitting: string
    cancel: string
    /** Why Submit is disabled while the field is empty. */
    empty: string
    /** The text when `onSubmit` fails without a message of its own. */
    failed: string
}

export interface PromptDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    /** The question: "New project", "API token for api". */
    title: ReactNode
    /** One line under the title that explains the use of the value. */
    description?: ReactNode
    /** The field's label. */
    label: string
    /** A short note beside the label: a unit, a format. */
    hint?: string
    /** A sentence under the input. */
    help?: string
    placeholder?: string
    /** The text in the field each time that the dialog opens. The default is empty. */
    defaultValue?: string
    /** The value is a secret. The field is then the library's `SecretField`, masked, with Show and Hide. */
    secret?: boolean
    /** Shows the value in the code face, for codes, keys and addresses. A secret always has it. */
    mono?: boolean
    /** Permits an empty value. By default, Submit is disabled while the field is empty. */
    allowEmpty?: boolean
    /** The submit deletes something or cannot be undone. Submit then has the destructive look. */
    destructive?: boolean
    /**
     * Returns why the value is refused, or nothing. The issue is under the field, and shows after a
     * person types something or presses Submit. While there is an issue, Submit is disabled.
     */
    validate?: (value: string) => string | null | undefined
    /**
     * Takes the value. The dialog closes when it returns, or when its promise resolves. While the
     * promise runs, the dialog is busy. If the promise rejects, the dialog stays open and shows the
     * reason above the buttons: the error's message or `words.failed`.
     */
    onSubmit: (value: string) => void | Promise<void>
    /** Makes the dialog busy from the app, for example while the app's own request for the value runs. */
    busy?: boolean
    /** A failure from the app, above the buttons, in place of the dialog's own. */
    error?: ReactNode
    words?: Partial<PromptDialogWords>
}

/** What a failed submit says: an error's message, a string as it is, else nothing of its own. */
function sayFailure(failure: unknown): string | undefined {
    if (failure instanceof Error && failure.message !== '') return failure.message
    if (typeof failure === 'string' && failure !== '') return failure
    return undefined
}

/**
 * A dialog that asks for one value. It has a title, an optional line under it, one field, and
 * Cancel and Submit. The field is a `TextField`, or a `SecretField` with `secret`. It starts from
 * `defaultValue` each time that the dialog opens. Enter in the field submits.
 *
 * `validate` gives the issue under the field, as fields show issues. It also disables Submit, with
 * the issue as the reason. An empty field also disables Submit unless `allowEmpty` is set. While an
 * async `onSubmit` runs, the dialog is busy (`DialogShell`'s busy confirm). If it fails, the dialog
 * stays open and shows the reason above the buttons in a `ProblemLine`.
 */
export function PromptDialog({
    open,
    onOpenChange,
    title,
    description,
    label,
    hint,
    help,
    placeholder,
    defaultValue = '',
    secret = false,
    mono = false,
    allowEmpty = false,
    destructive = false,
    validate,
    onSubmit,
    busy: held = false,
    error,
    words: given,
}: PromptDialogProps) {
    const words = useWords(PROMPT_DIALOG_PART, given)
    const id = useId()
    const [value, setValue] = useState(defaultValue)
    const [tried, setTried] = useState(false)
    const [sending, setSending] = useState(false)
    const [failure, setFailure] = useState<string | null>(null)
    // Each opening is a round: a submit that settles after its round has closed changes nothing.
    const round = useRef(0)
    useEffect(() => {
        if (!open) return
        round.current += 1
        setValue(defaultValue)
        setTried(false)
        setSending(false)
        setFailure(null)
    }, [open])

    const busy = held || sending
    const issue = validate !== undefined && (tried || value !== '') ? (validate(value) ?? null) : null
    const why = value === '' && !allowEmpty ? words.empty : (issue ?? undefined)

    const submit = () => {
        setTried(true)
        if (busy || why !== undefined) return
        const mine = round.current
        setFailure(null)
        let answer: void | Promise<void>
        try {
            answer = onSubmit(value)
        } catch (thrown) {
            setFailure(sayFailure(thrown) ?? words.failed)
            return
        }
        if (answer === undefined) {
            onOpenChange(false)
            return
        }
        setSending(true)
        Promise.resolve(answer).then(
            () => {
                if (round.current !== mine) return
                setSending(false)
                onOpenChange(false)
            },
            (thrown: unknown) => {
                if (round.current !== mine) return
                setSending(false)
                setFailure(sayFailure(thrown) ?? words.failed)
            },
        )
    }

    const said = error ?? failure
    return (
        <DialogShell
            open={open}
            onOpenChange={onOpenChange}
            width="sm"
            phone="fit"
            title={title}
            description={description}
            confirm={{ label: words.submit, busyLabel: words.submitting, busy, why, destructive, onConfirm: submit }}
            status={said === null || said === undefined ? undefined : <ProblemLine>{said}</ProblemLine>}
            words={{ cancel: words.cancel }}
        >
            <div
                onKeyDown={(event) => {
                    if (event.key !== 'Enter' || composing(event)) return
                    if (!(event.target instanceof HTMLInputElement)) return
                    event.preventDefault()
                    submit()
                }}
            >
                {secret ? (
                    <SecretField
                        id={id}
                        label={label}
                        hint={hint}
                        help={help}
                        placeholder={placeholder}
                        value={value === '' ? undefined : value}
                        onValueChange={(next) => setValue(next ?? '')}
                        error={issue}
                        readOnly={busy}
                    />
                ) : (
                    <TextField
                        id={id}
                        label={label}
                        hint={hint}
                        help={help}
                        placeholder={placeholder}
                        value={value}
                        onValueChange={setValue}
                        error={issue}
                        mono={mono}
                        readOnly={busy}
                    />
                )}
            </div>
        </DialogShell>
    )
}

'use client'

import { Check } from 'lucide-react'
import { useEffect, useId, useState, type ReactNode } from 'react'

import { DialogShell } from './DialogShell'
import { Input } from './ui/input'
import { composing } from '../lib/keys'
import { useWords } from '../lib/words'
import { TYPED_CONFIRM_PART } from './TypedConfirmDialog.shared'

export { TYPED_CONFIRM_MESSAGES, TYPED_CONFIRM_PART, TYPED_CONFIRM_WORDS } from './TypedConfirmDialog.shared'

export interface TypedConfirmWords {
    /** The line above the input, with the code to type in the code face. */
    prompt: (code: ReactNode) => ReactNode
    /** Why the confirm button is disabled until the user types the code. */
    why: string
    cancel: string
}

export interface TypedConfirmDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    question: ReactNode
    detail?: ReactNode
    /** The code of the item, which the user must type. */
    code: string
    confirm: { label: string; onConfirm: () => void; busy?: boolean; busyLabel?: string }
    children?: ReactNode
    words?: Partial<TypedConfirmWords>
}

/**
 * A confirm for an action that the user cannot undo. The confirm button is disabled until the user
 * types the exact code of the item. The body above the input shows what else the action removes,
 * such as a `ConsequenceList`. The typed text is cleared each time the dialog opens.
 */
export function TypedConfirmDialog({
    open,
    onOpenChange,
    question,
    detail,
    code,
    confirm,
    children,
    words: given,
}: TypedConfirmDialogProps) {
    const words = useWords(TYPED_CONFIRM_PART, given)
    const id = useId()
    const [typed, setTyped] = useState('')
    useEffect(() => {
        if (open) setTyped('')
    }, [open])
    const matches = typed === code
    return (
        <DialogShell
            open={open}
            onOpenChange={onOpenChange}
            title={question}
            description={detail}
            confirm={{ ...confirm, destructive: true, why: matches ? undefined : words.why }}
            words={{ cancel: words.cancel }}
        >
            {children}
            <div className="flex flex-col gap-1.5">
                <label htmlFor={id} className="text-sm">
                    {words.prompt(<span className="rounded-sm bg-muted px-1 py-0.5 font-mono text-xs select-all">{code}</span>)}
                </label>
                <div className="relative">
                    <Input
                        id={id}
                        value={typed}
                        onChange={(event) => setTyped(event.target.value)}
                        onKeyDown={(event) => {
                            if (event.key === 'Enter' && !composing(event) && matches && confirm.busy !== true) confirm.onConfirm()
                        }}
                        disabled={confirm.busy === true}
                        placeholder={code}
                        spellCheck={false}
                        autoCapitalize="off"
                        autoComplete="off"
                        className="pr-9 font-mono"
                    />
                    {matches && <Check className="absolute inset-y-0 right-2.5 my-auto size-4 text-good-ink" aria-hidden />}
                </div>
            </div>
        </DialogShell>
    )
}

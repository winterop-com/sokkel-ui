'use client'

import { TriangleAlert } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import { CopyButton } from './CopyButton'
import { useWords } from '../lib/words'
import { SECRET_REVEAL_PART } from './SecretReveal.shared'

export { SECRET_REVEAL_PART, SECRET_REVEAL_WORDS } from './SecretReveal.shared'

export interface SecretRevealWords {
    /** The name of the value when the label is not plain text. */
    secret: string
    warning: string
    copy: string
    copied: string
}

export interface SecretRevealProps {
    value: string
    /** What the secret is, above the value: the name of the token. */
    label?: ReactNode
    /** A line after the warning: where to put the secret, or how to use it. */
    note?: ReactNode
    className?: string
    words?: Partial<SecretRevealWords>
    /** Moves the focus to the value when it appears. Use it after a create action that removed the element with the focus. */
    autoFocus?: boolean
}

/**
 * A secret that shows only one time, when it is created: an API token, a signing key or a recovery
 * code. The full value is in the code face. It wraps and is never cut, so that the user can check
 * all of it. A copy button is beside it, and a warning under it tells that it will not show again.
 * A label above it tells what the secret is.
 */
export function SecretReveal({ value, label, note, className, words: given, autoFocus = false }: SecretRevealProps) {
    const words = useWords(SECRET_REVEAL_PART, given)
    const code = useRef<HTMLElement>(null)
    useEffect(() => {
        if (autoFocus) code.current?.focus()
    }, [autoFocus])
    return (
        <div className={cn('flex flex-col gap-2', className)}>
            {label !== undefined && <span className="text-sm font-medium">{label}</span>}
            <div className="flex items-start gap-1 rounded-control border border-border-strong bg-panel-ground py-1 pr-1 pl-3 has-[code:focus-visible]:border-ring">
                <code
                    ref={code}
                    data-secret=""
                    tabIndex={0}
                    role="textbox"
                    aria-readonly="true"
                    aria-label={typeof label === 'string' ? label : words.secret}
                    className="min-w-0 flex-1 py-1 font-mono text-sm break-all outline-none select-all"
                >
                    {value}
                </code>
                <CopyButton value={value} words={{ copy: words.copy, copied: words.copied }} />
            </div>
            <p role="status" className="flex items-start gap-1.5 text-xs text-warning-ink">
                <TriangleAlert className="mt-px size-3.5 shrink-0" aria-hidden />
                <span>
                    {words.warning}
                    {note !== undefined && <span className="text-muted-foreground"> {note}</span>}
                </span>
            </p>
        </div>
    )
}

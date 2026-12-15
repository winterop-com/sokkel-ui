'use client'

import type { ReactNode } from 'react'

import { cn } from '../lib/cn'
import { useWords } from '../lib/words'
import { CopyButton, type CopyButtonWords } from './CopyButton'
import { CODE_READOUT_PART, codeChunks, spokenCode } from './CodeReadout.shared'

export { CODE_READOUT_PART, CODE_READOUT_WORDS, codeChunks, spokenCode } from './CodeReadout.shared'

/** The words a read-out code says: the word for a code that no longer works, and its copy button's. */
export interface CodeReadoutWords extends CopyButtonWords {
    /** Beside the label once the code no longer works. */
    expired: string
}

export interface CodeReadoutProps {
    /** The code, as it is typed: `481226`, `H4RB-7Q2X`. */
    value: string
    /** What the code is for: "Pickup code", "Pairing code". */
    label: ReactNode
    /** A line under the code: what to do with it, or how long it works. */
    note?: ReactNode
    /** The characters in groups of this many with room between them, as `481 226`; one group without it. */
    group?: number
    /** The code no longer works: drawn quiet, without its copy button, the word `expired` beside the label. */
    expired?: boolean
    /** A button that copies the code. */
    copy?: boolean
    /** `lg` draws the code at the display size, the one thing on a screen to read out. */
    size?: 'md' | 'lg'
    /** `plain` sits in whatever holds it; `tile` is a card of its own, as a `Stat` tile is. */
    variant?: 'plain' | 'tile'
    words?: Partial<CodeReadoutWords>
    className?: string
}

/**
 * A short code shown to be read out or typed by hand elsewhere, such as a pairing or a pickup code:
 * large in the code face, its characters spaced and, with `group`, set in groups, with its label
 * over it, a button that copies it at the label's end, and a `note` under it. A screen reader hears it one character at
 * a time. `expired` draws a code that no longer works quiet, without the copy button, and says so
 * beside the label. For a secret shown once and then kept, `SecretReveal` is the part.
 */
export function CodeReadout({
    value,
    label,
    note,
    group,
    expired = false,
    copy = true,
    size = 'md',
    variant = 'plain',
    words: said,
    className,
}: CodeReadoutProps) {
    const words = useWords(CODE_READOUT_PART, said)
    const tile = variant === 'tile'
    return (
        <div
            data-expired={expired || undefined}
            className={cn(
                'flex min-w-0 flex-col gap-1',
                tile && 'rounded-surface border border-border-strong bg-card p-4 text-card-foreground',
                className,
            )}
        >
            <div className="flex min-w-0 items-center gap-2">
                <span
                    className={cn(
                        'flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2',
                        tile ? 'text-label text-foreground' : 'text-xs text-muted-foreground',
                    )}
                >
                    <span className="min-w-0">{label}</span>
                    {expired && <span className="text-xs font-medium text-muted-foreground">{words.expired}</span>}
                </span>
                {copy && !expired && (
                    <CopyButton value={value} size="xs" words={{ copy: words.copy, copied: words.copied }} className="-my-1 shrink-0" />
                )}
            </div>
            <span className="sr-only">{spokenCode(value)}</span>
            <span
                aria-hidden
                className={cn(
                    'flex min-w-0 flex-wrap gap-x-[0.5em] font-mono tracking-widest tabular-nums',
                    size === 'lg' ? 'text-statistic-hero' : 'text-statistic',
                    expired ? 'text-faint' : 'text-foreground',
                    tile && 'mt-1',
                )}
            >
                {codeChunks(value, group).map((chunk, at) => (
                    <span key={at} className="whitespace-nowrap">
                        {chunk}
                    </span>
                ))}
            </span>
            {note !== undefined && <span className={cn('text-pretty text-muted-foreground', tile ? 'text-help' : 'text-xs')}>{note}</span>}
        </div>
    )
}

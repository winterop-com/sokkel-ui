'use client'

import type { ReactNode } from 'react'

import { cn } from '../lib/cn'
import { useWords } from '../lib/words'
import { CopyButton, type CopyButtonWords } from './CopyButton'
import { CODE_READOUT_PART, codeChunks, spokenCode } from './CodeReadout.shared'

export { CODE_READOUT_PART, CODE_READOUT_WORDS, codeChunks, spokenCode } from './CodeReadout.shared'

/** The words of a code readout: the word for a code that no longer works, and the words of its copy button. */
export interface CodeReadoutWords extends CopyButtonWords {
    /** The word beside the label after the code stops working. */
    expired: string
}

export interface CodeReadoutProps {
    /** The code, as a person types it: `481226`, `H4RB-7Q2X`. */
    value: string
    /** What the code is for: "Pickup code", "Pairing code". */
    label: ReactNode
    /** A line below the code: what to do with it, or how long it works. */
    note?: ReactNode
    /** The number of characters in a group, with space between the groups, as in `481 226`. Without it there is one group. */
    group?: number
    /** The code no longer works. It is quiet and has no copy button, and the word `expired` is beside the label. */
    expired?: boolean
    /** Adds a button that copies the code. */
    copy?: boolean
    /** `lg` draws the code at the display size, for a code that is the main thing on a screen. */
    size?: 'md' | 'lg'
    /** `plain` has no box of its own. `tile` is a separate card, as a `Stat` tile is. */
    variant?: 'plain' | 'tile'
    words?: Partial<CodeReadoutWords>
    className?: string
}

/**
 * A short code that a person reads aloud or types by hand elsewhere, such as a pairing or a pickup code. The
 * code is large and in the code face, with space between its characters. With `group`, the characters are in
 * groups. The label is above the code, with a copy button at its end, and a `note` is below. A screen reader
 * reads the code one character at a time.
 *
 * `expired` is for a code that no longer works. The code is then quiet, has no copy button, and says so
 * beside the label. For a secret that shows one time and is then kept, use `SecretReveal`.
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

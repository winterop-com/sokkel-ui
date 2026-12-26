import type { ReactNode } from 'react'

import { cn } from '../lib/cn'

/** The color of a note in the foot strip. A live event is information, and not a warning. */
export type StatusTone = 'quiet' | 'live' | 'warn' | 'error'

// A quiet note and the facts at the right take the foot's own ink, which a theme may set.
const TONE: Record<StatusTone, string> = {
    quiet: 'text-page-foot-ink',
    live: 'text-info-ink',
    warn: 'text-warning-ink',
    error: 'text-critical-ink',
}

/**
 * The foot strip of a status line. It has the foot height of the shell, the background of the foot
 * under its line, and a side padding of 12.
 */
export const STATUS_STRIP =
    'flex h-shell-foot w-full min-w-0 shrink-0 items-center gap-3 border-t border-page-foot-line bg-page-foot-ground px-3 text-xs text-page-foot-ink'

export interface StatusLineProps {
    note?: ReactNode
    tone?: StatusTone
    /** Shows a dot before the note that pulses, for something that happens now. */
    live?: boolean
    /** Identifiers and counts at the right end, each a `StatusItem`. */
    children?: ReactNode
}

/**
 * The foot strip of the shell, which shows what the screen does. It has a short note at the left and
 * identifiers at the right, in one row with a fixed height. It draws the strip itself, with the foot
 * height of the shell and the background of the foot under its line. Thus the shell only gives it its
 * space, and a strip outside a shell looks the same.
 *
 * Use it for short facts, and never for a sentence, because it does not grow. Where the row is too
 * narrow, the note is cut first. If that is not sufficient, the facts are also cut. They can take
 * most of the row.
 */
export function StatusLine({ note, tone = 'quiet', live = false, children }: StatusLineProps) {
    return (
        <div className={STATUS_STRIP}>
            {note !== undefined && (
                <span className={cn('flex min-w-0 items-center gap-2', TONE[tone])}>
                    {live && (
                        <span className="relative flex size-2 shrink-0" aria-hidden>
                            <span className="absolute inline-flex size-full animate-ping rounded-full bg-current opacity-50" />
                            <span className="relative inline-flex size-2 rounded-full bg-current" />
                        </span>
                    )}
                    <span className="truncate">{note}</span>
                </span>
            )}
            <div className="flex-1" />
            {children !== undefined && (
                // Facts that do not fit wrap onto a row out of sight, so only whole facts show.
                <div className="flex h-shell-foot max-w-[70%] min-w-0 shrink-0 flex-wrap content-start items-center justify-end gap-x-3 overflow-hidden text-page-foot-ink [&>*]:h-shell-foot">
                    {children}
                </div>
            )}
        </div>
    )
}

export interface StatusItemProps {
    label?: string
    children: ReactNode
    code?: boolean
}

/**
 * One fact at the right end of the foot strip. With `code`, it is an identifier in the code face. A
 * fact keeps its full width. If there is no space for a fact, it does not show, from the last one, so
 * that only complete facts show. If there is only one fact and the strip is too narrow for it, its
 * value is cut inside its own box.
 */
export function StatusItem({ label, children, code = false }: StatusItemProps) {
    return (
        <span className="flex min-w-0 items-center gap-1.5 overflow-hidden whitespace-nowrap">
            {label !== undefined && <span className="shrink-0 text-muted-foreground">{label}</span>}
            <span className={cn('min-w-0 truncate', code && 'font-mono text-foreground')}>{children}</span>
        </span>
    )
}

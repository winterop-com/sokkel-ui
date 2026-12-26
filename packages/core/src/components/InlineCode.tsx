import { cn } from '../lib/cn'

/** The ink and background tint of an inline code value: plain, muted, or one of the status tones. */
export type InlineCodeTone = 'neutral' | 'muted' | 'critical' | 'warning' | 'info' | 'good'

const INK: Record<InlineCodeTone, string> = {
    neutral: 'text-foreground',
    muted: 'text-muted-foreground',
    critical: 'text-critical-ink',
    warning: 'text-warning-ink',
    info: 'text-info-ink',
    good: 'text-good-ink',
}

const WASH: Record<InlineCodeTone, string> = {
    neutral: 'bg-muted',
    muted: 'bg-muted',
    critical: 'bg-critical/12',
    warning: 'bg-warning/12',
    info: 'bg-info/12',
    good: 'bg-good/12',
}

const SIZE = { xs: 'text-xs', sm: 'text-sm' } as const

export interface InlineCodeProps {
    /** The value, on one line. When it does not fit, its title has the full value. */
    value: string
    tone?: InlineCodeTone
    /** Removes the background tint and its padding, and keeps the tone's ink. Use it for a value beside a title or in a line of facts. */
    bare?: boolean
    /** The size of the text. Without it, the value has the size of the text around it. */
    size?: keyof typeof SIZE
    className?: string
}

/**
 * A one-line value in the code face on a light tint, such as a run id, a host, a path or a command.
 * It never wraps. A value that is wider than its room is cut short with an ellipsis, and its title
 * has the full value. `tone` gives it the color of a status tone, for a value that is itself a
 * state. `bare` removes the background tint, and `size` sets a different size from the text around
 * it.
 */
export function InlineCode({ value, tone = 'neutral', bare = false, size, className }: InlineCodeProps) {
    return (
        <code
            title={value}
            data-tone={tone}
            className={cn(
                'inline-block max-w-full min-w-0 truncate align-bottom font-mono',
                !bare && 'rounded-mini px-1',
                !bare && WASH[tone],
                INK[tone],
                size !== undefined && SIZE[size],
                className,
            )}
        >
            {value}
        </code>
    )
}

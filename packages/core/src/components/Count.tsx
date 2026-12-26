import { cn } from '../lib/cn'

const SIZE = {
    sm: 'h-4 min-w-4 text-2xs',
    md: 'h-5 min-w-5 text-xs',
} as const

const TONE = {
    critical: 'bg-critical font-semibold text-critical-foreground',
    quiet: 'bg-secondary font-medium text-muted-foreground',
} as const

/** What a count is for: things that wait, on the critical color, or a quiet number of items. */
export type CountTone = keyof typeof TONE

export interface CountProps {
    value: number
    max?: number
    label?: string
    size?: keyof typeof SIZE
    shape?: 'square' | 'round'
    /** `critical`, the default, is for things that wait. `quiet` is for the number of items in a group. */
    tone?: CountTone
    className?: string
}

/**
 * A count of things that wait, such as unread messages, on the critical color. With `tone="quiet"`,
 * it is the number of entries in a group. Above `max` it shows `99+`. When the count is on top of an
 * icon, the caller sets its position. `sm` is the small count at the corner of an icon in a narrow
 * strip. `round` is a round badge on an icon, which becomes a capsule with more than one digit.
 */
export function Count({ value, max = 99, label, size = 'md', shape = 'square', tone = 'critical', className }: CountProps) {
    return (
        <span
            aria-label={label}
            data-tone={tone}
            className={cn(
                'flex items-center justify-center px-1 tabular-nums',
                TONE[tone],
                SIZE[size],
                shape === 'round' ? 'rounded-full' : 'rounded-mini',
                'leading-none',
                className,
            )}
        >
            {value > max ? `${String(max)}+` : value}
        </span>
    )
}

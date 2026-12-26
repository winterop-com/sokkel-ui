'use client'

import { IconButton } from './IconButton'
import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '../lib/cn'
import { useWords } from '../lib/words'
import { BANNER_PART } from './Banner.shared'

export { BANNER_PART, BANNER_WORDS } from './Banner.shared'

export type BannerTone = 'critical' | 'warning' | 'info' | 'good'

const TONE: Record<BannerTone, string> = {
    critical: 'border-critical/35 bg-critical/12 text-critical-ink',
    warning: 'border-warning/35 bg-warning/12 text-warning-ink',
    info: 'border-info/35 bg-info/12 text-info-ink',
    good: 'border-good/35 bg-good/12 text-good-ink',
}

const ICON: Record<BannerTone, typeof Info> = { critical: CircleAlert, warning: TriangleAlert, info: Info, good: CircleCheck }

/** The words of a banner. */
export interface BannerWords {
    dismiss: string
}

export interface BannerProps {
    tone?: BannerTone
    icon?: ReactNode
    actions?: ReactNode
    /** Whether the banner shows, when the app controls it. With false, the component draws nothing. */
    open?: boolean
    /** Called with false from the dismiss button. The button shows only with this prop. */
    onOpenChange?: (open: boolean) => void
    className?: string
    words?: Partial<BannerWords>
    children: ReactNode
}

/**
 * A strip across the top of a screen or the app for a state that continues until it changes.
 * Examples are a server that does not answer, a read-only instance and a pending upgrade. It is one
 * line where that fits. On a phone the words wrap, so that no necessary text is lost, and the
 * actions move below them.
 *
 * For other messages, use a different part:
 *
 * - for a failed read of the page's own data, a `PageState`
 * - for one failure, beside the thing that it is about, a `Problem`
 * - for a note about the content, a `Callout`
 * - for the result of an action, a toast
 */
export function Banner({ tone = 'info', icon, actions, open = true, onOpenChange, className, words: given, children }: BannerProps) {
    const words = useWords(BANNER_PART, given)
    if (!open) return null
    const Icon = ICON[tone]
    return (
        <div
            role={tone === 'critical' ? 'alert' : 'status'}
            className={cn('flex shrink-0 flex-wrap items-center gap-x-2 gap-y-1 border-b px-3 py-1.5', TONE[tone], className)}
        >
            {icon ?? <Icon className="size-4 shrink-0" aria-hidden />}
            <p className="min-w-0 flex-1 basis-3xs text-sm">{children}</p>
            {actions !== undefined && <div className="ms-auto flex shrink-0 items-center gap-2">{actions}</div>}
            {onOpenChange !== undefined && (
                <IconButton
                    label={words.dismiss}
                    className={cn('shrink-0 text-current', actions === undefined && 'ms-auto')}
                    onClick={() => onOpenChange(false)}
                >
                    <X aria-hidden />
                </IconButton>
            )}
        </div>
    )
}

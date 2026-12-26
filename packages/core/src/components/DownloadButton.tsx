'use client'

import { Check, Download, Pause, Play, X } from 'lucide-react'
import { useEffect, useState } from 'react'

import { cn } from '../lib/cn'
import { percentShare, type PercentEdge } from '../lib/percent.shared'
import { IconButton } from './IconButton'
import { Button } from './ui/button'
import { buttonVariants } from './ui/button.shared'
import { ProgressRing } from './ui/progress-ring'
import { useWords } from '../lib/words'
import { DOWNLOAD_BUTTON_PART, downloadShare } from './DownloadButton.shared'

export { DOWNLOAD_BUTTON_MESSAGES, DOWNLOAD_BUTTON_PART, DOWNLOAD_BUTTON_WORDS, downloadShare } from './DownloadButton.shared'

/** The state of a download: not started, in progress, paused, or complete and kept on the device. */
export type DownloadState = 'idle' | 'running' | 'paused' | 'kept'

export interface DownloadButtonWords {
    download: string
    /** The text of a running download, from the number of parts received and the total. */
    progress: (count: number, total: number) => string
    /**
     * The text of a running download that has a share and no count. It gets the share from 0 to 1
     * and its edge (`percentShare`), so that it reads as `formatPercent` writes it: `<1%` and
     * `>99%` at the edges.
     */
    share: (value: number, edge: PercentEdge) => string
    /** The text of a running download with no count and no share. */
    running: string
    /** The text of a paused download. */
    paused: string
    pause: string
    resume: string
    cancel: string
    kept: string
    /** The text of a kept copy after the first press to remove it, while it waits for the second press. */
    remove: string
    /** The kept button's name with `onRemove`, also after the first press. */
    removeLabel: string
    removeArmedLabel: string
}

/** How long a first press to remove stays armed, in milliseconds. */
const ARMED_FOR = 4000

export interface DownloadButtonProps {
    state: DownloadState
    count?: number
    total?: number
    /** The completed share, from 0 to 1, when there are no parts to count. */
    value?: number
    onDownload?: () => void
    onCancel?: () => void
    /** Adds a pause button beside a running download. The app then sets the state to `paused`. */
    onPause?: () => void
    /** Adds a resume button beside a paused download. */
    onResume?: () => void
    onOpen?: () => void
    /** Removes the kept copy, after a second press that confirms it. */
    onRemove?: () => void
    /** Details of the kept copy, shown on hover, such as its size and where it is kept. */
    keptDetail?: string
    /** Why the last download failed, shown on hover of the idle button. */
    error?: string
    /** Shows only the icon: always, or only on a phone. */
    compact?: boolean | 'narrow'
    /** Starts as if the first press to remove was made, and waits for the second press. */
    defaultArmed?: boolean
    variant?: 'default' | 'outline' | 'secondary' | 'ghost'
    size?: 'sm' | 'md' | 'lg'
    className?: string
    words?: Partial<DownloadButtonWords>
}

/**
 * A button that downloads something to keep. The app gives its state in `state`:
 * - Idle: the button shows Download.
 * - Running: a `ProgressRing` fills. The text gives the parts received and the total (`count` and
 *   `total`), or the completed share (`value` alone, for bytes). A button beside it cancels, and
 *   with `onPause` another button pauses.
 * - Paused: the ring stays where it stopped and the text is Paused. There are buttons to resume
 *   (`onResume`) and to cancel.
 * - Kept: the button shows Kept with a check. A press calls `onOpen` to show the kept copy, or
 *   downloads again when `onOpen` is not given.
 *
 * With `onRemove`, a person removes a kept copy with two presses. The first press arms the button:
 * it shows Remove? in the critical ink for a few seconds or until it loses focus. The second press
 * calls `onRemove`.
 *
 * `keptDetail` shows details of the kept copy on hover, such as its size and where it is. `error`
 * shows on hover why the last try failed, and tints the idle button. `compact` shows only the icon,
 * always or only on a phone (`"narrow"`). A screen reader still gets the words.
 */
export function DownloadButton({
    state,
    count,
    total,
    value,
    onDownload,
    onCancel,
    onPause,
    onResume,
    onOpen,
    onRemove,
    keptDetail,
    error,
    compact = false,
    defaultArmed = false,
    variant = 'outline',
    size = 'md',
    className,
    words: given,
}: DownloadButtonProps) {
    const words = useWords(DOWNLOAD_BUTTON_PART, given)
    const [armed, setArmed] = useState(defaultArmed)
    useEffect(() => {
        if (!armed) return
        const timer = setTimeout(() => setArmed(false), ARMED_FOR)
        return () => clearTimeout(timer)
    }, [armed])
    useEffect(() => {
        if (state !== 'kept') setArmed(false)
    }, [state])
    const word = (text: string) => (
        <span className={cn(compact === true && 'sr-only', compact === 'narrow' && 'max-sm:sr-only')}>{text}</span>
    )
    if (state === 'running' || state === 'paused') {
        const said =
            state === 'paused'
                ? words.paused
                : count !== undefined && total !== undefined
                  ? words.progress(count, total)
                  : value !== undefined
                    ? words.share(...percentShare(value))
                    : words.running
        return (
            <span data-slot="download-button" data-state={state} className={cn('inline-flex items-center gap-0.5', className)}>
                <span role="status" className={cn(buttonVariants({ variant, size }), 'pointer-events-none tabular-nums')}>
                    <ProgressRing value={downloadShare({ value, count, total })} label={said} />
                    {said}
                </span>
                {state === 'running' && onPause !== undefined && (
                    <IconButton label={words.pause} size={size} onClick={onPause}>
                        <Pause aria-hidden />
                    </IconButton>
                )}
                {state === 'paused' && onResume !== undefined && (
                    <IconButton label={words.resume} size={size} onClick={onResume}>
                        <Play aria-hidden />
                    </IconButton>
                )}
                {onCancel !== undefined && (
                    <IconButton label={words.cancel} size={size} onClick={onCancel}>
                        <X aria-hidden />
                    </IconButton>
                )}
            </span>
        )
    }
    if (state === 'kept') {
        if (onRemove !== undefined)
            return (
                <Button
                    variant="ghost"
                    size={size}
                    aria-label={armed ? words.removeArmedLabel : words.removeLabel}
                    title={armed ? words.removeArmedLabel : keptDetail}
                    onClick={() => {
                        if (armed) {
                            setArmed(false)
                            onRemove()
                        } else setArmed(true)
                    }}
                    onBlur={() => setArmed(false)}
                    data-slot="download-button"
                    data-armed={armed || undefined}
                    className={cn(armed && 'text-critical-ink hover:text-critical-ink', className)}
                >
                    <Check aria-hidden className={armed ? undefined : 'text-good-ink'} />
                    {word(armed ? words.remove : words.kept)}
                </Button>
            )
        return (
            <Button
                variant="ghost"
                size={size}
                title={keptDetail}
                onClick={onOpen ?? onDownload}
                data-slot="download-button"
                className={className}
            >
                <Check aria-hidden className="text-good-ink" />
                {word(words.kept)}
            </Button>
        )
    }
    return (
        <Button
            variant={variant}
            size={size}
            title={error}
            aria-description={error}
            onClick={onDownload}
            data-slot="download-button"
            className={className}
        >
            <Download aria-hidden className={error === undefined ? undefined : 'text-critical-ink'} />
            {word(words.download)}
        </Button>
    )
}

'use client'

import { Play } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'

import { useClamped } from '@winterop-com/sokkel-ui/hooks/use-clamped'
import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { useWords } from '@winterop-com/sokkel-ui/lib/words'
import { Artwork } from './Artwork'
import { UP_NEXT_PART } from './UpNext.shared'

export { UP_NEXT_MESSAGES, UP_NEXT_PART, UP_NEXT_WORDS } from './UpNext.shared'

/** The words of the component, each with an English default. */
export interface UpNextWords {
    /** The text above the title. */
    heading: string
    playNow: string
    cancel: string
    /** The text with the time until the item plays automatically. */
    playingIn: (seconds: number) => string
}

/** A control drawn over the picture, light on dark in either scheme, as the player's own are. */
const ON_PICTURE =
    'text-terminal-foreground hover:bg-terminal-foreground/15 hover:text-terminal-foreground dark:hover:bg-terminal-foreground/15'

export interface UpNextProps {
    /** The title of the next item. */
    title: string
    /** The number of the episode, or the artist or maker. */
    subtitle?: ReactNode
    /** The artwork, which fills a wide frame. Without it, the component draws a cover from `placeholderSeed`. */
    cover?: ReactNode
    /** A stable id, such as that of the record, for the drawn cover when there is no `cover`. The default is the title. */
    placeholderSeed?: string
    /**
     * The number of seconds until the item plays automatically. The viewer sees the count, and `onPlay` is
     * called at zero. Without it, the component waits for a press, for example when the app's autoplay is
     * off. A new value, or a new title, starts the count again.
     */
    countdown?: number
    /** Stops the countdown at its current value, for example while a menu on top of it is open. */
    paused?: boolean
    /** Called on a press of Play now, or at the end of the countdown. */
    onPlay: () => void
    /** Called on a press of Cancel, when the viewer stays. The button shows only with this handler. */
    onCancel?: () => void
    words?: Partial<UpNextWords>
    className?: string
}

/**
 * The offer of the next item, on top of the picture when a video ends. It shows the artwork, the title with a
 * line below it, a countdown to automatic play, Play now and Cancel.
 *
 * It is light on dark, for the `cover` of `VideoPlayer`, which dims the picture behind it and also shows it
 * in full screen. Its size comes from the width of the player. The artwork shows when the picture is wide
 * enough, and the title is larger on a large picture. The app shows the offer from `onEnded`, and removes it
 * after a press on one of the buttons.
 */
export function UpNext({
    title,
    subtitle,
    cover,
    placeholderSeed,
    countdown,
    paused = false,
    onPlay,
    onCancel,
    words: given,
    className,
}: UpNextProps) {
    const words = useWords(UP_NEXT_PART, given)
    const counting = countdown !== undefined && countdown > 0
    const start = counting ? Math.ceil(countdown) : 0
    const [left, setLeft] = useState(start)
    // What the countdown last started from, so a new count or a new title starts it again.
    const [from, setFrom] = useState(`${String(start)}:${title}`)
    if (from !== `${String(start)}:${title}`) {
        setFrom(`${String(start)}:${title}`)
        setLeft(start)
    }
    const latest = useRef(onPlay)
    useEffect(() => {
        latest.current = onPlay
    })
    useEffect(() => {
        if (!counting || paused || left <= 0) return
        const tick = setTimeout(() => {
            setLeft((seconds) => seconds - 1)
        }, 1000)
        return () => {
            clearTimeout(tick)
        }
    }, [counting, paused, left])
    useEffect(() => {
        if (counting && left <= 0) latest.current()
    }, [counting, left])
    const [titleRef, clamped] = useClamped<HTMLHeadingElement>()

    return (
        <section
            aria-label={words.heading}
            data-slot="up-next"
            className={cn('flex w-full max-w-xl items-center gap-4 text-terminal-foreground', className)}
        >
            <div className="hidden aspect-video w-2/5 shrink-0 overflow-hidden rounded-surface shadow-pop @md:block">
                {cover ?? <Artwork seed={placeholderSeed ?? title} wide />}
            </div>
            <div className="min-w-0 flex-1">
                <p className="text-eyebrow text-terminal-muted uppercase">{words.heading}</p>
                <h2
                    ref={titleRef}
                    title={clamped ? title : undefined}
                    className="line-clamp-2 text-section-title break-words @3xl:text-page"
                >
                    {title}
                </h2>
                {subtitle !== undefined && <p className="truncate text-help text-terminal-muted">{subtitle}</p>}
                {counting && <p className="text-help text-terminal-muted tabular-nums">{words.playingIn(Math.max(0, left))}</p>}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Button onClick={onPlay}>
                        <Play className="fill-current" aria-hidden />
                        {words.playNow}
                    </Button>
                    {onCancel !== undefined && (
                        <Button variant="ghost" onClick={onCancel} className={ON_PICTURE}>
                            {words.cancel}
                        </Button>
                    )}
                </div>
            </div>
        </section>
    )
}

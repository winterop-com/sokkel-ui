'use client'

import { useEffect, useRef, type ReactNode } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { useVideoPicture, useVideoTime } from '@winterop-com/sokkel-ui/media/video-picture'
import { inSpan, VIDEO_OVERLAY_TONE_CLASSES, type VideoOverlaySize, type VideoOverlayTone } from './LowerThird.shared'

export { inSpan, VIDEO_OVERLAY_SIZES, VIDEO_OVERLAY_TONE_CLASSES, VIDEO_OVERLAY_TONES } from './LowerThird.shared'
export type { VideoOverlaySize, VideoOverlayTone } from './LowerThird.shared'

/** Each size's kicker and headline, stepping up the type scale as the player grows. */
const SIZES: Record<VideoOverlaySize, { kicker: string; headline: string; pad: string }> = {
    sm: {
        kicker: 'text-2xs @3xl:text-xs @6xl:text-sm',
        headline: 'text-xs @lg:text-sm @3xl:text-base @6xl:text-page',
        pad: 'gap-0 px-2 py-1 @lg:px-2.5 @lg:py-1.5 @3xl:px-3 @3xl:py-2',
    },
    md: {
        kicker: 'text-2xs @lg:text-xs @4xl:text-sm',
        headline: 'text-sm @md:text-base @xl:text-page @4xl:text-stat @7xl:text-display',
        pad: 'gap-0.5 px-2.5 py-1 @lg:px-4 @lg:py-2 @4xl:px-5 @4xl:py-3',
    },
    lg: {
        kicker: 'text-xs @lg:text-sm @4xl:text-base',
        headline: 'text-base @lg:text-stat @4xl:text-display',
        pad: 'gap-1 px-3 py-1.5 @lg:px-5 @lg:py-3 @4xl:px-6 @4xl:py-4',
    },
}

export interface LowerThirdProps {
    /** The large line: who or what is on screen, such as "Juniper → Larkspur · 2024". */
    headline: ReactNode
    /** The small line over it, in the accent's ink, letter-spaced and in capitals, such as "Same project, new name". */
    kicker?: ReactNode
    /** The accent's bar down the start edge and the kicker's ink: the theme's own by default. */
    tone?: VideoOverlayTone
    /** How large it is drawn, each size stepping up the type scale as the player grows: `md` by default. */
    size?: VideoOverlaySize
    /**
     * Whether it shows, held by the app. Left out, it shows while the player's playhead is within
     * `from` and `to`, or all the time when neither is given.
     */
    open?: boolean
    /** Where it shows from, in seconds of the video it is drawn over; read off the player it is drawn in. */
    from?: number
    /** Where it hides again, in seconds: up to, not into, this second. */
    to?: number
    /** Heard with true as the playhead enters the span and false as it leaves it, when the app does not hold `open`. */
    onOpenChange?: (open: boolean) => void
    className?: string
}

/**
 * A title over a video, as a documentary names who or what is on screen: a card at the lower left
 * of the picture, a solid bar in the accent down its start edge, a small kicker letter-spaced in
 * capitals in the accent's ink, and a large bold headline under it, on a dark translucent ground so
 * it reads over any picture. It goes in `VideoPlayer`'s `overlay`, so it stays in full screen.
 *
 * It shows while the app's `open` holds, or while the player's playhead is between `from` and `to`,
 * sliding in from its start edge and fading (at once, under reduced motion), and slides back out
 * as it hides. It keeps above what the player draws at its bottom (`--video-bottom-held`): above
 * the controls while they show, and above two lines of captions while a caption track is on, so
 * captions keep their line under it. Each size steps up the type scale as the player grows, so it
 * holds its share of the picture in full screen.
 */
export function LowerThird({ headline, kicker, tone = 'primary', size = 'md', open, from, to, onOpenChange, className }: LowerThirdProps) {
    const video = useVideoPicture()
    const spanned = from !== undefined || to !== undefined
    const time = useVideoTime(open === undefined && spanned ? video : null)
    const shown = open ?? (spanned ? video !== null && inSpan(time, from, to) : true)
    const told = useRef(shown)
    const latest = useRef(onOpenChange)
    useEffect(() => {
        latest.current = onOpenChange
    })
    useEffect(() => {
        if (told.current === shown) return
        told.current = shown
        if (open === undefined) latest.current?.(shown)
    }, [shown, open])
    const look = SIZES[size]
    const paint = VIDEO_OVERLAY_TONE_CLASSES[tone]
    return (
        <div
            data-slot="lower-third"
            data-open={shown || undefined}
            aria-hidden={!shown}
            className={cn(
                // The inset steps with the player's width; the bottom keeps above what the player holds there.
                '[--lower-third-inset:--spacing(2)] @lg:[--lower-third-inset:--spacing(3)] @4xl:[--lower-third-inset:--spacing(6)]',
                'pointer-events-none! absolute start-(--lower-third-inset) end-(--lower-third-inset) bottom-[calc(var(--video-bottom-held,0rem)+var(--lower-third-inset))] flex w-fit @lg:max-w-3/4',
                'overflow-hidden rounded-surface bg-terminal/80 text-terminal-foreground shadow-pop backdrop-blur-sm',
                'transition-[opacity,translate,visibility,bottom] duration-base ease-out',
                shown ? 'visible translate-x-0 opacity-100' : 'invisible -translate-x-4 opacity-0 rtl:translate-x-4',
                className,
            )}
        >
            <span aria-hidden data-slot="lower-third-bar" className={cn('w-1 shrink-0 @4xl:w-1.5', paint.mark)} />
            <div className={cn('flex min-w-0 flex-col', look.pad)}>
                {kicker !== undefined && kicker !== null && kicker !== false && (
                    <p
                        data-slot="lower-third-kicker"
                        className={cn('font-semibold tracking-(--text-eyebrow--letter-spacing) uppercase', look.kicker, paint.ink)}
                    >
                        {kicker}
                    </p>
                )}
                <p data-slot="lower-third-headline" className={cn('font-bold text-balance break-words', look.headline)}>
                    {headline}
                </p>
            </div>
        </div>
    )
}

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
    /** The large line, which names the person or the thing on the screen, such as "Juniper → Larkspur · 2024". */
    headline: ReactNode
    /** The small line above the headline, in spaced capitals in the ink of the accent, such as "Same project, new name". */
    kicker?: ReactNode
    /** The color of the bar along the start edge, and the ink of the kicker. The default is the theme's own accent. */
    tone?: VideoOverlayTone
    /** The size of the title. The default is `md`. Each size uses larger type when the player grows. */
    size?: VideoOverlaySize
    /**
     * Whether the title shows, when the app controls it. By default, it shows while the position of the
     * player is between `from` and `to`, or always when there is neither.
     */
    open?: boolean
    /**
     * The second of the video at which the title starts to show. The title reads the position from the player
     * that contains it.
     */
    from?: number
    /** The second at which the title hides again. The title does not show at this second. */
    to?: number
    /**
     * Called with true when the position goes into the span, and with false when it leaves it, if the app
     * does not control `open`.
     */
    onOpenChange?: (open: boolean) => void
    className?: string
}

/**
 * A title on top of a video that names the person or the thing on the screen, as in a documentary. It is a
 * card at the lower left of the picture. A solid bar in the accent color is along its start edge. A small
 * kicker in spaced capitals, in the ink of the accent, is above a large bold headline. The dark translucent
 * background makes it legible on any picture. Put it in the `overlay` of `VideoPlayer`, so that it also shows
 * in full screen.
 *
 * The title shows while the app's `open` is true, or while the position of the player is between `from` and
 * `to`. It slides in from its start edge and fades in, and slides out when it hides. With reduced motion,
 * this is immediate.
 *
 * It stays above the items that the player draws at the bottom (`--video-bottom-held`). These are the
 * controls while they show, and two lines of captions while a caption track is on. Thus the captions keep
 * their place below it. Each size uses larger type when the player grows, so the title keeps its share of the
 * picture in full screen.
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

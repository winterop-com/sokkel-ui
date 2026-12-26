'use client'

import { Crosshair, X } from 'lucide-react'
import { useEffect, useRef } from 'react'

import { cn } from '../lib/cn'
import { detectionAt, type Detection } from '../lib/detections'
import { TRACK_COLORS } from '../lib/tracks'
import { useWords } from '../lib/words'
import { IconButton } from './IconButton'
import { useVideoPicture, useVideoTime, useVideoView } from './media/video-picture'
import { VIDEO_FOLLOW_PART, followRegion } from './VideoFollow.shared'

export { VIDEO_FOLLOW_MESSAGES, VIDEO_FOLLOW_PART, VIDEO_FOLLOW_WORDS, followRegion } from './VideoFollow.shared'

/** The words of the banner of a followed detection. */
export interface VideoFollowWords {
    /** The text of the banner while the view follows a detection. It gets the name of the detection. */
    following: (name: string) => string
    /** The text while the detection is lost and the view stays at its last place. It gets the name of the detection. */
    lost: (name: string) => string
    /** The button that stops the follow. */
    release: string
}

export interface VideoFollowProps {
    /** The followed detection, one of those in a `DetectionOverlay`. */
    detection: Detection
    /** Called when the viewer stops the follow with the button in the banner. */
    onRelease: () => void
    /** The size of the view, as a number of times the size of the detection. The view is never smaller than a fifth of the picture. */
    room?: number
    /** The time to follow, in seconds of the video. Inside a `VideoPlayer`, it is not necessary, because it follows the video. */
    time?: number
    /** The number of seconds to add to the time before it reads the samples, as `offset` of `DetectionOverlay`. */
    offset?: number
    /** How long the detection counts as seen after its last sample, in seconds, as `hold` of `DetectionOverlay`. */
    hold?: number
    /** The longest gap between two samples that it moves across smoothly, in seconds, as `gap` of `DetectionOverlay`. */
    gap?: number
    className?: string
    words?: Partial<VideoFollowWords>
}

/**
 * Keeps the view of a video on one detection, as `MapFollow` keeps a map on one track. Use it
 * inside a `VideoPlayer`, in its `overlay`, where the banner shows. The player zooms in to the part
 * of the picture around the detection and moves with it frame by frame. The banner names the
 * followed detection and has a button that stops the follow.
 *
 * While the detection is lost, the view stays at its last place and the banner tells this. After
 * the follow stops, the player shows the full picture again.
 */
export function VideoFollow({ detection, onRelease, room = 3, time, offset = 0, hold, gap, className, words: given }: VideoFollowProps) {
    const words = useWords(VIDEO_FOLLOW_PART, given)
    const video = useVideoPicture()
    const setView = useVideoView()
    const played = useVideoTime(time === undefined ? video : null)
    const box = detectionAt(detection, (time ?? played) + offset, { hold, gap })
    const name = detection.label === undefined ? detection.id : `${detection.label} ${detection.id}`

    const region = box === undefined ? undefined : followRegion(box, room)
    const key = region === undefined ? '' : `${String(region.x)} ${String(region.y)} ${String(region.w)}`
    const latest = useRef(region)
    latest.current = region
    useEffect(() => {
        if (latest.current !== undefined) setView(latest.current)
    }, [key, setView])
    useEffect(() => () => setView(null), [setView])

    return (
        <div
            role="status"
            data-slot="video-follow"
            data-lost={box === undefined || undefined}
            className={cn(
                'flex max-w-full items-center gap-1.5 self-start rounded-control bg-terminal/80 py-0.5 ps-2 pe-0.5 text-xs text-terminal-foreground shadow-surface backdrop-blur-sm',
                className,
            )}
        >
            <Crosshair
                aria-hidden
                className={cn('size-3.5 shrink-0', box === undefined && 'opacity-50')}
                style={{ color: detection.affiliation === undefined ? 'var(--primary)' : TRACK_COLORS[detection.affiliation] }}
            />
            <span className="min-w-0 truncate font-medium">{box === undefined ? words.lost(name) : words.following(name)}</span>
            <IconButton
                label={words.release}
                size="xs"
                side="bottom"
                onClick={onRelease}
                className="text-terminal-foreground hover:bg-terminal-foreground/15 hover:text-terminal-foreground"
            >
                <X aria-hidden />
            </IconButton>
        </div>
    )
}

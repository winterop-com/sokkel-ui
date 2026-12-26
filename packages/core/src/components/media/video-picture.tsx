'use client'

import { createContext, useContext, useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { containedRect } from './video-picture.shared'

export { containedRect, viewTransform } from './video-picture.shared'

/**
 * A part of the picture, in shares of its size from its top left corner. `x` and `w` are shares of
 * its width, and `y` and `h` are shares of its height. Each is from 0 to 1.
 */
export interface PictureRegion {
    x: number
    y: number
    w: number
    h: number
}

/** The context that a `VideoPlayer` gives to the content over its picture: the video, and a function to show only a part of it. */
export interface VideoPictureValue {
    video: HTMLVideoElement | null
    /**
     * Fills the player with a part of the picture, with a smooth movement. The picture always
     * covers each edge of the player that it covered before. `null` shows the full picture again.
     * The content of the `picture` layer moves with it. The controls, the captions and `overlay`
     * stay in place.
     */
    setView: (region: PictureRegion | null) => void
}

const NONE: VideoPictureValue = { video: null, setView: () => undefined }

const VideoPictureContext = createContext<VideoPictureValue>(NONE)

export interface VideoPictureProviderProps {
    value: VideoPictureValue
    children: ReactNode
}

/** Gives the content over a picture its video and view. `VideoPlayer` puts one around all its content. */
export function VideoPictureProvider({ value, children }: VideoPictureProviderProps) {
    return <VideoPictureContext value={value}>{children}</VideoPictureContext>
}

/** The `<video>` element of the `VideoPlayer` around this content (its `picture` or its `overlay`). Outside a player, it is `null`. */
export function useVideoPicture(): HTMLVideoElement | null {
    return useContext(VideoPictureContext).video
}

/** The `setView` of the `VideoPlayer` around this content. Outside a player, it does nothing. */
export function useVideoView(): (region: PictureRegion | null) => void {
    return useContext(VideoPictureContext).setView
}

/**
 * The current time of a video, in seconds. During playback, it is read at every frame, through
 * `requestVideoFrameCallback` where the browser has it, or else at each animation frame. While the
 * video is paused, it is read at every seek. It is 0 without a video.
 */
export function useVideoTime(video: HTMLVideoElement | null): number {
    const [time, setTime] = useState(0)
    useEffect(() => {
        if (video === null) return
        let frame = 0
        let stopped = false
        const read = () => {
            setTime(video.currentTime)
        }
        const tick = () => {
            if (stopped) return
            read()
            if (video.paused || video.ended) return
            if ('requestVideoFrameCallback' in video) frame = video.requestVideoFrameCallback(tick)
            else frame = requestAnimationFrame(tick)
        }
        const start = () => {
            stop()
            stopped = false
            tick()
        }
        const stop = () => {
            stopped = true
            if ('cancelVideoFrameCallback' in video) video.cancelVideoFrameCallback(frame)
            cancelAnimationFrame(frame)
        }
        read()
        video.addEventListener('play', start)
        video.addEventListener('pause', read)
        video.addEventListener('seeked', read)
        video.addEventListener('timeupdate', read)
        video.addEventListener('loadeddata', read)
        if (!video.paused) start()
        return () => {
            stop()
            video.removeEventListener('play', start)
            video.removeEventListener('pause', read)
            video.removeEventListener('seeked', read)
            video.removeEventListener('timeupdate', read)
            video.removeEventListener('loadeddata', read)
        }
    }, [video])
    return time
}

/** The picture's drawn area in its player, measured as either changes: the player's size, or the video's own. */
function usePictureRect(video: HTMLVideoElement | null): CSSProperties {
    const [rect, setRect] = useState<CSSProperties>({ inset: 0 })
    useEffect(() => {
        if (video === null) return
        const measure = () => {
            const room = { width: video.clientWidth, height: video.clientHeight }
            const drawn = containedRect(room, { width: video.videoWidth, height: video.videoHeight })
            setRect({ left: drawn.left, top: drawn.top, width: drawn.width, height: drawn.height })
        }
        measure()
        const observer = new ResizeObserver(measure)
        observer.observe(video)
        video.addEventListener('loadedmetadata', measure)
        video.addEventListener('resize', measure)
        return () => {
            observer.disconnect()
            video.removeEventListener('loadedmetadata', measure)
            video.removeEventListener('resize', measure)
        }
    }, [video])
    return rect
}

export interface VideoPictureLayerProps {
    video: HTMLVideoElement | null
    children: ReactNode
}

/** The layer that `VideoPlayer` puts over the visible area of its picture. */
export function VideoPictureLayer({ video, children }: VideoPictureLayerProps) {
    const rect = usePictureRect(video)
    return (
        <div data-slot="video-picture" className="pointer-events-none absolute z-1" style={rect}>
            {children}
        </div>
    )
}

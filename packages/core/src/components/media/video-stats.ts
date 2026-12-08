'use client'

import { useEffect, useState, type RefObject } from 'react'

export { bufferAhead, formatBitrate, formatResolution, readVideoStats } from './video-stats.shared'

/**
 * One reading of how a video is playing, for a stats overlay: what the element knows (the picture's
 * size, what is buffered, the frames), with what the source's engine knows beside it (the link's
 * bandwidth, the rendition playing). A fact nobody can tell is null, never a zero, which would
 * read as a measurement.
 */
export interface VideoStats {
    /** The picture's size as decoded, or null before the first frame. */
    resolution: { width: number; height: number } | null
    /** The bitrate the playing rendition declares, in bits per second. */
    bitrate: number | null
    /** The engine's estimate of the link's bandwidth, in bits per second. */
    bandwidth: number | null
    /** Seconds buffered past the playhead. */
    bufferAhead: number
    /** Frames the browser dropped, and of how many it has shown, where it counts them. */
    droppedFrames: number | null
    totalFrames: number | null
    /** The rendition playing, counting from 0, and how many there are, where an engine picks among them. */
    level: number | null
    levels: number | null
    /** What plays the media: an engine's name, `native` where the browser plays it itself, or null for a plain file. */
    engine: string | null
    /** Whether the media is live, with no end yet, where the engine says. */
    live: boolean | null
    playing: boolean
    /** `HTMLMediaElement.readyState`: 0 has nothing, 4 enough to play through. */
    readyState: number
}

/** A video element as far as a reading looks at it. */
export interface StatsElement {
    currentTime: number
    paused: boolean
    ended: boolean
    readyState: number
    videoWidth: number
    videoHeight: number
    buffered: { length: number; start: (index: number) => number; end: (index: number) => number }
    getVideoPlaybackQuality?: () => { droppedVideoFrames: number; totalVideoFrames: number }
}

/** What reads a player's stats: its handle, through `ref`. */
export interface StatsReader {
    stats: () => VideoStats | null
}

export interface UseVideoStatsOptions {
    /** How often to read, in milliseconds. */
    interval?: number
    /** Whether to read at all: off, as while the overlay is closed, nothing runs. */
    enabled?: boolean
}

/**
 * Reads a `VideoPlayer`'s stats through its handle every `interval` while `enabled`, for an overlay
 * the app shows and hides: null until the first reading, and again once turned off.
 */
export function useVideoStats(
    player: RefObject<StatsReader | null>,
    { interval = 1000, enabled = true }: UseVideoStatsOptions = {},
): VideoStats | null {
    const [stats, setStats] = useState<VideoStats | null>(null)
    useEffect(() => {
        if (!enabled) {
            setStats(null)
            return
        }
        const read = () => {
            setStats(player.current?.stats() ?? null)
        }
        read()
        const timer = setInterval(read, interval)
        return () => {
            clearInterval(timer)
        }
    }, [player, interval, enabled])
    return stats
}

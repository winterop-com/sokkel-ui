'use client'

import { useEffect, useState, type RefObject } from 'react'

export { bufferAhead, formatBitrate, formatResolution, readVideoStats } from './video-stats.shared'

/**
 * One reading of the playback of a video, for a stats overlay. It has the information of the
 * element: the picture's size, the buffer and the frames. It also has that of the source's engine:
 * the bandwidth and the current rendition. An unknown value is null, never zero, because a zero
 * looks like a measurement.
 */
export interface VideoStats {
    /** The picture's size as decoded, or null before the first frame. */
    resolution: { width: number; height: number } | null
    /** The bitrate that the current rendition declares, in bits per second. */
    bitrate: number | null
    /** The engine's estimate of the link's bandwidth, in bits per second. */
    bandwidth: number | null
    /** The seconds in the buffer after the playhead. */
    bufferAhead: number
    /** The number of frames that the browser dropped, and the number that it has shown, if the browser counts them. */
    droppedFrames: number | null
    totalFrames: number | null
    /** The current rendition, counted from 0, and the number of renditions, if an engine selects one of them. */
    level: number | null
    levels: number | null
    /** What plays the media: the name of an engine, `native` when the browser plays it itself, or null for a plain file. */
    engine: string | null
    /** Whether the media is live, with no end yet, if the engine gives this information. */
    live: boolean | null
    playing: boolean
    /** `HTMLMediaElement.readyState`: 0 is no data, and 4 is sufficient data to play to the end. */
    readyState: number
}

/** The properties of a video element that a reading uses. */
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

/** The object that reads the stats of a player: its handle, through `ref`. */
export interface StatsReader {
    stats: () => VideoStats | null
}

export interface UseVideoStatsOptions {
    /** The time between two readings, in milliseconds. */
    interval?: number
    /** Whether to read the stats. When it is off, for example while the overlay is closed, nothing runs. */
    enabled?: boolean
}

/**
 * Reads the stats of a `VideoPlayer` through its handle at every `interval` while `enabled`, for an
 * overlay that the app shows and hides. The result is null until the first reading, and again after
 * it is turned off.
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

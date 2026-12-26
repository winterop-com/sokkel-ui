import type { MediaRange } from './time'
import type { VideoSourceStats } from './video-source'
import type { StatsElement, VideoStats } from './video-stats'

/** The seconds in the buffer after `at`: up to the end of the range that contains it, or 0 when no range does. */
export function bufferAhead(ranges: readonly MediaRange[], at: number): number {
    // A playhead a hair before a range's start, as after a seek, counts as in it.
    const range = ranges.find((one) => at >= one.start - 0.1 && at <= one.end)
    return range === undefined ? 0 : Math.max(0, range.end - at)
}

function rangesOf(buffered: StatsElement['buffered']): MediaRange[] {
    const ranges: MediaRange[] = []
    for (let index = 0; index < buffered.length; index += 1) ranges.push({ start: buffered.start(index), end: buffered.end(index) })
    return ranges
}

const known = (value: number | undefined): number | null => (value !== undefined && Number.isFinite(value) && value >= 0 ? value : null)

/** A reading of a video element and its source's engine, in the form that an overlay uses. */
export function readVideoStats(video: StatsElement, source: VideoSourceStats | null = null): VideoStats {
    const quality = typeof video.getVideoPlaybackQuality === 'function' ? video.getVideoPlaybackQuality() : null
    const ranges = rangesOf(video.buffered)
    const own = bufferAhead(ranges, video.currentTime)
    const level = source?.level
    return {
        resolution: video.videoWidth > 0 && video.videoHeight > 0 ? { width: video.videoWidth, height: video.videoHeight } : null,
        bitrate: known(level?.bitrate),
        bandwidth: known(source?.bandwidth),
        bufferAhead: ranges.length > 0 ? own : (known(source?.bufferAhead) ?? 0),
        droppedFrames: quality === null ? null : quality.droppedVideoFrames,
        totalFrames: quality === null ? null : quality.totalVideoFrames,
        level: level === undefined ? null : level.index,
        levels: level === undefined ? null : level.count,
        engine: source?.engine ?? null,
        live: source?.live ?? null,
        playing: !video.paused && !video.ended,
        readyState: video.readyState,
    }
}

/** A rate in bits per second as an overlay shows it: `4.2 Mbit/s`, `850 kbit/s`. An unknown rate is a dash. */
export function formatBitrate(bitsPerSecond: number | null, none = '-'): string {
    if (bitsPerSecond === null || !Number.isFinite(bitsPerSecond)) return none
    if (bitsPerSecond >= 1e6) return `${(bitsPerSecond / 1e6).toFixed(1)} Mbit/s`
    return `${String(Math.round(bitsPerSecond / 1e3))} kbit/s`
}

/** The size of a picture as `1920×1080`, or a dash before the first frame. */
export function formatResolution(resolution: VideoStats['resolution'], none = '-'): string {
    return resolution === null ? none : `${String(resolution.width)}×${String(resolution.height)}`
}

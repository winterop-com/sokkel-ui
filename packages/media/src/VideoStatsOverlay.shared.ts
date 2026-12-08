import type { WordsPart } from '@winterop-com/sokkel-ui/lib/words'
import type { VideoStatsOverlayWords } from './VideoStatsOverlay'

export const VIDEO_STATS_OVERLAY_WORDS: VideoStatsOverlayWords = {
    title: 'Stats',
    resolution: 'Resolution',
    bitrate: 'Bitrate',
    bandwidth: 'Bandwidth',
    buffer: 'Buffer ahead',
    droppedFrames: 'Dropped frames',
    level: 'Rendition',
    close: 'Close stats',
    unknown: '-',
    of: 'of',
    waiting: 'Waiting for the player',
}

/** Where a catalog holds the video stats overlay's words. */
export const VIDEO_STATS_OVERLAY_PART: WordsPart<VideoStatsOverlayWords> = { id: 'videoStatsOverlay', words: VIDEO_STATS_OVERLAY_WORDS }

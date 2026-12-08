import type { FrameReading } from './use-frame-position'

/**
 * The position to draw: the last frame's reading while frames are read, and once they stop (a
 * pause) that reading until the given position moves (a seek, or the player's own report), so the
 * scrubber neither jumps back to a position a quarter second old nor misses a seek.
 */
export function drawnPosition(given: number, frame: FrameReading | null, reading: boolean): number {
    if (frame === null) return given
    if (reading) return frame.at
    return frame.given === given ? frame.at : given
}

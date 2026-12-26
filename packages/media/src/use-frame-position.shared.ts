import type { FrameReading } from './use-frame-position'

/**
 * The position to draw. While the hook reads frames, it is the reading of the last frame. After a pause, it
 * stays that reading until the given position changes, by a seek or a report of the player. Thus the scrubber
 * does not jump back to an old position, and does not miss a seek.
 */
export function drawnPosition(given: number, frame: FrameReading | null, reading: boolean): number {
    if (frame === null) return given
    if (reading) return frame.at
    return frame.given === given ? frame.at : given
}

/**
 * A media clock: `m:ss` under an hour, and `h:mm:ss` from an hour. A value that is not a finite
 * positive number of seconds shows as `0:00`. An example is the `NaN` that a media element reports
 * before it knows its length. Fractions are dropped, so that the clock changes on the second.
 */
export function formatTime(seconds: number): string {
    if (!Number.isFinite(seconds) || seconds <= 0) return '0:00'
    const total = Math.floor(seconds)
    const hours = Math.floor(total / 3600)
    const minutes = Math.floor((total % 3600) / 60)
    const rest = String(total % 60).padStart(2, '0')
    if (hours === 0) return `${String(minutes)}:${rest}`
    return `${String(hours)}:${String(minutes).padStart(2, '0')}:${rest}`
}

/** The time left to play, as a clock with a minus sign at the start. */
export function formatRemaining(position: number, duration: number): string {
    const at = Number.isFinite(position) && position > 0 ? position : 0
    return `−${formatTime(duration - at)}`
}

/** A range of media that is loaded, in seconds from the start. */
export interface MediaRange {
    start: number
    end: number
}

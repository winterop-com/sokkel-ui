/** How the watch writes its times: the clock in 24 hours, and a span of the review. */

const clock = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
const stamp = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false })

/** Scene seconds as the clock on the wall: 14:03:22. */
export const formatClock = (t: number): string => clock.format(new Date(t * 1000))

/** Scene seconds as a day and a time: 30 Nov, 14:03. */
export const formatStamp = (t: number): string => stamp.format(new Date(t * 1000))

/** How long ago, in plain words: just now, 4 min ago, 2 h ago. */
export function formatAgo(t: number, from: number): string {
    const seconds = Math.max(0, Math.round(from - t))
    if (seconds < 45) return 'just now'
    const minutes = Math.round(seconds / 60)
    if (minutes < 60) return `${String(minutes)} min ago`
    return `${String(Math.round(minutes / 60))} h ago`
}

/** Seconds into a review as minutes and seconds: 12:05. */
export function formatOffset(seconds: number): string {
    const whole = Math.max(0, Math.floor(seconds))
    return `${String(Math.floor(whole / 60))}:${String(whole % 60).padStart(2, '0')}`
}

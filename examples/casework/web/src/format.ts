const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const two = (value: number) => String(value).padStart(2, '0')

/** A time of day: `14:02`. */
export function formatClock(at: number): string {
    const date = new Date(at)
    return `${two(date.getHours())}:${two(date.getMinutes())}`
}

/** A day and time: `Nov 30, 14:02`. */
export function formatWhen(at: number): string {
    const date = new Date(at)
    return `${MONTHS[date.getMonth()] ?? ''} ${String(date.getDate())}, ${formatClock(at)}`
}

/** A day: `Nov 30, 2026`. */
export function formatDay(at: number): string {
    const date = new Date(at)
    return `${MONTHS[date.getMonth()] ?? ''} ${String(date.getDate())}, ${String(date.getFullYear())}`
}

/** How long ago: `just now`, `4 min ago`, `3 h ago`, then the day and time. */
export function formatAgo(at: number, now: number): string {
    const seconds = Math.max(0, Math.round((now - at) / 1000))
    if (seconds < 60) return 'just now'
    const minutes = Math.round(seconds / 60)
    if (minutes < 60) return `${String(minutes)} min ago`
    const hours = Math.round(minutes / 60)
    if (hours < 24) return `${String(hours)} h ago`
    return formatWhen(at)
}

/** A count with its noun: `1 capture`, `12 captures`. */
export function counted(count: number, one: string, many = `${one}s`): string {
    return `${count.toLocaleString('en-US')} ${count === 1 ? one : many}`
}

/** A hash shortened for a list: its first twelve characters. */
export function shortHash(hash: string): string {
    return hash.slice(0, 12)
}

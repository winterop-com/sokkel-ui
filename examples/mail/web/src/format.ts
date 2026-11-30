const CLOCK = new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
})
const DAY = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
})
const WEEKDAY = new Intl.DateTimeFormat('en-US', { weekday: 'short' })

function startOfDay(at: number): number {
    const day = new Date(at)
    day.setHours(0, 0, 0, 0)
    return day.getTime()
}

/** When a conversation was last active, as a list row says it: `09:42`, `Yesterday`, `Nov 3`. */
export function listTime(at: number, now: number): string {
    const today = startOfDay(now)
    if (at >= today) return CLOCK.format(at)
    if (at >= today - 86_400_000) return 'Yesterday'
    return DAY.format(at)
}

/** When a letter was sent, as its head says it: `Today, 09:42`, `Yesterday, 16:20`, `Nov 3, 16:20`. */
export function letterTime(at: number, now: number): string {
    const today = startOfDay(now)
    const day = at >= today ? 'Today' : at >= today - 86_400_000 ? 'Yesterday' : DAY.format(at)
    return `${day}, ${CLOCK.format(at)}`
}

/** A moment ahead, as a snooze says it: `Today, 18:00`, `Tomorrow, 08:00`, `Mon, 08:00`, `Dec 12, 08:00`. */
export function aheadTime(at: number, now: number): string {
    const today = startOfDay(now)
    const days = Math.floor((startOfDay(at) - today) / 86_400_000)
    const day = days <= 0 ? 'Today' : days === 1 ? 'Tomorrow' : days < 7 ? WEEKDAY.format(at) : DAY.format(at)
    return `${day}, ${CLOCK.format(at)}`
}

/** `n thing` or `n things`. */
export function counted(count: number, one: string, many = `${one}s`): string {
    return `${count.toLocaleString('en-US')} ${count === 1 ? one : many}`
}

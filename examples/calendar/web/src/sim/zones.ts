/**
 * Moments and the wall clocks of time zones. The calendar's views draw a `Date` by its own fields
 * (its hours, its day), so a moment is shown in a zone as a "wall" date: a `Date` whose fields are
 * that zone's clock at the moment. A wall date is never a moment itself; `momentOf` turns one back.
 */

/** The zones a calendar can be shown in, the first the calendar's home. */
export const ZONES: readonly { id: string; label: string }[] = [
    { id: 'Europe/Oslo', label: 'Oslo' },
    { id: 'Europe/London', label: 'London' },
    { id: 'UTC', label: 'UTC' },
    { id: 'America/New_York', label: 'New York' },
    { id: 'America/Los_Angeles', label: 'Los Angeles' },
    { id: 'Asia/Tokyo', label: 'Tokyo' },
    { id: 'Australia/Sydney', label: 'Sydney' },
]

/** Where the calendar's people work, and the zone its data was written in. */
export const HOME_ZONE = 'Europe/Oslo'

export function zoneLabel(zone: string): string {
    return ZONES.find((one) => one.id === zone)?.label ?? zone
}

const formats = new Map<string, Intl.DateTimeFormat>()

function formatIn(zone: string): Intl.DateTimeFormat {
    let found = formats.get(zone)
    if (found === undefined) {
        found = new Intl.DateTimeFormat('en-US', {
            timeZone: zone,
            hourCycle: 'h23',
            year: 'numeric',
            month: 'numeric',
            day: 'numeric',
            hour: 'numeric',
            minute: 'numeric',
            second: 'numeric',
        })
        formats.set(zone, found)
    }
    return found
}

/** The clock of `zone` at `moment`, as its fields: year, month (1 to 12), day, hour, minute, second. */
function clockIn(moment: Date, zone: string): [number, number, number, number, number, number] {
    const parts = formatIn(zone).formatToParts(moment)
    const part = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((one) => one.type === type)?.value ?? 0)
    return [part('year'), part('month'), part('day'), part('hour'), part('minute'), part('second')]
}

/** The wall date of `moment` in `zone`. */
export function wallIn(moment: Date, zone: string): Date {
    const [year, month, day, hour, minute, second] = clockIn(moment, zone)
    return new Date(year, month - 1, day, hour, minute, second)
}

/** How far `to`'s clock is ahead of `from`'s at `moment`, in minutes. */
export function zoneOffset(moment: Date, from: string, to: string): number {
    return Math.round((wallIn(moment, to).getTime() - wallIn(moment, from).getTime()) / 60_000)
}

/** How far `zone`'s clock is ahead of UTC at `moment`, in milliseconds. */
function offsetAt(moment: number, zone: string): number {
    const [year, month, day, hour, minute, second] = clockIn(new Date(moment), zone)
    return Date.UTC(year, month - 1, day, hour, minute, second) - Math.floor(moment / 1000) * 1000
}

/** The moment `zone`'s clock reads `wall`; a time the clocks skip lands after the gap. */
export function momentOf(wall: Date, zone: string): Date {
    const asUtc = Date.UTC(wall.getFullYear(), wall.getMonth(), wall.getDate(), wall.getHours(), wall.getMinutes(), wall.getSeconds())
    const first = asUtc - offsetAt(asUtc, zone)
    return new Date(asUtc - offsetAt(first, zone))
}

/** A wall date's day as `YYYY-MM-DD`. */
export function dayKey(wall: Date): string {
    const pad = (value: number) => String(value).padStart(2, '0')
    return `${String(wall.getFullYear())}-${pad(wall.getMonth() + 1)}-${pad(wall.getDate())}`
}

/** The wall date at midnight of a `YYYY-MM-DD` day, or undefined for text that is not one. */
export function dayOf(key: string): Date | undefined {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key)
    if (match === null) return undefined
    const day = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    return Number.isNaN(day.getTime()) || dayKey(day) !== key ? undefined : day
}

/** A wall date as `YYYY-MM-DDTHH:mm`, the value a date and time field holds. */
export function wallKey(wall: Date): string {
    const pad = (value: number) => String(value).padStart(2, '0')
    return `${dayKey(wall)}T${pad(wall.getHours())}:${pad(wall.getMinutes())}`
}

/** The wall date a `YYYY-MM-DDTHH:mm` value names, or undefined. */
export function wallOf(key: string): Date | undefined {
    const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})/.exec(key)
    const day = match === null ? undefined : dayOf(match[1])
    if (match === null || day === undefined) return undefined
    day.setHours(Number(match[2]), Number(match[3]), 0, 0)
    return day
}

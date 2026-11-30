/**
 * Tidevann's trains: the lines, the stations they call at, a timetable each runs both ways at its
 * own interval, and the notices of trouble on them. A station's departures are worked out from the
 * clock, so the board moves on as time does; a seeded few run late or leave from another track, and
 * a notice under way cancels or replaces the trips that cross its stretch.
 */
import type { Departure } from '@winterop-com/sokkel-ui/DepartureBoard'
import type { LineHue } from '@winterop-com/sokkel-ui/LineBadge'
import type { ServiceNoticeKind } from '@winterop-com/sokkel-ui/ServiceNotice'

export interface Line {
    code: string
    hue: LineHue
    name: string
    /** The stations it calls at, end to end. */
    stops: readonly string[]
    /** Minutes between two trips each way. */
    every: number
    /** Minutes past the hour the first trip leaves. */
    offset: number
}

export const STATIONS = [
    'Harbor',
    'North quay',
    'Old town',
    'Juniper',
    'Market',
    'Hillcrest',
    'Larkspur',
    'Mill bridge',
    'Riverside',
    'Airport',
] as const

export type Station = (typeof STATIONS)[number]

export const stationId = (name: string): string => name.toLowerCase().replace(/\s+/g, '-')

export const stationOf = (id: string): Station | undefined => STATIONS.find((name) => stationId(name) === id)

export const LINES: readonly Line[] = [
    {
        code: 'H1',
        hue: 'blue',
        name: 'Harbor – Larkspur',
        stops: ['Harbor', 'North quay', 'Old town', 'Juniper', 'Hillcrest', 'Larkspur'],
        every: 15,
        offset: 2,
    },
    { code: 'H2', hue: 'teal', name: 'Harbor – Airport', stops: ['Harbor', 'Juniper', 'Airport'], every: 30, offset: 10 },
    { code: 'J4', hue: 'green', name: 'Juniper – Old town', stops: ['Juniper', 'Market', 'Old town'], every: 20, offset: 6 },
    { code: 'R10', hue: 1, name: 'Larkspur – Riverside', stops: ['Larkspur', 'Mill bridge', 'Riverside'], every: 30, offset: 0 },
    { code: 'X1', hue: 'violet', name: 'Airport express', stops: ['Harbor', 'Airport'], every: 20, offset: 12 },
]

export const lineOf = (code: string): Line | undefined => LINES.find((line) => line.code === code)

/** Minutes between two stations next to each other. */
const LEG = 4

export interface Notice {
    id: string
    title: string
    kind: ServiceNoticeKind
    /** Seconds since the epoch. */
    from: number
    to: number | null
    updated: number
    body: string
    lines: string[]
    stations: string[]
    /** The stretch it closes, end to end on its lines, and what a trip across it becomes. */
    stretch: [string, string] | null
    becomes: 'cancelled' | 'replaced'
    /** Only between these hours each day, such as night work; all day without. */
    hours?: [number, number]
}

const DAY = 86_400

/** The day the notices count from: today's midnight. */
function midnight(now: number): number {
    const date = new Date(now * 1000)
    date.setHours(0, 0, 0, 0)
    return date.getTime() / 1000
}

/** The notices on the lines, set against today. */
export function noticesFor(now: number): Notice[] {
    const today = midnight(now)
    return [
        {
            id: 'signal-juniper',
            title: 'Juniper – Airport',
            kind: 'incident',
            from: now - 25 * 60,
            to: null,
            updated: now - 12 * 60,
            body: 'A signal fault stops trains between juniper and the airport. Express trains from harbor still run.',
            lines: ['H2'],
            stations: ['Juniper', 'Airport'],
            stretch: ['Juniper', 'Airport'],
            becomes: 'cancelled',
        },
        {
            id: 'bridge-work',
            title: 'Larkspur – Riverside',
            kind: 'work',
            from: today - 5 * DAY + 23 * 3600,
            to: today + 13 * DAY + 5 * 3600,
            updated: today - 6 * DAY + 9 * 3600,
            body: 'Work on the mill bridge at night: from 21:00 to 05:00 buses run in place of the trains.',
            lines: ['R10'],
            stations: ['Larkspur', 'Mill bridge', 'Riverside'],
            stretch: ['Larkspur', 'Riverside'],
            becomes: 'replaced',
            hours: [21, 5],
        },
        {
            id: 'track-renewal',
            title: 'Harbor – Juniper',
            kind: 'planned',
            from: today + 6 * DAY + 30 * 60,
            to: today + 8 * DAY + 5 * 3600,
            updated: today - 2 * DAY + 14 * 3600,
            body: 'The line between harbor and juniper is closed while the tracks are renewed. Buses run in its place.',
            lines: ['H1', 'H2'],
            stations: ['Harbor', 'North quay', 'Old town', 'Juniper'],
            stretch: ['Harbor', 'Juniper'],
            becomes: 'replaced',
        },
        {
            id: 'harbor-platforms',
            title: 'Harbor station',
            kind: 'planned',
            from: today + 14 * DAY + 10 * 3600,
            to: today + 14 * DAY + 16 * 3600,
            updated: today - 1 * DAY + 8 * 3600,
            body: 'Trains do not stop at harbor while its platforms are rebuilt.',
            lines: ['H1', 'H2', 'X1'],
            stations: ['Harbor'],
            stretch: null,
            becomes: 'cancelled',
        },
    ]
}

/** Whether a notice holds at `t`: within its days, and its hours where it has them. */
export function holds(notice: Notice, t: number): boolean {
    if (t < notice.from || (notice.to !== null && t > notice.to)) return false
    if (notice.hours === undefined) return true
    const hour = new Date(t * 1000).getHours()
    const [start, end] = notice.hours
    return start > end ? hour >= start || hour < end : hour >= start && hour < end
}

/** A small steady hash, so a trip runs late, or not, the same way every time it is drawn. */
function hash(text: string): number {
    let value = 2166136261
    for (const char of text) value = Math.imul(value ^ char.charCodeAt(0), 16777619) >>> 0
    return value
}

const clockOf = (t: number): string => new Date(t * 1000).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

/** Whether a trip from `at` to `end` on a line crosses a stretch, in either direction. */
function crosses(stops: readonly string[], at: number, end: number, stretch: [string, string]): boolean {
    const a = stops.indexOf(stretch[0])
    const b = stops.indexOf(stretch[1])
    if (a < 0 || b < 0) return false
    const [low, high] = [Math.min(a, b), Math.max(a, b)]
    const [from, to] = [Math.min(at, end), Math.max(at, end)]
    return from < high && to > low
}

/** A station's departures from `now` on, the next `count`, worked out from the timetable and the notices. */
export function departuresFrom(station: string, now: number, count = 10): Departure[] {
    const notices = noticesFor(now)
    const found: (Departure & { at: number })[] = []
    const today = midnight(now)
    for (const line of LINES) {
        for (const forward of [true, false]) {
            const stops = forward ? line.stops : [...line.stops].reverse()
            const index = stops.indexOf(station)
            if (index < 0 || index === stops.length - 1) continue
            const end = stops.length - 1
            // A trip leaves its first station every `every` minutes; it reaches this one `index` legs later.
            const first = today + (line.offset + (forward ? 0 : Math.floor(line.every / 2))) * 60
            const step = line.every * 60
            const reach = index * LEG * 60
            let k = Math.ceil((now - 60 - first - reach) / step)
            for (let taken = 0; taken < count; taken += 1, k += 1) {
                const at = first + k * step + reach
                const id = `${line.code}-${forward ? 'f' : 'b'}-${String(k)}`
                const seed = hash(id)
                const track = String((hash(`${line.code}${station}${forward ? 'f' : 'b'}`) % 6) + 1)
                const departure: Departure & { at: number } = {
                    id: `${id}-${station}`,
                    at,
                    time: clockOf(at),
                    line: { code: line.code, hue: line.hue, name: line.name },
                    destination: stops[end] as string,
                    via: stops.slice(index + 1, end).slice(0, 3),
                    track,
                }
                const notice = notices.find(
                    (one) =>
                        one.lines.includes(line.code) && one.stretch !== null && holds(one, at) && crosses(stops, index, end, one.stretch),
                )
                if (notice !== undefined) {
                    departure.status = notice.becomes
                    departure.note =
                        notice.becomes === 'cancelled'
                            ? `Cancelled between ${notice.stretch?.[0] ?? ''} and ${notice.stretch?.[1] ?? ''}`
                            : 'A bus runs in its place from the station square'
                } else if (seed % 10 === 0) {
                    const late = 3 + (seed % 7)
                    departure.status = 'delayed'
                    departure.expected = clockOf(at + late * 60)
                } else if (seed % 23 === 0) {
                    const moved = String((Number(track) % 6) + 1)
                    departure.status = 'changed'
                    departure.track = moved
                    departure.note = `Leaves from track ${moved}`
                }
                found.push(departure)
            }
        }
    }
    return found.sort((a, b) => a.at - b.at).slice(0, count)
}

/** A notice's time as a station writes it: 30.11 14:02. */
export function stamp(t: number): string {
    const date = new Date(t * 1000)
    const two = (n: number) => String(n).padStart(2, '0')
    return `${two(date.getDate())}.${two(date.getMonth() + 1)} ${two(date.getHours())}:${two(date.getMinutes())}`
}

export { clockOf }

import type { LngLat } from './geometry'

/** The mean radius of the earth in meters. The great-circle formulas in this module use it as the radius of a sphere. */
export const EARTH_RADIUS = 6_371_008.8

/** A unit of distance: kilometers, statute miles or nautical miles. */
export type DistanceUnit = 'km' | 'mi' | 'nmi'

/** The number of meters in one of each unit. */
export const UNIT_METERS: Record<DistanceUnit, number> = { km: 1000, mi: 1609.344, nmi: 1852 }

const radians = (degrees: number) => (degrees * Math.PI) / 180
const degrees = (radians: number) => (radians * 180) / Math.PI

/** A bearing changed to the range from 0 up to but not including 360 degrees. */
export function normalizeBearing(bearing: number): number {
    const turned = bearing % 360
    return turned < 0 ? turned + 360 : turned === 0 ? 0 : turned
}

/** A longitude brought into -180 to 180. */
function wrapLongitude(lng: number): number {
    return ((((lng + 180) % 360) + 360) % 360) - 180
}

/** The great-circle distance between two positions, in meters, by the haversine formula. */
export function distance(from: LngLat, to: LngLat): number {
    const [lng1, lat1] = [radians(from[0]), radians(from[1])]
    const [lng2, lat2] = [radians(to[0]), radians(to[1])]
    const h = Math.sin((lat2 - lat1) / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin((lng2 - lng1) / 2) ** 2
    return 2 * EARTH_RADIUS * Math.asin(Math.min(1, Math.sqrt(h)))
}

/** The initial bearing from one position toward another along the great circle, in degrees from north, 0 to 360. */
export function bearing(from: LngLat, to: LngLat): number {
    const [lng1, lat1] = [radians(from[0]), radians(from[1])]
    const [lng2, lat2] = [radians(to[0]), radians(to[1])]
    const y = Math.sin(lng2 - lng1) * Math.cos(lat2)
    const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(lng2 - lng1)
    return normalizeBearing(degrees(Math.atan2(y, x)))
}

/** The position at a distance in meters from a position, on a bearing in degrees, along the great circle. */
export function destination(from: LngLat, heading: number, meters: number): LngLat {
    const [lng1, lat1] = [radians(from[0]), radians(from[1])]
    const angle = meters / EARTH_RADIUS
    const theta = radians(heading)
    const lat2 = Math.asin(Math.sin(lat1) * Math.cos(angle) + Math.cos(lat1) * Math.sin(angle) * Math.cos(theta))
    const lng2 = lng1 + Math.atan2(Math.sin(theta) * Math.sin(angle) * Math.cos(lat1), Math.cos(angle) - Math.sin(lat1) * Math.sin(lat2))
    return [wrapLongitude(degrees(lng2)), degrees(lat2)]
}

/**
 * The great circle between two positions as `steps` + 1 positions, with both ends. A line through them
 * follows the earth and not the projection of the map.
 */
export function greatCircle(from: LngLat, to: LngLat, steps = 32): LngLat[] {
    const meters = distance(from, to)
    if (meters === 0 || steps < 1) return [from, to]
    const [lng1, lat1] = [radians(from[0]), radians(from[1])]
    const [lng2, lat2] = [radians(to[0]), radians(to[1])]
    const angle = meters / EARTH_RADIUS
    const line: LngLat[] = [from]
    for (let step = 1; step < steps; step += 1) {
        const f = step / steps
        const a = Math.sin((1 - f) * angle) / Math.sin(angle)
        const b = Math.sin(f * angle) / Math.sin(angle)
        const x = a * Math.cos(lat1) * Math.cos(lng1) + b * Math.cos(lat2) * Math.cos(lng2)
        const y = a * Math.cos(lat1) * Math.sin(lng1) + b * Math.cos(lat2) * Math.sin(lng2)
        const z = a * Math.sin(lat1) + b * Math.sin(lat2)
        line.push([degrees(Math.atan2(y, x)), degrees(Math.atan2(z, Math.sqrt(x * x + y * y)))])
    }
    line.push(to)
    // Longitudes run on past 180 rather than jump back, so a line across the antimeridian stays whole.
    for (let index = 1; index < line.length; index += 1) {
        const previous = line[index - 1][0]
        let lng = line[index][0]
        while (lng - previous > 180) lng -= 360
        while (lng - previous < -180) lng += 360
        line[index] = [lng, line[index][1]]
    }
    return line
}

/** How far north a latitude stands on a Mercator map, in radians of the stretched scale. */
const mercatorY = (lat: number) => Math.log(Math.tan(Math.PI / 4 + radians(lat) / 2))

/** The longitude difference the short way round, in degrees, -180 to 180. */
const lngDelta = (from: number, to: number) => wrapLongitude(to - from)

/**
 * The constant bearing from one position to another along the rhumb line, in degrees from north, 0 to 360. A
 * rhumb line is a straight line on a Mercator map.
 */
export function rhumbBearing(from: LngLat, to: LngLat): number {
    const dy = mercatorY(to[1]) - mercatorY(from[1])
    return normalizeBearing(degrees(Math.atan2(radians(lngDelta(from[0], to[0])), dy)))
}

/** The distance along the rhumb line between two positions, in meters. */
export function rhumbDistance(from: LngLat, to: LngLat): number {
    const dLat = radians(to[1] - from[1])
    const dy = mercatorY(to[1]) - mercatorY(from[1])
    // Along a parallel the stretch is the cosine of the latitude itself.
    const q = Math.abs(dy) > 1e-12 ? dLat / dy : Math.cos(radians(from[1]))
    const dLng = radians(lngDelta(from[0], to[0]))
    return Math.sqrt(dLat * dLat + q * q * dLng * dLng) * EARTH_RADIUS
}

/** The middle of the rhumb line between two positions. It is the middle of a straight line on a Mercator map. */
export function rhumbMiddle(from: LngLat, to: LngLat): LngLat {
    const lng = from[0] + lngDelta(from[0], to[0]) / 2
    const y = (mercatorY(from[1]) + mercatorY(to[1])) / 2
    return [wrapLongitude(lng), degrees(2 * Math.atan(Math.exp(y)) - Math.PI / 2)]
}

/**
 * An arc of the circle around a position, as `steps` + 1 positions. The radius is in meters. The arc goes
 * clockwise from one bearing to another, and from 0 to 360 it is the full, closed circle.
 */
export function arc(center: LngLat, meters: number, from = 0, to = 360, steps = 64): LngLat[] {
    const sweep = to - from
    return Array.from({ length: steps + 1 }, (_, index) => destination(center, from + (sweep * index) / steps, meters))
}

/** Changes a distance in meters into a unit. */
export function inUnit(meters: number, unit: DistanceUnit): number {
    return meters / UNIT_METERS[unit]
}

/** The symbol of each unit after a number. */
export const UNIT_SYMBOLS: Record<DistanceUnit, string> = { km: 'km', mi: 'mi', nmi: 'NM' }

/**
 * The text of a distance in a unit and a locale. It has three significant figures below 100, and no decimals
 * from 100 up (`4.27 km`, `38.1 km`, `412 km`). In kilometers, a distance below one kilometer is in full
 * meters.
 */
export function formatDistance(meters: number, unit: DistanceUnit = 'km', locale = 'en-US'): string {
    if (unit === 'km' && meters < 1000) {
        return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(meters)} m`
    }
    const value = inUnit(meters, unit)
    const digits = value < 10 ? 2 : value < 100 ? 1 : 0
    return `${new Intl.NumberFormat(locale, { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(value)} ${UNIT_SYMBOLS[unit]}`
}

/** The text of a bearing in full degrees, with three digits: `047°`. */
export function formatBearing(value: number): string {
    return `${String(Math.round(normalizeBearing(value)) % 360).padStart(3, '0')}°`
}

/** The format of a position: decimal degrees, or degrees, minutes and seconds. */
export type CoordinateFormat = 'decimal' | 'dms'

/** The letters of the hemispheres in a position. */
export interface Hemispheres {
    north: string
    south: string
    east: string
    west: string
}

export const HEMISPHERES: Hemispheres = { north: 'N', south: 'S', east: 'E', west: 'W' }

function dms(value: number): string {
    const whole = Math.abs(value)
    let deg = Math.floor(whole)
    let min = Math.floor((whole - deg) * 60)
    let sec = Math.round(((whole - deg) * 60 - min) * 60)
    if (sec === 60) {
        sec = 0
        min += 1
    }
    if (min === 60) {
        min = 0
        deg += 1
    }
    return `${String(deg)}° ${String(min).padStart(2, '0')}′ ${String(sec).padStart(2, '0')}″`
}

/**
 * The text of a position, with latitude first and a hemisphere for each number: `60.3913° N, 5.3221° E`. In
 * degrees, minutes and seconds, it is `60° 23′ 29″ N, 5° 19′ 20″ E`.
 */
export function formatCoordinates(
    [lng, lat]: LngLat,
    format: CoordinateFormat = 'decimal',
    hemispheres: Hemispheres = HEMISPHERES,
    locale = 'en-US',
): string {
    const latLetter = lat < 0 ? hemispheres.south : hemispheres.north
    const lngLetter = lng < 0 ? hemispheres.west : hemispheres.east
    if (format === 'dms') return `${dms(lat)} ${latLetter}, ${dms(lng)} ${lngLetter}`
    const number = new Intl.NumberFormat(locale, { minimumFractionDigits: 4, maximumFractionDigits: 4 })
    return `${number.format(Math.abs(lat))}° ${latLetter}, ${number.format(Math.abs(lng))}° ${lngLetter}`
}

/**
 * Reads a position from text in the form "lat, lon" in decimal degrees (`60.39, 5.32`, `-33.9 18.4`). Each
 * part can have its hemisphere letter (`60.39 N, 5.32 E`). The result is null when the text is not a
 * position.
 */
export function parseCoordinates(text: string): LngLat | null {
    const parts = text
        .trim()
        // One space for each run of spaces, so that no pattern below has to try the lengths of a run.
        .replace(/\s+/g, ' ')
        .split(/ ?[,;] ?| (?=[-+]?\d)/)
        .filter((part) => part !== '')
    if (parts.length !== 2) return null
    const read = (part: string, positive: string, negative: string): number | null => {
        const match = /^([-+]?\d+(?:\.\d+)?) ?°? ?([A-Za-z])?$/.exec(part)
        if (match === null) return null
        const value = Number(match[1])
        const letter = match[2]?.toUpperCase()
        if (letter === undefined) return value
        if (letter === positive) return value
        if (letter === negative) return -Math.abs(value)
        return null
    }
    const lat = read(parts[0], 'N', 'S')
    const lng = read(parts[1], 'E', 'W')
    if (lat === null || lng === null || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null
    return [lng, lat]
}

/**
 * A round length for a scale bar, with a maximum of `maxMeters`. In the unit, the length is 1, 2 or 5 times a
 * power of ten. The result has the length in meters and in the unit.
 */
export function roundScale(maxMeters: number, unit: DistanceUnit = 'km'): { meters: number; value: number; small: boolean } {
    const small = unit === 'km' && maxMeters < 1000
    const per = small ? 1 : UNIT_METERS[unit]
    const most = maxMeters / per
    if (!(most > 0) || !Number.isFinite(most)) return { meters: 0, value: 0, small }
    const power = 10 ** Math.floor(Math.log10(most))
    const step = [5, 2, 1].map((each) => each * power).find((each) => each <= most) ?? power
    return { meters: step * per, value: step, small }
}

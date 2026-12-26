/**
 * Satellites as tracks, worked out from their orbits. The app fetches the mean elements CelesTrak and
 * Space-Track publish as OMM, in JSON or in CSV (`gp.php?GROUP=stations&FORMAT=csv`); this module reads
 * them and propagates each orbit with SGP4 (satellite.js) to where the satellite is at any time, so one
 * fetch of elements places a satellite for days and every reader of one clock agrees on where it is.
 *
 * A satellite's position is the point under it, with its height over the WGS84 ellipsoid as the
 * altitude. Its ground track is the path that point draws, before and after a time, as lines split
 * where they cross the antimeridian; its footprint is the circle on the ground it is in view from.
 * Units are SI: meters, meters per second, degrees and milliseconds since the epoch.
 */
import { eciToGeodetic, gstime, json2satrec, propagate, type SatRec } from 'satellite.js'

import { bearing, distance, EARTH_RADIUS } from './geo'
import type { LonLat, Track, TrackAffiliation, TrackClassifier, TrackProperties } from './track'

/** The mean elements of one satellite as OMM in JSON. The numbers are numbers from CelesTrak, and text from Space-Track. */
export interface OmmRecord {
    OBJECT_NAME: string
    /** The international designator, such as `1998-067A`. */
    OBJECT_ID: string
    /** The time of the elements in UTC, written without a time zone. */
    EPOCH: string
    /** The number of revolutions per day. */
    MEAN_MOTION: number | string
    ECCENTRICITY: number | string
    /** The inclination in degrees. The three angles after it are also in degrees. */
    INCLINATION: number | string
    RA_OF_ASC_NODE: number | string
    ARG_OF_PERICENTER: number | string
    MEAN_ANOMALY: number | string
    EPHEMERIS_TYPE?: number | string
    CLASSIFICATION_TYPE?: string
    NORAD_CAT_ID: number | string
    ELEMENT_SET_NO?: number | string
    REV_AT_EPOCH?: number | string
    BSTAR: number | string
    MEAN_MOTION_DOT: number | string
    MEAN_MOTION_DDOT: number | string
    [field: string]: unknown
}

/** One satellite and its orbit as a plain record, which is read one time from its elements. */
export interface Satellite {
    /** The NORAD catalog number, as text. It does not change while the object is in orbit. */
    id: string
    name: string
    /** The international designator, such as `1998-067A`. */
    designator?: string
    /** The time of the elements, in milliseconds since the epoch. A position far from this time is less accurate. */
    epoch: number
    /** The time of one revolution, in seconds. */
    period: number
    /** The angle between the orbit and the equator, in degrees. */
    inclination: number
    eccentricity: number
    /** The elements as they were read. Every position is calculated from them. */
    omm: OmmRecord
}

/** The position of a satellite at one time. */
export interface SatellitePosition {
    /** The point below the satellite. */
    lon: number
    lat: number
    /** The height above the WGS84 ellipsoid, in meters. */
    altitude: number
    /** The speed along the orbit, in meters per second. */
    velocity: number
    /** The time of the position, in milliseconds since the epoch. */
    at: number
}

const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)
const text = (value: unknown): string | undefined => (typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined)
const numeric = (value: unknown): number | undefined => {
    const read = typeof value === 'string' && value.trim() !== '' ? Number(value) : value
    return finite(read) ? read : undefined
}

const DEGREES = 180 / Math.PI

/** The seven elements and the drag terms SGP4 cannot work without. */
const NEEDED = [
    'MEAN_MOTION',
    'ECCENTRICITY',
    'INCLINATION',
    'RA_OF_ASC_NODE',
    'ARG_OF_PERICENTER',
    'MEAN_ANOMALY',
    'BSTAR',
    'MEAN_MOTION_DOT',
    'MEAN_MOTION_DDOT',
] as const

/** An OMM epoch in milliseconds since the epoch: UTC, whether or not it says so. */
function epochOf(value: unknown): number | undefined {
    const written = text(value)
    if (written === undefined) return undefined
    const at = Date.parse(/(?:[zZ]|[+-]\d{2}:?\d{2})$/.test(written) ? written : `${written}Z`)
    return Number.isFinite(at) ? at : undefined
}

/** SGP4's state for each satellite, built from its elements the first time it is placed; null for elements SGP4 refuses. */
const RECORDS = new WeakMap<Satellite, SatRec | null>()

/**
 * An epoch as satellite.js reads one: in UTC, ending in `Z`. It reads any other ending as a time
 * without a zone, so an epoch written with an offset is written again here, with the digits past the
 * millisecond it was given.
 */
function epochText(satellite: Satellite): string {
    const past = /\.\d{3}(\d+)/.exec(String(satellite.omm.EPOCH))?.[1] ?? ''
    return new Date(satellite.epoch).toISOString().replace('Z', `${past}Z`)
}

function recordOf(satellite: Satellite): SatRec | null {
    let satrec = RECORDS.get(satellite)
    if (satrec === undefined) {
        try {
            satrec = json2satrec({ ...satellite.omm, EPOCH: epochText(satellite) } as Parameters<typeof json2satrec>[0])
        } catch {
            satrec = null
        }
        RECORDS.set(satellite, satrec)
    }
    return satrec
}

/**
 * Reads the satellites of an OMM answer, which is an array of records or one record. The function ignores a
 * record without a catalog number, an epoch or one of the elements that SGP4 needs. It also ignores a record
 * with a mean motion that is not above zero.
 */
export function parseOmm(payload: OmmRecord[] | OmmRecord): Satellite[] {
    const rows: unknown[] = Array.isArray(payload) ? payload : [payload]
    const satellites: Satellite[] = []
    for (const row of rows) {
        if (typeof row !== 'object' || row === null) continue
        const omm = row as OmmRecord
        const id = numeric(omm.NORAD_CAT_ID)
        const epoch = epochOf(omm.EPOCH)
        const motion = numeric(omm.MEAN_MOTION)
        if (id === undefined || epoch === undefined || motion === undefined || motion <= 0) continue
        if (NEEDED.some((field) => numeric(omm[field]) === undefined)) continue
        const satellite: Satellite = {
            id: String(id),
            name: text(omm.OBJECT_NAME) ?? String(id),
            epoch,
            period: 86_400 / motion,
            inclination: numeric(omm.INCLINATION) as number,
            eccentricity: numeric(omm.ECCENTRICITY) as number,
            omm,
        }
        const designator = text(omm.OBJECT_ID)
        if (designator !== undefined) satellite.designator = designator
        satellites.push(satellite)
    }
    return satellites
}

/** The fields of one CSV line: a field in quotes may hold commas, and a quote inside it is written twice. */
function csvFields(line: string): string[] {
    const fields: string[] = []
    let field = ''
    let quoted = false
    for (let at = 0; at < line.length; at += 1) {
        const char = line[at]
        if (quoted) {
            if (char !== '"') field += char
            else if (line[at + 1] === '"') {
                field += '"'
                at += 1
            } else quoted = false
        } else if (char === '"') quoted = true
        else if (char === ',') {
            fields.push(field)
            field = ''
        } else field += char
    }
    fields.push(field)
    return fields
}

/**
 * Reads the satellites of an OMM answer in CSV (`FORMAT=csv`): a line of field names, then a line for each
 * satellite. The CSV has the same data as the JSON at one third of the size, and CelesTrak asks its users to
 * use it. The function ignores a line that `parseOmm` ignores as a record.
 */
export function parseOmmCsv(csv: string): Satellite[] {
    const [head, ...lines] = csv.split(/\r?\n/).filter((line) => line.trim() !== '')
    if (head === undefined) return []
    const names = csvFields(head).map((name) => name.trim())
    return parseOmm(
        lines.map((line) => {
            const fields = csvFields(line)
            return Object.fromEntries(names.map((name, index) => [name, fields[index] ?? ''])) as OmmRecord
        }),
    )
}

/**
 * The position of a satellite at a time, in milliseconds since the epoch. It is undefined when SGP4 gives no
 * position, for example for an orbit that has decayed.
 */
export function satellitePosition(satellite: Satellite, at: number): SatellitePosition | undefined {
    const satrec = recordOf(satellite)
    if (satrec === null || !Number.isFinite(at)) return undefined
    const date = new Date(at)
    const state = propagate(satrec, date)
    if (state === null) return undefined
    const place = eciToGeodetic(state.position, gstime(date))
    const lon = place.longitude * DEGREES
    const lat = place.latitude * DEGREES
    const velocity = Math.hypot(state.velocity.x, state.velocity.y, state.velocity.z) * 1000
    if (!finite(lon) || !finite(lat) || !finite(place.height) || !finite(velocity)) return undefined
    return { lon: ((((lon + 180) % 360) + 360) % 360) - 180, lat, altitude: place.height * 1000, velocity, at }
}

/** A satellite as a track: a `Track` with the kind `satellite`. */
export type SatelliteTrack = Track & { kind: 'satellite' }

export interface SatelliteOptions {
    /**
     * Gives the affiliation of each satellite from its name, catalog number or other data. When it gives
     * none, the affiliation is `unknown`.
     */
    classify?: TrackClassifier
    /** The `source` of the tracks. The default is `omm`. */
    source?: string
}

/** How far ahead a satellite is placed again, in milliseconds, to read which way the point under it moves. */
const AHEAD = 1000

/**
 * The satellites as tracks of the kind `satellite` at a time. The function ignores a satellite for which SGP4
 * gives no position. The `heading` and `speed` of a track are those of the point below the satellite, over
 * the ground. The speed along the orbit is `properties.velocity`.
 */
export function satelliteTracks(satellites: readonly Satellite[], at: number, options: SatelliteOptions = {}): SatelliteTrack[] {
    const tracks: SatelliteTrack[] = []
    for (const satellite of satellites) {
        const here = satellitePosition(satellite, at)
        if (here === undefined) continue
        const properties: Record<string, string | number | boolean | undefined> = {
            catalogNumber: Number(satellite.id),
            designator: satellite.designator,
            period: satellite.period,
            inclination: satellite.inclination,
            eccentricity: satellite.eccentricity,
            epoch: satellite.epoch,
            velocity: here.velocity,
        }
        const track: SatelliteTrack = {
            id: satellite.id,
            lon: here.lon,
            lat: here.lat,
            altitude: here.altitude,
            affiliation: 'unknown',
            kind: 'satellite',
            label: satellite.name,
            updatedAt: at,
            source: options.source ?? 'omm',
            properties: Object.fromEntries(Object.entries(properties).filter(([, value]) => value !== undefined)) as TrackProperties,
        }
        const next = satellitePosition(satellite, at + AHEAD)
        if (next !== undefined) {
            const from: LonLat = [here.lon, here.lat]
            const to: LonLat = [next.lon, next.lat]
            const moved = distance(from, to)
            track.speed = moved / (AHEAD / 1000)
            // A point that stands still, as under a geostationary satellite, heads nowhere.
            if (moved > 1) track.heading = bearing(from, to)
        }
        const affiliation: TrackAffiliation | undefined = options.classify?.(track)
        tracks.push(affiliation === undefined ? track : { ...track, affiliation })
    }
    return tracks
}

/**
 * A path as lines that never cross the antimeridian. When two positions in sequence are more than half the
 * world apart in longitude, the line ends at 180° on one side. The next line starts on the other side at the
 * same latitude. Thus a map does not draw a line back across the full world.
 */
export function splitAtAntimeridian(path: readonly LonLat[]): LonLat[][] {
    const lines: LonLat[][] = []
    let line: LonLat[] = []
    for (const position of path) {
        const last = line[line.length - 1]
        if (last !== undefined && Math.abs(position[0] - last[0]) > 180) {
            const edge = last[0] > 0 ? 180 : -180
            // The position's longitude carried past the edge, so the crossing can be found between the two.
            const beyond = position[0] + (last[0] > 0 ? 360 : -360)
            const share = beyond === last[0] ? 0 : (edge - last[0]) / (beyond - last[0])
            const lat = last[1] + share * (position[1] - last[1])
            line.push([edge, lat])
            lines.push(line)
            line = [[-edge, lat]]
        }
        line.push([position[0], position[1]])
    }
    if (line.length > 0) lines.push(line)
    return lines
}

export interface GroundTrackOptions {
    /** The length of the past path, in milliseconds. The default is one revolution. */
    before?: number
    /** The length of the future path, in milliseconds. The default is one revolution. */
    after?: number
    /**
     * The time between two positions of a path, in milliseconds. The default is 1/180 of a revolution. The
     * minimum is one second.
     */
    step?: number
}

/** The path over the ground of the point below a satellite, before and after a time. */
export interface GroundTrack {
    /** The id of the satellite. */
    id: string
    /** The past path, oldest first, which ends at the current position. The lines are split at the antimeridian. */
    past: LonLat[][]
    /** The future path, which starts at the current position. The lines are split at the antimeridian. */
    future: LonLat[][]
}

/** The positions of a satellite from one time to another, a step apart, the last one at the end exactly. */
function pathBetween(satellite: Satellite, from: number, to: number, step: number): LonLat[] {
    const path: LonLat[] = []
    // A step that falls short of the end by a rounding error is the last one, not one before it.
    const steps = Math.max(1, Math.ceil((to - from) / step - 1e-9))
    for (let index = 0; index <= steps; index += 1) {
        const place = satellitePosition(satellite, index === steps ? to : from + index * step)
        if (place !== undefined) path.push([place.lon, place.lat])
    }
    return path
}

/**
 * The ground track of a satellite around a time: the past path and the future path. Each is a list of lines,
 * split where the path crosses the antimeridian. The two paths meet at the position of the satellite at that
 * time.
 */
export function groundTrack(satellite: Satellite, at: number, options: GroundTrackOptions = {}): GroundTrack {
    const revolution = satellite.period * 1000
    const before = Math.max(0, options.before ?? revolution)
    const after = Math.max(0, options.after ?? revolution)
    const step = Math.max(1000, options.step ?? revolution / 180)
    return {
        id: satellite.id,
        past: before > 0 ? splitAtAntimeridian(pathBetween(satellite, at - before, at, step)) : [],
        future: after > 0 ? splitAtAntimeridian(pathBetween(satellite, at, at + after, step)) : [],
    }
}

/**
 * The distance along the ground from which a satellite at an altitude is in view, in meters from the point
 * below it. The limit is the horizon, or the place where the satellite is at a minimum elevation above the
 * horizon, in degrees. The calculation uses a sphere with the Earth's mean radius.
 */
export function horizonRange(altitude: number, elevation = 0): number {
    if (!finite(altitude) || altitude <= 0) return 0
    const tilt = (Math.min(90, Math.max(0, elevation)) * Math.PI) / 180
    const angle = Math.acos((EARTH_RADIUS * Math.cos(tilt)) / (EARTH_RADIUS + altitude)) - tilt
    return Math.max(0, angle) * EARTH_RADIUS
}

export interface FootprintOptions {
    /** The minimum height above the horizon at which a satellite is in view, in degrees. The default is 0, the horizon. */
    elevation?: number
}

/** The circle on the ground from which a satellite is in view: its center, and its radius in meters. */
export interface Footprint {
    /** The id of the satellite. */
    id: string
    /** The point below the satellite: longitude, latitude. */
    position: LonLat
    /** The radius of the circle along the ground, in meters. */
    range: number
}

/** The footprint of the track of a satellite. It is undefined for a track without an altitude above the ground. */
export function footprint(track: Pick<Track, 'id' | 'lon' | 'lat' | 'altitude'>, options: FootprintOptions = {}): Footprint | undefined {
    if (!finite(track.altitude) || track.altitude <= 0) return undefined
    return { id: track.id, position: [track.lon, track.lat], range: horizonRange(track.altitude, options.elevation) }
}

/** The position of the station, as two public services give it. The type has only the fields that this module reads. */
export interface StationPosition {
    /** The fields of wheretheiss.at: the catalog number, the point below the station, and its height and speed in `units`. */
    id?: number
    name?: string
    latitude?: number
    longitude?: number
    altitude?: number
    velocity?: number
    /** `kilometers` (and kilometers per hour) or `miles` (and miles per hour). */
    units?: string
    visibility?: string
    /** The time in seconds since the epoch. */
    timestamp?: number
    /** The field of Open Notify: the point below the station, as text. */
    iss_position?: { latitude?: string | number; longitude?: string | number }
    [field: string]: unknown
}

/** The catalog number of the International Space Station. */
export const STATION_ID = '25544'

const UNIT_METERS: Readonly<Record<string, number>> = { kilometers: 1000, miles: 1609.344 }

/**
 * The position of the International Space Station as a track, from the answer of wheretheiss.at
 * (`/v1/satellites/25544`) or Open Notify (`/iss-now.json`). The first also gives the height and the speed
 * along the orbit, which the function changes to SI units. The second gives only the point. The result is
 * undefined when the answer has no position.
 */
export function parseStationPosition(response: StationPosition, options: SatelliteOptions = {}): SatelliteTrack | undefined {
    const point = response.iss_position
    const lon = numeric(point === undefined ? response.longitude : point.longitude)
    const lat = numeric(point === undefined ? response.latitude : point.latitude)
    if (lon === undefined || lat === undefined || Math.abs(lon) > 180 || Math.abs(lat) > 90) return undefined
    const units = text(response.units) ?? 'kilometers'
    const unit = Object.hasOwn(UNIT_METERS, units) ? UNIT_METERS[units] : undefined
    const id = finite(response.id) ? String(response.id) : STATION_ID
    const velocity = finite(response.velocity) && unit !== undefined ? (response.velocity * unit) / 3600 : undefined
    const properties: Record<string, string | number | boolean | undefined> = {
        catalogNumber: Number(id),
        velocity,
        visibility: text(response.visibility),
    }
    const track: SatelliteTrack = {
        id,
        lon,
        lat,
        affiliation: 'unknown',
        kind: 'satellite',
        label: 'ISS',
        source: options.source ?? (point === undefined ? 'wheretheiss' : 'open-notify'),
        properties: Object.fromEntries(Object.entries(properties).filter(([, value]) => value !== undefined)) as TrackProperties,
    }
    if (finite(response.altitude) && unit !== undefined) track.altitude = response.altitude * unit
    if (finite(response.timestamp)) track.updatedAt = response.timestamp * 1000
    const affiliation: TrackAffiliation | undefined = options.classify?.(track)
    return affiliation === undefined ? track : { ...track, affiliation }
}

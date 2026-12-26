/**
 * Incidents: things that happen at a place and a time (an earthquake, a weather warning, a flood), as
 * plain, serializable records, where a `Track` is a thing that moves. The app fetches each feed; these
 * functions only read what it fetched. Three public feeds are read:
 *
 * - the USGS earthquake summary feeds, GeoJSON (`/earthquakes/feed/v1.0/summary/all_hour.geojson` and
 *   the like): a point per event with its magnitude, its time in milliseconds and its depth in
 *   kilometers;
 * - GDACS's event lists, GeoJSON (`/gdacsapi/api/events/geteventlist/SEARCH` and `EVENTS4APP`): a point
 *   per disaster with its type (`EQ`, `TC`, `FL`, `VO`, `DR`, `WF`), its alert level (`Green`,
 *   `Orange`, `Red`) and its dates, in UTC without a zone;
 * - MET Norway's MetAlerts, CAP as GeoJSON (`/weatherapi/metalerts/2.0/current.json`): a polygon or a
 *   multipolygon per warning with CAP's severity, the time it holds for and the area it names.
 *
 * Times are milliseconds since the epoch and depths meters. A row without a position or a time is
 * skipped.
 */
import type { WordsPart } from '@winterop-com/sokkel-ui/lib/words'

import type { LonLat, TrackProperties } from './track'

/** The kind of an incident. */
export type IncidentKind = 'earthquake' | 'tsunami' | 'cyclone' | 'flood' | 'volcano' | 'drought' | 'wildfire' | 'weather' | 'other'

/** The severity of an incident, in the words of CAP. It is `unknown` when a feed gives none. */
export type IncidentSeverity = 'minor' | 'moderate' | 'severe' | 'extreme' | 'unknown'

/** An area, as in GeoJSON: rings of positions. The first ring of each polygon is its outline, and the others are its holes. */
export type IncidentArea = { type: 'Polygon'; coordinates: number[][][] } | { type: 'MultiPolygon'; coordinates: number[][][][] }

/** One event at a place and a time. */
export interface Incident {
    /** The id of the incident. It is unique in its feed, and does not change when the feed updates. */
    id: string
    /** The position of the incident. For an incident with an area, it is the middle of the area. */
    lon: number
    lat: number
    /** The time when the incident occurs or takes effect, in milliseconds since the epoch. */
    at: number
    /** The end of an incident that lasts, such as the last hour of a warning. */
    until?: number
    kind: IncidentKind
    severity: IncidentSeverity
    /** The magnitude of an earthquake. */
    magnitude?: number
    /** The text for the incident on a map or in a list. */
    label: string
    /** A page with more information. */
    url?: string
    /** The area of the incident, if it has one. */
    area?: IncidentArea
    /** The time of the feed's last change to the incident, in milliseconds since the epoch. */
    updatedAt?: number
    /** The feed that contained the incident. */
    source?: string
    properties?: TrackProperties
}

/** All kinds, in the order of the words. */
export const INCIDENT_KINDS: readonly IncidentKind[] = [
    'earthquake',
    'tsunami',
    'cyclone',
    'flood',
    'volcano',
    'drought',
    'wildfire',
    'weather',
    'other',
]

/** All severities, from the lowest. `unknown` is first, below `minor`. */
export const INCIDENT_SEVERITIES: readonly IncidentSeverity[] = ['unknown', 'minor', 'moderate', 'severe', 'extreme']

/** The order of incidents in a list, with the most urgent first. */
export const SEVERITY_ORDER: readonly IncidentSeverity[] = ['extreme', 'severe', 'moderate', 'minor', 'unknown']

export interface IncidentWords {
    kinds: Record<IncidentKind, string>
    severities: Record<IncidentSeverity, string>
}

export const INCIDENT_WORDS: IncidentWords = {
    kinds: {
        earthquake: 'Earthquake',
        tsunami: 'Tsunami',
        cyclone: 'Cyclone',
        flood: 'Flood',
        volcano: 'Volcano',
        drought: 'Drought',
        wildfire: 'Wildfire',
        weather: 'Weather',
        other: 'Other',
    },
    severities: { minor: 'Minor', moderate: 'Moderate', severe: 'Severe', extreme: 'Extreme', unknown: 'Unknown' },
}

export const INCIDENT_PART: WordsPart<IncidentWords> = { id: 'incident', words: INCIDENT_WORDS }

/** Compares two severities by `SEVERITY_ORDER`, for `sort`. The higher severity is first. */
export function compareSeverity(a: IncidentSeverity, b: IncidentSeverity): number {
    return SEVERITY_ORDER.indexOf(a) - SEVERITY_ORDER.indexOf(b)
}

/** Whether a severity is equal to or higher than another. `unknown` is below all others. */
export function atLeast(severity: IncidentSeverity, floor: IncidentSeverity): boolean {
    return INCIDENT_SEVERITIES.indexOf(severity) >= INCIDENT_SEVERITIES.indexOf(floor)
}

export interface IncidentOptions {
    /** The `source` of the incidents. The default is `usgs`, `gdacs` or `metalerts`. */
    source?: string
}

const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)
const text = (value: unknown): string | undefined => (typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined)
const record = (value: unknown): Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {}
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : [])

/** A table's value for a word a feed wrote, or undefined for a word the table does not hold. */
const lookup = <T>(table: Readonly<Record<string, T>>, word: string | undefined): T | undefined =>
    word !== undefined && Object.hasOwn(table, word) ? table[word] : undefined

/** Drops the properties a feed left out, so an incident holds only what is known. */
function known(properties: Record<string, string | number | boolean | null | undefined>): TrackProperties {
    return Object.fromEntries(Object.entries(properties).filter(([, value]) => value !== undefined)) as TrackProperties
}

/** A date and time as milliseconds since the epoch, read as UTC when it names no zone. */
function instant(value: unknown): number | undefined {
    const written = text(value)
    if (written === undefined) return undefined
    const at = Date.parse(/(?:[zZ]|[+-]\d{2}:?\d{2})$/.test(written) ? written : `${written}Z`)
    return Number.isFinite(at) ? at : undefined
}

/** A position that reads as longitude and latitude. */
const placed = (lon: unknown, lat: unknown): boolean => finite(lon) && finite(lat) && Math.abs(lon) <= 180 && Math.abs(lat) <= 90

/** The features of a GeoJSON feature collection, as records. */
const features = (payload: unknown): Record<string, unknown>[] => list(record(payload).features).map(record)

/** One event of a USGS summary feed. The type has only the fields that this module reads. */
export interface UsgsQuake {
    id: string
    properties: {
        mag?: number | null
        place?: string | null
        /** The time of the event, in milliseconds since the epoch. */
        time?: number | null
        updated?: number | null
        url?: string | null
        /** The PAGER alert level: `green`, `yellow`, `orange` or `red`. */
        alert?: string | null
        status?: string | null
        /** 1 when the event is in an oceanic region and large enough to cause a tsunami. */
        tsunami?: number | null
        /** The significance of the event, from 0 to 1000 and above. */
        sig?: number | null
        magType?: string | null
        /** `earthquake`, `quarry blast`, `explosion` and others. */
        type?: string | null
        title?: string | null
        [field: string]: unknown
    }
    /** The longitude, the latitude and the depth in kilometers. */
    geometry: { type: 'Point'; coordinates: number[] } | null
    [field: string]: unknown
}

/** A USGS earthquake summary feed. */
export interface UsgsFeed {
    features: UsgsQuake[]
    [field: string]: unknown
}

/** The severity each PAGER alert level, GDACS alert level and awareness color stands for. */
const BY_COLOR: Readonly<Record<string, IncidentSeverity>> = { green: 'minor', yellow: 'moderate', orange: 'severe', red: 'extreme' }

/**
 * The severity of an earthquake from only its magnitude. It is `minor` below 5, `moderate` below 6, `severe`
 * below 7 and `extreme` from 7. Without a magnitude, it is `unknown`.
 */
export function quakeSeverity(magnitude: number | undefined): IncidentSeverity {
    if (!finite(magnitude)) return 'unknown'
    if (magnitude < 5) return 'minor'
    if (magnitude < 6) return 'moderate'
    return magnitude < 7 ? 'severe' : 'extreme'
}

/**
 * Changes the events of a USGS earthquake summary feed into incidents. The severity of an event is its PAGER
 * alert level, if the USGS gave one (green, yellow, orange, red). If not, it is the `quakeSeverity` of its
 * magnitude. An event that is not an earthquake (a quarry blast, an explosion) is `other`.
 */
export function parseUsgsQuakes(feed: UsgsFeed, options: IncidentOptions = {}): Incident[] {
    const incidents: Incident[] = []
    for (const feature of features(feed)) {
        const properties = record(feature.properties)
        const [lon, lat, depth] = list(record(feature.geometry).coordinates)
        const id = text(feature.id)
        if (id === undefined || !placed(lon, lat) || !finite(properties.time)) continue
        const magnitude = finite(properties.mag) ? properties.mag : undefined
        const alert = text(properties.alert)?.toLowerCase()
        const type = text(properties.type)
        const place = text(properties.place)
        const incident: Incident = {
            id,
            lon: lon as number,
            lat: lat as number,
            at: properties.time,
            kind: type === undefined || type === 'earthquake' ? 'earthquake' : 'other',
            severity: lookup(BY_COLOR, alert) ?? quakeSeverity(magnitude),
            label: text(properties.title) ?? place ?? id,
            source: options.source ?? 'usgs',
            properties: known({
                place,
                type,
                // Kilometers in the feed.
                depth: finite(depth) ? depth * 1000 : undefined,
                magnitudeType: text(properties.magType),
                alert,
                status: text(properties.status),
                tsunami: finite(properties.tsunami) ? properties.tsunami === 1 : undefined,
                significance: finite(properties.sig) ? properties.sig : undefined,
                felt: finite(properties.felt) ? properties.felt : undefined,
            }),
        }
        if (magnitude !== undefined) incident.magnitude = magnitude
        const url = text(properties.url)
        if (url !== undefined) incident.url = url
        if (finite(properties.updated)) incident.updatedAt = properties.updated
        incidents.push(incident)
    }
    return incidents
}

/** One event of a GDACS event list. The type has only the fields that this module reads. */
export interface GdacsEvent {
    geometry: { type: string; coordinates: unknown } | null
    properties: {
        /** `EQ`, `TC`, `FL`, `VO`, `DR`, `WF` or `TS`. */
        eventtype?: string
        eventid?: number
        episodeid?: number
        eventname?: string
        name?: string
        description?: string
        url?: { report?: string; details?: string; geometry?: string }
        /** `Green`, `Orange` or `Red`. */
        alertlevel?: string
        alertscore?: number
        iscurrent?: string
        country?: string
        iso3?: string
        /** The start in UTC, written without a time zone. */
        fromdate?: string
        todate?: string
        datemodified?: string
        glide?: string
        source?: string
        severitydata?: { severity?: number; severitytext?: string; severityunit?: string }
        [field: string]: unknown
    }
    [field: string]: unknown
}

/** A GDACS event list. */
export interface GdacsFeed {
    features: GdacsEvent[]
    [field: string]: unknown
}

const GDACS_KINDS: Readonly<Record<string, IncidentKind>> = {
    EQ: 'earthquake',
    TS: 'tsunami',
    TC: 'cyclone',
    FL: 'flood',
    VO: 'volcano',
    DR: 'drought',
    WF: 'wildfire',
}

/**
 * Changes the events of a GDACS event list into incidents, with one for each event. The type of an event
 * gives the kind, and its alert level gives the severity (Green is `minor`, Orange is `severe`, Red is
 * `extreme`).
 *
 * The event's own measure (the wind of a cyclone, the area of a drought) is in `properties` as `measure`,
 * `unit` and `measureText`. For an earthquake, it is also the `magnitude`. The function reads only the point
 * of an event. Thus a list that also has the area of each event gives the event only one time.
 */
export function parseGdacs(feed: GdacsFeed, options: IncidentOptions = {}): Incident[] {
    const incidents = new Map<string, Incident>()
    for (const feature of features(feed)) {
        const geometry = record(feature.geometry)
        const properties = record(feature.properties)
        const [lon, lat] = list(geometry.coordinates)
        const type = text(properties.eventtype)?.toUpperCase()
        const at = instant(properties.fromdate)
        if (geometry.type !== 'Point' || !placed(lon, lat) || type === undefined || !finite(properties.eventid) || at === undefined)
            continue
        const id = `${type}${String(properties.eventid)}`
        if (incidents.has(id)) continue
        const measure = record(properties.severitydata)
        const unit = text(measure.severityunit)
        const level = text(properties.alertlevel)
        const kind = lookup(GDACS_KINDS, type) ?? 'other'
        const incident: Incident = {
            id,
            lon: lon as number,
            lat: lat as number,
            at,
            kind,
            severity: lookup(BY_COLOR, level?.toLowerCase()) ?? 'unknown',
            label: text(properties.name) ?? text(properties.description) ?? text(properties.eventname) ?? id,
            source: options.source ?? 'gdacs',
            properties: known({
                eventType: type,
                eventId: properties.eventid,
                episodeId: finite(properties.episodeid) ? properties.episodeid : undefined,
                eventName: text(properties.eventname),
                alertLevel: level,
                alertScore: finite(properties.alertscore) ? properties.alertscore : undefined,
                country: text(properties.country),
                iso3: text(properties.iso3),
                glide: text(properties.glide),
                reportedBy: text(properties.source),
                current: text(properties.iscurrent) === undefined ? undefined : text(properties.iscurrent) === 'true',
                measure: finite(measure.severity) ? measure.severity : undefined,
                unit,
                measureText: text(measure.severitytext),
            }),
        }
        if (kind === 'earthquake' && unit === 'M' && finite(measure.severity)) incident.magnitude = measure.severity
        const until = instant(properties.todate)
        if (until !== undefined && until > at) incident.until = until
        const url = text(record(properties.url).report)
        if (url !== undefined) incident.url = url
        const updatedAt = instant(properties.datemodified)
        if (updatedAt !== undefined) incident.updatedAt = updatedAt
        incidents.set(id, incident)
    }
    return [...incidents.values()]
}

/** One warning of MetAlerts. The type has only the fields that this module reads. */
export interface MetAlert {
    geometry: IncidentArea | null
    properties: {
        /** The CAP identifier. */
        id?: string
        /** The name of the area of the warning. */
        area?: string
        /** A level, a color and CAP's severity: `2; yellow; Moderate`. */
        awareness_level?: string
        awareness_type?: string
        certainty?: string
        description?: string
        /** The subject of the warning: `gale`, `rain`, `snow`, `ice`, `forestFire` and others. */
        event?: string
        /** The name of the event in the language of the warning. */
        eventAwarenessName?: string
        geographicDomain?: string
        instruction?: string
        consequences?: string
        riskMatrixColor?: string
        /** CAP's severity: `Minor`, `Moderate`, `Severe` or `Extreme`. */
        severity?: string
        /** `Actual` for a real warning. Other values are `Test`, `Exercise` and others. */
        status?: string
        title?: string
        /** `Alert`, `Update` or `Cancel`. A cancellation removes the warnings in its references. */
        type?: string
        /**
         * The references of CAP: the earlier warnings that this one updates or cancels. Each has a sender, an
         * identifier and a time.
         */
        references?: string | string[]
        web?: string
        [field: string]: unknown
    }
    /** The time of the warning: its first and last instants. */
    when?: { interval?: string[] }
    [field: string]: unknown
}

/** The answer of MetAlerts: a GeoJSON feature collection of warnings. */
export interface MetAlertsFeed {
    features: MetAlert[]
    /** The language of the warnings. */
    lang?: string
    lastChange?: string
    [field: string]: unknown
}

const CAP_SEVERITIES: Readonly<Record<string, IncidentSeverity>> = {
    minor: 'minor',
    moderate: 'moderate',
    severe: 'severe',
    extreme: 'extreme',
}

/** A ring's positions that read as longitude and latitude. */
const ring = (positions: unknown): LonLat[] =>
    list(positions)
        .map(list)
        .filter(([lon, lat]) => placed(lon, lat))
        .map(([lon, lat]): LonLat => [lon as number, lat as number])

/** The polygons of an area, each as its rings, leaving out a polygon whose outline has fewer than three positions. */
function polygons(geometry: Record<string, unknown>): LonLat[][][] {
    const parts = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.type === 'MultiPolygon' ? list(geometry.coordinates) : []
    return parts.map((rings) => list(rings).map(ring)).filter((rings) => rings.length > 0 && rings[0].length >= 3)
}

/** A longitude put into [-180, 180). */
const wrapped = (lon: number): number => ((((lon + 180) % 360) + 360) % 360) - 180

/**
 * A ring's area in square degrees, and its middle, by the shoelace formula. Each longitude is taken the
 * short way round from the one before it, so a ring across the antimeridian is measured where it lies
 * and not as a band round the world.
 */
function ringMiddle(ring: readonly LonLat[]): { size: number; middle: LonLat } {
    const positions: LonLat[] = []
    for (const [lon, lat] of ring) {
        const before = positions[positions.length - 1]
        positions.push([before === undefined ? lon : before[0] + wrapped(lon - before[0]), lat])
    }
    let twice = 0
    let x = 0
    let y = 0
    for (let index = 0; index < positions.length; index += 1) {
        const [x0, y0] = positions[index]
        const [x1, y1] = positions[(index + 1) % positions.length]
        const cross = x0 * y1 - x1 * y0
        twice += cross
        x += (x0 + x1) * cross
        y += (y0 + y1) * cross
    }
    if (Math.abs(twice) < 1e-12) {
        const sum = positions.reduce<LonLat>((total, [lon, lat]) => [total[0] + lon, total[1] + lat], [0, 0])
        return { size: 0, middle: [wrapped(sum[0] / positions.length), sum[1] / positions.length] }
    }
    return { size: Math.abs(twice / 2), middle: [wrapped(x / (3 * twice)), y / (3 * twice)] }
}

/** The position for the marker of an area: the middle of its outline, or of the outline of its largest part. */
export function areaMiddle(area: IncidentArea): LonLat | undefined {
    const outlines = polygons(area).map((rings) => ringMiddle(rings[0]))
    if (outlines.length === 0) return undefined
    return outlines.reduce((largest, each) => (each.size > largest.size ? each : largest)).middle
}

const cancels = (properties: Record<string, unknown>): boolean => text(properties.type)?.toLowerCase() === 'cancel'

/**
 * The ids of the warnings that the cancellations in a feed remove, which are all identifiers in their
 * references. An app that stores warnings from earlier answers must remove these from its store.
 */
export function cancelledMetAlerts(feed: MetAlertsFeed): string[] {
    const ids = new Set<string>()
    for (const feature of features(feed)) {
        const properties = record(feature.properties)
        if (!cancels(properties)) continue
        const references = Array.isArray(properties.references) ? properties.references : [properties.references]
        for (const reference of references) {
            // CAP writes a reference as sender, identifier and time apart by commas, and several apart by spaces.
            for (const triple of (text(reference) ?? '').split(/\s+/)) {
                const parts = triple.split(',')
                const id = text(parts.length === 3 ? parts[1] : triple)
                if (id !== undefined) ids.add(id)
            }
        }
    }
    return [...ids]
}

/**
 * Changes the warnings of MetAlerts into incidents of the kind `weather`. The `area` of each is the area of
 * the warning, and its position is the middle of that area.
 *
 * The severity is that of CAP (`Moderate` for yellow, `Severe` for orange, `Extreme` for red). `at` is the
 * start of the warning, and `until` is its end. `properties.event` is the subject of the warning.
 *
 * The result does not include a warning that is not `Actual` (a test, an exercise). It also does not include
 * a cancellation, or the warnings in the feed that a cancellation removes.
 */
export function parseMetAlerts(feed: MetAlertsFeed, options: IncidentOptions = {}): Incident[] {
    const incidents: Incident[] = []
    const cancelled = new Set(cancelledMetAlerts(feed))
    for (const feature of features(feed)) {
        const properties = record(feature.properties)
        const geometry = record(feature.geometry)
        const parts = polygons(geometry)
        const id = text(properties.id)
        const [from, to] = list(record(feature.when).interval)
        const at = instant(from)
        const status = text(properties.status)
        if (id === undefined || at === undefined || parts.length === 0) continue
        if (status !== undefined && status !== 'Actual') continue
        if (cancels(properties) || cancelled.has(id)) continue
        const area: IncidentArea =
            parts.length === 1 ? { type: 'Polygon', coordinates: parts[0] } : { type: 'MultiPolygon', coordinates: parts }
        const middle = areaMiddle(area) as LonLat
        const [level, color] = (text(properties.awareness_level) ?? '').split(';').map((part) => part.trim())
        const severity =
            lookup(CAP_SEVERITIES, text(properties.severity)?.toLowerCase()) ?? lookup(BY_COLOR, color?.toLowerCase()) ?? 'unknown'
        const named = text(properties.area)
        const event = text(properties.eventAwarenessName)
        const incident: Incident = {
            id,
            lon: middle[0],
            lat: middle[1],
            at,
            kind: 'weather',
            severity,
            label: event !== undefined && named !== undefined ? `${event}, ${named}` : (text(properties.title) ?? event ?? named ?? id),
            area,
            source: options.source ?? 'metalerts',
            properties: known({
                event: text(properties.event),
                eventName: event,
                area: named,
                awarenessLevel: level === undefined || level === '' || !Number.isFinite(Number(level)) ? undefined : Number(level),
                color: color === undefined || color === '' ? text(properties.riskMatrixColor)?.toLowerCase() : color.toLowerCase(),
                awarenessType: text(properties.awareness_type),
                certainty: text(properties.certainty),
                domain: text(properties.geographicDomain),
                type: text(properties.type),
                title: text(properties.title),
                description: text(properties.description),
                instruction: text(properties.instruction),
                consequences: text(properties.consequences),
            }),
        }
        const until = instant(to)
        if (until !== undefined && until > at) incident.until = until
        const url = text(properties.web)
        if (url !== undefined) incident.url = url
        incidents.push(incident)
    }
    return incidents
}

/** The area of an incident in the form for a map's zone layer: an id, the area and a label. */
export interface IncidentZone {
    /** The id of the incident, so that a selection on the map gives the incident. */
    id: string
    area: IncidentArea
    label: string
    kind: IncidentKind
    severity: IncidentSeverity
}

/** The incidents with an area, as zones for a map. An incident without an area gives no zone. */
export function incidentZones(incidents: readonly Incident[]): IncidentZone[] {
    return incidents.flatMap((incident) =>
        incident.area === undefined
            ? []
            : [{ id: incident.id, area: incident.area, label: incident.label, kind: incident.kind, severity: incident.severity }],
    )
}

/**
 * The incidents at a time. They have started and, for an incident that lasts, have not ended. An incident
 * without an end lasts for `lasting` milliseconds after its start, or without a limit when there is no
 * `lasting`.
 */
export function incidentsAt(incidents: readonly Incident[], now: number, lasting?: number): Incident[] {
    return incidents.filter((incident) => {
        if (incident.at > now) return false
        const until = incident.until ?? (lasting === undefined ? undefined : incident.at + lasting)
        return until === undefined || until >= now
    })
}

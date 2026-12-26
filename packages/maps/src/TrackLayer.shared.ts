import type { WordsPart } from '@winterop-com/sokkel-ui/lib/words'
import type { MapLegendEntry } from './MapLegend'
import type { LngLat, Bounds } from './geometry'
import type { Feature, Point, LineString } from 'geojson'
import { ID_PROPERTY } from './context.shared'
import { type PreparedData, type RenderedPoint, type PixelBox } from './layer'
import { distanceField, nearLongitude, overlaps } from './layer.shared'
import { distance, bearing as bearingTo, EARTH_RADIUS, normalizeBearing } from './geodesy'
import type { ExpressionSpecification } from 'maplibre-gl'
import { TRACK_OUTLINES } from '@winterop-com/sokkel-ui/lib/tracks'
import type { TrackAffiliation, TrackKind, TrackWords, Track, TrackData, TrackPace, TrackCourse, TrackDrawn } from './TrackLayer'

/** All affiliations, in the order of a legend. */
export const TRACK_AFFILIATIONS: readonly TrackAffiliation[] = ['friend', 'hostile', 'neutral', 'unknown', 'pending']

/** All kinds, in the order of a legend. */
export const TRACK_KINDS: readonly TrackKind[] = ['vessel', 'aircraft', 'vehicle', 'sensor', 'satellite', 'other']

/** The color of each affiliation. Each has its own token, so a theme can change them. */
export const TRACK_COLORS: Record<TrackAffiliation, string> = {
    friend: 'var(--track-friend)',
    hostile: 'var(--track-hostile)',
    neutral: 'var(--track-neutral)',
    unknown: 'var(--track-unknown)',
    pending: 'var(--track-pending)',
}

export const TRACK_WORDS: TrackWords = {
    friend: 'Friend',
    hostile: 'Hostile',
    neutral: 'Neutral',
    unknown: 'Unknown',
    pending: 'Pending',
    vessel: 'Vessel',
    aircraft: 'Aircraft',
    vehicle: 'Vehicle',
    sensor: 'Sensor',
    satellite: 'Satellite',
    other: 'Other',
}

/** Where a catalog holds a track layer's words. */
export const TRACK_PART: WordsPart<TrackWords> = { id: 'track', words: TRACK_WORDS }

/** The affiliations as entries for a `MapLegend`, in the colors of the layer. `trackCounts` gives their counts. */
export function trackLegendEntries(
    words: Partial<TrackWords> = {},
    affiliations: readonly TrackAffiliation[] = TRACK_AFFILIATIONS,
): MapLegendEntry[] {
    const said = { ...TRACK_WORDS, ...words }
    return affiliations.map((affiliation) => ({ label: said[affiliation], color: TRACK_COLORS[affiliation], shape: 'point' }))
}

/** The number of tracks of each affiliation, in the order of the legend, for the `counts` of `MapLegend`. */
export function trackCounts(tracks: readonly Track[], affiliations: readonly TrackAffiliation[] = TRACK_AFFILIATIONS): number[] {
    return affiliations.map((affiliation) => tracks.filter((track) => track.affiliation === affiliation).length)
}

export const finite = (position: readonly number[] | undefined): position is LngLat =>
    position !== undefined &&
    position.length >= 2 &&
    Number.isFinite(position[0]) &&
    Number.isFinite(position[1]) &&
    Math.abs(position[1]) <= 90

/**
 * The number of bands that can set the color of a trail. The trail of a track in a later band has the color
 * of its affiliation.
 */
export const BAND_TONES = 8

/** The tone of a trail for the band at this index in the layer's bands. */
export const bandTone = (index: number) => `band-${String(index)}`

/**
 * The tone of a track's trail. It is that of its band when the band is one of the first eight bands of the
 * layer, and else that of its affiliation. A gradient along a line has one color in a layer, so each tone has
 * its own layer.
 */
export function trailTone(track: Pick<Track, 'affiliation' | 'band'>, bands: readonly string[] = []): string {
    const index = track.band === undefined ? -1 : bands.indexOf(track.band)
    return index >= 0 && index < BAND_TONES ? bandTone(index) : track.affiliation
}

/** A track as the point for its symbol. */
export function pointFeature(track: Track, at: LngLat, heading: number | undefined): Feature<Point> {
    return {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: at },
        properties: {
            [ID_PROPERTY]: track.id,
            affiliation: track.affiliation,
            kind: track.kind,
            heading: heading !== undefined && Number.isFinite(heading) ? heading : 0,
            label: track.label ?? null,
            band: track.band ?? null,
            mark: track.mark ?? null,
        },
    }
}

/** The trail of a track as one line through its past positions, oldest first. The map fades it along its length. */
export function trailFeature(track: Track, path: LngLat[], tone: string): Feature<LineString> {
    return {
        type: 'Feature',
        geometry: { type: 'LineString', coordinates: path },
        properties: { [ID_PROPERTY]: track.id, affiliation: track.affiliation, band: track.band ?? null, tone },
    }
}

/**
 * The line from the end of a trail to the current position of its track. It moves with the track, and the
 * trail does not move.
 */
export function headFeature(track: Track, path: LngLat[]): Feature<LineString> {
    return {
        type: 'Feature',
        geometry: { type: 'LineString', coordinates: path },
        properties: { [ID_PROPERTY]: track.id, affiliation: track.affiliation, band: track.band ?? null },
    }
}

/**
 * Positions as one line, with each position near the one before it. Thus a line across the antimeridian
 * continues past 180, and does not go back around the world.
 */
export function joined(positions: readonly LngLat[]): LngLat[] {
    const line: LngLat[] = []
    for (const [lng, lat] of positions) {
        const before = line.at(-1)
        line.push([before === undefined ? lng : nearLongitude(lng, before[0]), lat])
    }
    return line
}

/** The readable positions of a track's trail, oldest first, as one line. */
export const pastOf = (track: Track): LngLat[] => joined((track.trail ?? []).filter(finite))

/** A layer's data with nothing to hit or to fit. */
const drawnOnly = (features: Feature[]): PreparedData => ({
    collection: { type: 'FeatureCollection', features },
    byId: new Map(),
    bounds: null,
    unreadable: 0,
})

/**
 * The tracks, prepared for the map.
 *
 * - Each track is a point with its affiliation, kind, heading and label.
 * - Each trail with two or more positions is one line through them. It has the `tone` in which it fades
 *   (`trailTone`, by the layer's `bands`).
 * - The head of a trail is the line from its newest position to the current position of the track. Thus the
 *   layer moves the head with the track, and does not change the trail.
 *
 * The result does not include a track whose position is not readable, but counts it. It ignores the
 * unreadable positions of a trail. When two tracks have the same id, the result has only the first, because
 * the map identifies its features by their ids.
 */
export function trackData(tracks: readonly Track[], bands: readonly string[] = []): TrackData {
    const points: Feature<Point>[] = []
    const trails: Feature<LineString>[] = []
    const heads: Feature<LineString>[] = []
    const byId = new Map<string, Feature>()
    let west = Infinity
    let south = Infinity
    let east = -Infinity
    let north = -Infinity
    const extend = ([lng, lat]: LngLat) => {
        west = Math.min(west, lng)
        east = Math.max(east, lng)
        south = Math.min(south, lat)
        north = Math.max(north, lat)
    }
    let unreadable = 0
    for (const track of tracks) {
        if (!finite(track.position)) {
            unreadable += 1
            continue
        }
        if (byId.has(track.id)) continue
        const feature = pointFeature(track, [track.position[0], track.position[1]], track.heading)
        points.push(feature)
        byId.set(track.id, feature)
        extend(track.position)
        const past = pastOf(track)
        if (past.length === 0) continue
        if (past.length > 1) trails.push(trailFeature(track, past, trailTone(track, bands)))
        heads.push(headFeature(track, joined([past[past.length - 1], track.position])))
        past.forEach(extend)
    }
    const bounds: Bounds | null = points.length === 0 ? null : [west, south, east, north]
    return {
        tracks: {
            collection: { type: 'FeatureCollection', features: points },
            byId,
            bounds,
            unreadable,
        },
        trails: drawnOnly(trails),
        heads: drawnOnly(heads),
    }
}

/** The shortest turn from one heading to another, in degrees, from -180 to 180. */
export function turn(from: number, to: number): number {
    return ((((to - from + 180) % 360) + 360) % 360) - 180
}

/** The default time that a track continues from its last report, in milliseconds. */
export const COAST = 60_000

/**
 * The course of a track from a report. A track with a speed and a heading continues along its heading at its
 * speed (`moving`). Any other track stays at the position of the report.
 *
 * `was` is the drawn position of the track when the report came, with its pace. The course starts at that
 * distance from the report, and removes the distance in the time of `blend`. For a track that does not
 * continue, it uses the time of `transition`.
 *
 * A moving track that is drawn ahead of its report waits until its course reaches it, so it never goes back.
 * The exception is a track that is farther ahead than it can go in one `coast`: it jumps. All calculations
 * are on the sphere, so they are also correct near the poles and across the antimeridian.
 */
export function plotCourse(
    track: Track,
    was: { lng: number; lat: number; heading?: number; pace?: number } | null,
    { moving, coast, blend, transition }: TrackPace,
): TrackCourse {
    const lat = track.position[1]
    // Beside where it was drawn, and brought back once it has run most of the way round the world.
    let lng = was === null ? track.position[0] : nearLongitude(track.position[0], was.lng)
    if (Math.abs(lng) > 270) lng -= Math.sign(lng) * 360
    const speed = track.speed ?? Number.NaN
    const headed = track.heading !== undefined && Number.isFinite(track.heading)
    const reckoned = moving && headed && Number.isFinite(speed) && speed > 0
    const bearing = headed ? (track.heading ?? 0) : 0
    const along = reckoned ? bearing : 0
    const narrow = Math.max(0.01, Math.cos((lat * Math.PI) / 180))
    const pace = reckoned ? speed / 1000 : 0
    const settle = reckoned ? blend : transition
    let ahead = 0
    let aside = 0
    let turned = 0
    if (was !== null && settle > 0) {
        const away = distance([lng, lat], [was.lng, was.lat])
        const toward = away === 0 ? 0 : ((bearingTo([lng, lat], [was.lng, was.lat]) - along) * Math.PI) / 180
        ahead = away * Math.cos(toward)
        aside = away * Math.sin(toward)
        turned = headed && was.heading !== undefined ? turn(bearing, was.heading) : 0
    }
    const hold = reckoned && ahead > 0 && ahead <= Math.max(pace, was?.pace ?? 0) * coast
    const off = ahead !== 0 || aside !== 0 || turned !== 0
    return { from: [lng, lat], bearing, pace, along, narrow, ahead, aside, turned, hold, settle: off ? settle : 0 }
}

/** Writes the position of a track on its course into `out`, `elapsed` milliseconds after its report. */
export function follow(course: TrackCourse, elapsed: number, coast: number, out: TrackDrawn): void {
    const since = Math.max(0, elapsed)
    const run = course.pace * Math.min(since, coast)
    const left = since < course.settle ? (1 - since / course.settle) ** 2 : 0
    let ahead = run + course.ahead * left
    if (course.hold && ahead < course.ahead) ahead = course.ahead
    const aside = course.aside * left
    const far = Math.hypot(ahead, aside)
    if (far === 0) {
        out.lng = course.from[0]
        out.lat = course.from[1]
    } else {
        // That far along the great circle, toward where the two offsets point together: over a pole it comes down the far side.
        const toward = (course.along * Math.PI) / 180 + Math.atan2(aside, ahead)
        const start = (course.from[1] * Math.PI) / 180
        const angle = far / EARTH_RADIUS
        const sine = Math.min(1, Math.max(-1, Math.sin(start) * Math.cos(angle) + Math.cos(start) * Math.sin(angle) * Math.cos(toward)))
        const turned = Math.atan2(Math.sin(toward) * Math.sin(angle) * Math.cos(start), Math.cos(angle) - Math.sin(start) * sine)
        out.lng = course.from[0] + (turned * 180) / Math.PI
        out.lat = (Math.asin(sine) * 180) / Math.PI
    }
    out.heading = left === 0 ? course.bearing : normalizeBearing(course.bearing + course.turned * left)
    out.past = course.pace > 0 && ahead > 0
    out.resting = left === 0 && (course.pace === 0 || since >= coast)
}

/**
 * The position of a track on its course, `elapsed` milliseconds after its report. The track continues along
 * its heading for a maximum of `coast`. It also comes nearer to its course as it settles, and this movement
 * slows at the end.
 */
export function courseAt(course: TrackCourse, elapsed: number, coast = COAST): TrackDrawn {
    const drawn: TrackDrawn = { lng: 0, lat: 0, heading: 0, past: false, resting: false }
    follow(course, elapsed, coast, drawn)
    return drawn
}

/** How much larger than its size a symbol is drawn at a zoom: the zoom, and the share of the size. */
const ZOOM_SCALE: readonly (readonly [number, number])[] = [
    [3, 0.72],
    [6, 1],
    [11, 1.25],
]

/**
 * The scale of a track's symbol at a zoom, as a share of its size. The symbol is a little smaller when the
 * map is zoomed out, where many tracks share the canvas. It has its normal size at zoom 6, and is a little
 * larger when the map is zoomed in.
 */
export function trackScale(zoom: number): number {
    const [first] = ZOOM_SCALE
    if (zoom <= first[0]) return first[1]
    for (let index = 1; index < ZOOM_SCALE.length; index += 1) {
        const [from, low] = ZOOM_SCALE[index - 1]
        const [to, high] = ZOOM_SCALE[index]
        if (zoom <= to) return low + ((zoom - from) / (to - from)) * (high - low)
    }
    return ZOOM_SCALE[ZOOM_SCALE.length - 1][1]
}

/**
 * A length on the canvas that follows the scale of the symbols at each zoom. It is `length` pixels,
 * multiplied by the value of `by` for a feature when there is a `by`.
 */
export function reach(length: number, scaled: boolean, by?: ExpressionSpecification): number | ExpressionSpecification {
    const at = (share: number) => (by === undefined ? length * share : ['*', length * share, by])
    if (!scaled) return at(1) as number | ExpressionSpecification
    return ['interpolate', ['linear'], ['zoom'], ...ZOOM_SCALE.flatMap(([zoom, share]) => [zoom, at(share)])] as ExpressionSpecification
}

/** The width and height of a symbol image, in device pixels at two for each CSS pixel. It is drawn at half this size. */
export const ICON = 48

/** How far the distance field runs either side of a symbol's edge, in device pixels. */
const ICON_BUFFER = 4

/** A kind's symbol as a signed distance field, so one image takes any color and a ring. */
function symbolImage(kind: TrackKind): ImageData {
    return distanceField(ICON, ICON_BUFFER, (context) => {
        context.beginPath()
        if (kind === 'sensor') {
            context.lineWidth = 5
            context.arc(24, 24, 14, 0, Math.PI * 2)
            context.stroke()
            context.beginPath()
            context.arc(24, 24, 4.5, 0, Math.PI * 2)
            context.fill()
        } else {
            const [first, ...rest] = TRACK_OUTLINES[kind]
            context.moveTo(first[0], first[1])
            for (const [x, y] of rest) context.lineTo(x, y)
            context.closePath()
            context.fill()
        }
    })
}

const SYMBOLS = new Map<TrackKind, ImageData>()

/** The symbol of each kind, drawn one time for all maps. */
export function symbols(): Record<string, ImageData> {
    return Object.fromEntries(
        TRACK_KINDS.map((kind) => {
            let image = SYMBOLS.get(kind)
            if (image === undefined) {
                image = symbolImage(kind)
                SYMBOLS.set(kind, image)
            }
            return [`wui-track-${kind}`, image]
        }),
    )
}

/** The distance from the point of a track to the start of its label on the right, in pixels. */
export const labelOffset = (size: number) => Math.round(size * 0.75) + 4

/** The box of a track's symbol, centered on its point. */
export const trackSymbolBox = (point: RenderedPoint, size: number): PixelBox => [
    point.x - size / 2,
    point.y - size / 2,
    point.x + size / 2,
    point.y + size / 2,
]

/**
 * The box of a track's label beside the track. The width is approximately six pixels for each letter of the
 * 2xs text, and the padding.
 */
export const trackLabelBox = (point: RenderedPoint, size: number): PixelBox => {
    const left = point.x + labelOffset(size)
    return [left, point.y - 8, left + point.text.length * 6 + 8, point.y + 8]
}

/**
 * The labels that fit beside their tracks and cover no other label and no symbol of another track. The label
 * of the selected track is first, and then the others in the given order. The box of a label comes from its
 * length, with approximately six pixels for each letter of the 2xs text. The result does not include a label
 * whose far end is not `onGround`, so no label goes past the edge of a globe.
 */
export function placeLabels(
    points: readonly RenderedPoint[],
    selected: string | null,
    size: number,
    onGround: (x: number, y: number) => boolean = () => true,
): RenderedPoint[] {
    const symbols = points.map((point): [string, PixelBox] => [point.key, trackSymbolBox(point, size)])
    const ordered = [...points].sort((a, b) => Number(b.key === selected) - Number(a.key === selected))
    const taken: PixelBox[] = []
    const placed: RenderedPoint[] = []
    for (const point of ordered) {
        const box = trackLabelBox(point, size)
        const clear =
            point.key === selected ||
            (!taken.some((other) => overlaps(box, other)) &&
                !symbols.some(([key, symbol]) => key !== point.key && overlaps(box, symbol)) &&
                onGround(box[2], box[1]) &&
                onGround(box[2], box[3]))
        if (!clear) continue
        taken.push(box)
        placed.push(point)
    }
    return placed
}

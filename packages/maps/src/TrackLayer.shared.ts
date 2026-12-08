import type { WordsPart } from '@winterop-com/sokkel-ui/lib/words'
import type { MapLegendEntry } from './MapLegend'
import type { LngLat, Bounds } from './geometry'
import type { Feature, Point, LineString } from 'geojson'
import { ID_PROPERTY } from './context.shared'
import { type PreparedData, type RenderedPoint, type PixelBox } from './layer'
import { nearLongitude, overlaps } from './layer.shared'
import { distance, bearing as bearingTo, EARTH_RADIUS, normalizeBearing } from './geodesy'
import type { ExpressionSpecification } from 'maplibre-gl'
import { TRACK_OUTLINES } from '@winterop-com/sokkel-ui/lib/tracks'
import type { TrackAffiliation, TrackKind, TrackWords, Track, TrackData, TrackPace, TrackCourse, TrackDrawn } from './TrackLayer'

/** Every affiliation, in the order a legend lists them. */
export const TRACK_AFFILIATIONS: readonly TrackAffiliation[] = ['friend', 'hostile', 'neutral', 'unknown', 'pending']

/** Every kind, in the order a legend lists them. */
export const TRACK_KINDS: readonly TrackKind[] = ['vessel', 'aircraft', 'vehicle', 'sensor', 'satellite', 'other']

/** The color each affiliation is drawn in: a token per affiliation, so a theme can change them. */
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

/** The affiliations as a `MapLegend`'s entries, in the colors the layer paints; `trackCounts` gives their counts. */
export function trackLegendEntries(
    words: Partial<TrackWords> = {},
    affiliations: readonly TrackAffiliation[] = TRACK_AFFILIATIONS,
): MapLegendEntry[] {
    const said = { ...TRACK_WORDS, ...words }
    return affiliations.map((affiliation) => ({ label: said[affiliation], color: TRACK_COLORS[affiliation], shape: 'point' }))
}

/** How many of the tracks are of each affiliation, in the legend's order, for `MapLegend`'s `counts`. */
export function trackCounts(tracks: readonly Track[], affiliations: readonly TrackAffiliation[] = TRACK_AFFILIATIONS): number[] {
    return affiliations.map((affiliation) => tracks.filter((track) => track.affiliation === affiliation).length)
}

export const finite = (position: readonly number[] | undefined): position is LngLat =>
    position !== undefined &&
    position.length >= 2 &&
    Number.isFinite(position[0]) &&
    Number.isFinite(position[1]) &&
    Math.abs(position[1]) <= 90

/** How many bands a trail can fade in; a track in a later band fades in its affiliation's color. */
export const BAND_TONES = 8

/** The tone a trail fades in under the band at a place among the layer's bands. */
export const bandTone = (index: number) => `band-${String(index)}`

/**
 * Which of the layer's trail colors a track's trail fades in: its band's, when the layer names
 * that band among its first eight, its affiliation's otherwise. A gradient along a line takes one
 * color a layer, so each tone has a layer of its own.
 */
export function trailTone(track: Pick<Track, 'affiliation' | 'band'>, bands: readonly string[] = []): string {
    const index = track.band === undefined ? -1 : bands.indexOf(track.band)
    return index >= 0 && index < BAND_TONES ? bandTone(index) : track.affiliation
}

/** A track as the point its symbol is drawn at. */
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
        },
    }
}

/** A track's trail as one line through its past positions, oldest first, which the map fades along its length. */
export function trailFeature(track: Track, path: LngLat[], tone: string): Feature<LineString> {
    return {
        type: 'Feature',
        geometry: { type: 'LineString', coordinates: path },
        properties: { [ID_PROPERTY]: track.id, affiliation: track.affiliation, band: track.band ?? null, tone },
    }
}

/** The line on from a trail's end to where its track is drawn, which moves with the track while the trail stays. */
export function headFeature(track: Track, path: LngLat[]): Feature<LineString> {
    return {
        type: 'Feature',
        geometry: { type: 'LineString', coordinates: path },
        properties: { [ID_PROPERTY]: track.id, affiliation: track.affiliation, band: track.band ?? null },
    }
}

/** Positions as one line: each beside the one before it, so a line across the antimeridian runs on past 180 rather than back round the world. */
export function joined(positions: readonly LngLat[]): LngLat[] {
    const line: LngLat[] = []
    for (const [lng, lat] of positions) {
        const before = line.at(-1)
        line.push([before === undefined ? lng : nearLongitude(lng, before[0]), lat])
    }
    return line
}

/** The positions of a track's trail that can be read, oldest first, as one line. */
export const pastOf = (track: Track): LngLat[] => joined((track.trail ?? []).filter(finite))

/** A layer's data with nothing to hit or to fit. */
const drawnOnly = (features: Feature[]): PreparedData => ({
    collection: { type: 'FeatureCollection', features },
    byId: new Map(),
    bounds: null,
    unreadable: 0,
})

/**
 * Tracks as the map draws them. Each track is a point carrying its affiliation, kind, heading and
 * label. Each trail of two positions or more is one line through them, carrying the `tone` it
 * fades in (`trailTone`, by the layer's `bands`), and its head is the line on from its newest
 * position to where the track is now, so the layer moves the head with the track and leaves the
 * trail alone. A track whose position cannot be read is left out and counted; a trail's unreadable
 * positions are skipped. Of two tracks under one id the first is drawn, since the map tells its
 * features apart by their ids.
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

/** How long a track keeps going on its last report, in milliseconds, unless the layer says. */
export const COAST = 60_000

/**
 * The course a report sets a track on. A track with a speed and a heading goes on along its
 * heading at its speed (`moving`); any other stands where the report put it. `was` is where the
 * track was drawn when the report came, with the pace it had: the course starts that far off and
 * sheds it over `blend` (or over `transition`, for a track that is not moved on). A moving track
 * drawn ahead of its report waits for its course to reach it, so it never goes back, unless it is
 * further ahead than it could have run in a `coast`, which is a jump. All of it is reckoned on
 * the sphere, so it holds by the poles and across the antimeridian.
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

/** Where a course has brought its track `elapsed` milliseconds after its report, written into `out`. */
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
 * Where a course has brought its track `elapsed` milliseconds after its report: on along its
 * heading for at most `coast`, and as much nearer its course as it has settled, easing out.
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
 * How a track's symbol scales with the zoom, as a share of its size: a little smaller far out,
 * where many tracks share the canvas, its size at zoom 6, and a little larger close in.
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
 * A length on the canvas that follows the symbols as the zoom scales them: `length` pixels, times
 * what `by` gives for a feature when it is given.
 */
export function reach(length: number, scaled: boolean, by?: ExpressionSpecification): number | ExpressionSpecification {
    const at = (share: number) => (by === undefined ? length * share : ['*', length * share, by])
    if (!scaled) return at(1) as number | ExpressionSpecification
    return ['interpolate', ['linear'], ['zoom'], ...ZOOM_SCALE.flatMap(([zoom, share]) => [zoom, at(share)])] as ExpressionSpecification
}

/** The size of a symbol image on a side, in device pixels at twice the CSS pixel; it is drawn at half that. */
export const ICON = 48

/** How far the distance field runs either side of a symbol's edge, in device pixels. */
const ICON_BUFFER = 4

/**
 * A symbol drawn as a signed distance field, which maplibre colors with `icon-color` and rings with
 * `icon-halo-color`: the shape is painted, then each pixel takes its distance to the shape's edge,
 * 0.75 of full at the edge as maplibre reads it, rising inside and falling outside.
 */
function symbolImage(kind: TrackKind): ImageData {
    const canvas = document.createElement('canvas')
    canvas.width = ICON
    canvas.height = ICON
    const context = canvas.getContext('2d', { willReadFrequently: true })
    if (context === null) return new ImageData(ICON, ICON)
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
    const alpha = context.getImageData(0, 0, ICON, ICON).data
    const inside = new Uint8Array(ICON * ICON)
    for (let index = 0; index < inside.length; index += 1) inside[index] = alpha[index * 4 + 3] > 127 ? 1 : 0
    const edges: [number, number][] = []
    for (let y = 0; y < ICON; y += 1) {
        for (let x = 0; x < ICON; x += 1) {
            const here = inside[y * ICON + x]
            const differs =
                (x > 0 && inside[y * ICON + x - 1] !== here) ||
                (x < ICON - 1 && inside[y * ICON + x + 1] !== here) ||
                (y > 0 && inside[(y - 1) * ICON + x] !== here) ||
                (y < ICON - 1 && inside[(y + 1) * ICON + x] !== here)
            if (differs) edges.push([x, y])
        }
    }
    const image = new ImageData(ICON, ICON)
    for (let y = 0; y < ICON; y += 1) {
        for (let x = 0; x < ICON; x += 1) {
            let nearest = Infinity
            for (const [ex, ey] of edges) nearest = Math.min(nearest, (ex - x) ** 2 + (ey - y) ** 2)
            const reach = Math.max(0, Math.sqrt(nearest) - 0.5)
            const signed = inside[y * ICON + x] === 1 ? -reach : reach
            const value = 1 - (signed / ICON_BUFFER + 0.25)
            const at = (y * ICON + x) * 4
            image.data[at] = 0
            image.data[at + 1] = 0
            image.data[at + 2] = 0
            image.data[at + 3] = Math.round(255 * Math.min(1, Math.max(0, value)))
        }
    }
    return image
}

const SYMBOLS = new Map<TrackKind, ImageData>()

/** Each kind's symbol, drawn once for every map. */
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

/** How far right of its track's point a label starts, in pixels. */
export const labelOffset = (size: number) => Math.round(size * 0.75) + 4

/** A track's symbol's box, centered on its point. */
export const trackSymbolBox = (point: RenderedPoint, size: number): PixelBox => [
    point.x - size / 2,
    point.y - size / 2,
    point.x + size / 2,
    point.y + size / 2,
]

/** A track label's box beside its track: about six pixels a letter of the 2xs text, and its padding. */
export const trackLabelBox = (point: RenderedPoint, size: number): PixelBox => {
    const left = point.x + labelOffset(size)
    return [left, point.y - 8, left + point.text.length * 6 + 8, point.y + 8]
}

/**
 * The labels that fit beside their tracks without covering another label or another track's
 * symbol: the selected track's first, then in the order given, each taken only where it is clear.
 * A label's box is reckoned from its length, at about six pixels a letter of the 2xs text. A label
 * whose far end is not `onGround` is left out, so none hangs past the rim of a globe.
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

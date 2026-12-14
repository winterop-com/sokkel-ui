import {
    distance,
    bearing,
    rhumbDistance,
    rhumbBearing,
    rhumbMiddle,
    greatCircle,
    type DistanceUnit,
    formatDistance,
    formatBearing,
} from './geodesy'
import type { WordsPart, WordMessages } from '@winterop-com/sokkel-ui/lib/words'
import type { RenderedPoint, PixelBox, PlacedText } from './layer'
import type { LngLat, Bounds } from './geometry'
import type { Feature, LineString } from 'geojson'
import { ID_PROPERTY } from './context.shared'
import { TONE_PROPERTY, toneOf } from './tone'
import { type GlMesh } from './effects'
import { mercator, toneIndex, idPhase, relativeMesh } from './effects.shared'
import type { LinkWords, LinkPath, MapLink, LinkData } from './LinkLayer'

export const LINK_WORDS: LinkWords = {
    measured: (distance, bearing) => `${distance} · ${bearing}`,
}

/** Where a catalog holds a link layer's words, and the arguments its phrases name. */
export const LINK_PART: WordsPart<LinkWords> = { id: 'link', words: LINK_WORDS, args: { measured: 'distance bearing' } }

/** A link layer's phrases as ICU messages in English, for the catalog. */
export const LINK_MESSAGES: WordMessages<LinkWords> = {
    measured: '{distance} · {bearing}',
}

/** A measure chip's box, standing 8 above its link's middle: about seven pixels a letter of the xs text, and its padding. */
export const measureBox = (point: RenderedPoint): PixelBox => {
    const half = (point.text.length * 7 + 12) / 2
    return [point.x - half, point.y - 28, point.x + half, point.y - 8]
}

/** How far apart the positions of a great-circle link are drawn at most, in meters, and the most a link is drawn with. */
const STEP = 50_000

const MOST_STEPS = 64

const readable = (position: readonly number[]) =>
    position.length >= 2 && Number.isFinite(position[0]) && Number.isFinite(position[1]) && Math.abs(position[1]) <= 90

/** What a link measures and where its middle is: along the great circle, or along the straight line on the map. */
export function linkMeasure(
    from: LngLat,
    to: LngLat,
    path: LinkPath = 'great-circle',
): { meters: number; bearing: number; middle: LngLat } {
    if (path === 'straight') return { meters: rhumbDistance(from, to), bearing: rhumbBearing(from, to), middle: rhumbMiddle(from, to) }
    return { meters: distance(from, to), bearing: bearing(from, to), middle: greatCircle(from, to, 2)[1] }
}

/** The positions a link is drawn through: its two ends when straight, or enough of its great circle that it curves smoothly. */
export function linkLine(from: LngLat, to: LngLat, path: LinkPath = 'great-circle'): LngLat[] {
    if (path === 'straight') return [from, to]
    const steps = Math.min(MOST_STEPS, Math.max(1, Math.ceil(distance(from, to) / STEP)))
    return steps === 1 ? [from, to] : greatCircle(from, to, steps)
}

/** How high an arc rises at its middle, as a share of the link's length on the map, when `arc` is true. */
export const ARC_HEIGHT = 0.2

/** The fewest steps an arc is drawn in, so it curves smoothly however short the link. */
export const ARC_STEPS = 32

const radians = (value: number) => (value * Math.PI) / 180

const degrees = (value: number) => (value * 180) / Math.PI

/** How far north a latitude stands on a Mercator map, in degrees of longitude, and back. */
const stretched = (lat: number) => degrees(Math.log(Math.tan(Math.PI / 4 + radians(Math.max(-85, Math.min(85, lat))) / 2)))

const unstretched = (y: number) => Math.max(-85, Math.min(85, degrees(2 * Math.atan(Math.exp(radians(y))) - Math.PI / 2)))

/**
 * A line lifted into an arc: each position moved off the line between its ends, on the map, by
 * `height` of that line's length at the middle and less toward the ends (a half sine), to the
 * north side of it, or to its west where it runs due north or south.
 */
export function arcLine(line: readonly LngLat[], height: number = ARC_HEIGHT): LngLat[] {
    if (line.length < 2 || height === 0) return [...line]
    const points = line.map(([lng, lat]): LngLat => [lng, stretched(lat)])
    const [[x0, y0], [x1, y1]] = [points[0], points[points.length - 1]]
    const chord = Math.hypot(x1 - x0, y1 - y0)
    if (chord === 0) return [...line]
    let [nx, ny] = [-(y1 - y0) / chord, (x1 - x0) / chord]
    if (ny < 0 || (ny === 0 && nx > 0)) [nx, ny] = [-nx, -ny]
    const along = [0]
    for (let index = 1; index < points.length; index += 1) {
        along.push(along[index - 1] + Math.hypot(points[index][0] - points[index - 1][0], points[index][1] - points[index - 1][1]))
    }
    const total = along[along.length - 1] || 1
    return points.map(([x, y], index) => {
        const lift = height * chord * Math.sin((Math.PI * along[index]) / total)
        return [x + nx * lift, unstretched(y + ny * lift)]
    })
}

/** The positions an arced link is lifted from: enough of its great circle, or of its straight line on the map. */
function arcBase(from: LngLat, to: LngLat, path: LinkPath): LngLat[] {
    if (path === 'great-circle') return greatCircle(from, to, Math.max(ARC_STEPS, linkLine(from, to).length - 1))
    const [y0, y1] = [stretched(from[1]), stretched(to[1])]
    // The short way round, its longitudes running on past 180 rather than back through 0.
    const across = ((((to[0] - from[0]) % 360) + 540) % 360) - 180
    return Array.from({ length: ARC_STEPS + 1 }, (_, index): LngLat => {
        const f = index / ARC_STEPS
        return [from[0] + across * f, unstretched(y0 + (y1 - y0) * f)]
    })
}

/**
 * Links made ready to draw, as one line each carrying its tone and whether it is dashed; each link's
 * path, dash and measure its own or the layer's, and with `arc` above 0 each line lifted into an arc
 * that high, its measure then written at the arc's middle. A link whose ends cannot be read is left
 * out and counted.
 */
export function linkData(
    links: readonly MapLink[],
    {
        path = 'great-circle',
        dashed = false,
        measure = false,
        unit = 'km',
        locale = 'en-US',
        words = LINK_WORDS,
        arc = 0,
    }: {
        path?: LinkPath
        dashed?: boolean
        measure?: boolean
        unit?: DistanceUnit
        locale?: string
        words?: LinkWords
        arc?: number
    } = {},
): LinkData {
    const features: Feature<LineString>[] = []
    const byId = new Map<string, Feature>()
    const groups = new Map<string, string>()
    const measures: PlacedText[] = []
    let [west, south, east, north] = [Infinity, Infinity, -Infinity, -Infinity]
    for (const link of links) {
        if (!readable(link.from) || !readable(link.to)) continue
        const way = link.path ?? path
        const line = arc > 0 ? arcLine(arcBase(link.from, link.to, way), arc) : linkLine(link.from, link.to, way)
        const feature: Feature<LineString> = {
            type: 'Feature',
            geometry: { type: 'LineString', coordinates: line },
            properties: { [ID_PROPERTY]: link.id, [TONE_PROPERTY]: toneOf(link.tone), dashed: link.dashed ?? dashed },
        }
        features.push(feature)
        byId.set(link.id, feature)
        if (link.group !== undefined) groups.set(link.id, link.group)
        for (const [lng, lat] of line) {
            west = Math.min(west, lng)
            east = Math.max(east, lng)
            south = Math.min(south, lat)
            north = Math.max(north, lat)
        }
        if (link.measure ?? measure) {
            const measured = linkMeasure(link.from, link.to, way)
            measures.push({
                key: link.id,
                at: arc > 0 ? line[Math.round((line.length - 1) / 2)] : measured.middle,
                text: words.measured(formatDistance(measured.meters, unit, locale), formatBearing(measured.bearing)),
            })
        }
    }
    const bounds: Bounds | null = features.length === 0 ? null : [west, south, east, north]
    return {
        links: {
            collection: { type: 'FeatureCollection', features },
            byId,
            bounds,
            unreadable: links.length - features.length,
            groups: groups.size === 0 ? undefined : groups,
        },
        measures,
    }
}

/** How busy a link is unless it says. */
export const DEFAULT_RATE = 0.5

/**
 * Each link as a strip of quads for the flow, one for each step of its line, every vertex carrying
 * the step's two ends on the Mercator square, which end and side of the strip it is, how far along
 * the link it stands (0 at `from`, 1 at `to`), the link's rate, its tone and its own start; positions
 * are offsets from the mesh's origin.
 */
export function flowMesh(lines: readonly Feature<LineString>[], rates: ReadonlyMap<string, number>): GlMesh {
    const vertices: number[] = []
    const indices: number[] = []
    for (const feature of lines) {
        const id = String(feature.properties?.[ID_PROPERTY] ?? '')
        const points = (feature.geometry.coordinates as LngLat[]).map(mercator)
        const along = [0]
        for (let index = 1; index < points.length; index += 1) {
            along.push(along[index - 1] + Math.hypot(points[index][0] - points[index - 1][0], points[index][1] - points[index - 1][1]))
        }
        const total = along[along.length - 1]
        if (points.length < 2 || !(total > 0)) continue
        const rate = Math.min(1, Math.max(0, rates.get(id) ?? DEFAULT_RATE))
        const tone = toneIndex(toneOf(feature.properties?.[TONE_PROPERTY] as string | undefined))
        const start = idPhase(id)
        for (let index = 0; index + 1 < points.length; index += 1) {
            const [a, b] = [points[index], points[index + 1]]
            const first = vertices.length / 10
            for (const end of [0, 1]) {
                for (const side of [-1, 1]) vertices.push(a[0], a[1], b[0], b[1], end, side, along[index + end] / total, rate, tone, start)
            }
            indices.push(first, first + 1, first + 2, first + 1, first + 3, first + 2)
        }
    }
    return relativeMesh(vertices, 10, [0, 2], indices)
}

/** How much of the layer's opacity a line keeps under a flow, unless it is under the pointer or selected. */
/** How much wider than its line a link's flow strip is, in pixels. */
export const FLOW_WIDTH = 3

export const FLOW_LINE = 0.3

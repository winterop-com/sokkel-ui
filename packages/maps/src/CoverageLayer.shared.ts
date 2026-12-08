import type { Polygon, Feature, LineString } from 'geojson'
import { arc, type DistanceUnit, inUnit, UNIT_SYMBOLS, destination } from './geodesy'
import type { LngLat, Bounds } from './geometry'
import type { PlacedText } from './layer'
import { toneOf, TONE_PROPERTY } from './tone'
import { ID_PROPERTY } from './context.shared'
import { type GlMesh } from './effects'
import { toneIndex, idPhase, mercator, relativeMesh } from './effects.shared'
import type { SensorCone, RangeRings, CoverageData, CoverageSweep } from './CoverageLayer'

/** How much of its tone a cone's nearest band carries; each band further out carries less, down to nearly none. */
export const CONE_FILL = 0.28

/** How fast a cone fades with distance: each band's share of `CONE_FILL` is its nearness to the sensor raised to this. */
export const CONE_FADE = 1.6

/** How many positions an arc of a circle is drawn with, per degree it turns, and the fewest. */
const PER_DEGREE = 1 / 4

const FEWEST = 4

/** One band of a cone, from one distance to another: a wedge, a ring round a hole, or a whole disc. */
function bandRing(cone: SensorCone, inner: number, outer: number): Polygon['coordinates'] {
    const width = Math.min(360, Math.max(0, cone.width ?? 360))
    const bearing = cone.bearing ?? 0
    if (width >= 360) {
        const outside = arc(cone.position, outer, 0, 360, 72)
        return inner <= 0 ? [outside] : [outside, arc(cone.position, inner, 360, 0, 72)]
    }
    const steps = Math.max(FEWEST, Math.ceil(width * PER_DEGREE))
    const [from, to] = [bearing - width / 2, bearing + width / 2]
    const outside = arc(cone.position, outer, from, to, steps)
    const inside = inner <= 0 ? [cone.position] : arc(cone.position, inner, to, from, steps)
    return [[...outside, ...inside, outside[0]]]
}

/** A cone's edge: round the wedge from the sensor and back, or the whole circle. */
function coneEdge(cone: SensorCone): LngLat[] {
    const width = Math.min(360, Math.max(0, cone.width ?? 360))
    if (width >= 360) return arc(cone.position, cone.range, 0, 360, 72)
    const bearing = cone.bearing ?? 0
    const steps = Math.max(FEWEST, Math.ceil(width * PER_DEGREE))
    return [cone.position, ...arc(cone.position, cone.range, bearing - width / 2, bearing + width / 2, steps), cone.position]
}

/**
 * A ring's distance as it is written on the ring: in the unit with no more figures than it has
 * (`20 km`, `2.5 NM`), and whole meters under a kilometer.
 */
export function ringDistance(meters: number, unit: DistanceUnit = 'km', locale = 'en-US'): string {
    const small = unit === 'km' && meters < 1000
    const value = small ? meters : inUnit(meters, unit)
    return `${new Intl.NumberFormat(locale, { maximumFractionDigits: small ? 0 : 2 }).format(value)} ${small ? 'm' : UNIT_SYMBOLS[unit]}`
}

const readable = (position: readonly number[]) =>
    Number.isFinite(position[0]) && Number.isFinite(position[1]) && Math.abs(position[1]) <= 90

/**
 * Cones and rings made ready to draw. Each cone is cut into `bands` bands from the sensor out, each
 * carrying `fade`, from 1 for the nearest to the share of the range the last begins at, which the
 * fill follows, and its edge drawn round it; each ring is a circle at its distance, its distance
 * written at `labelBearing` on it. A cone or ring whose position or range cannot be read is left out.
 */
export function coverageData(
    cones: readonly SensorCone[],
    rings: readonly RangeRings[],
    { bands = 6, unit = 'km', locale = 'en-US' }: { bands?: number; unit?: DistanceUnit; locale?: string } = {},
): CoverageData {
    const features: Feature[] = []
    const labels: PlacedText[] = []
    const all: LngLat[] = []
    const count = Math.max(1, Math.round(bands))
    let unreadable = 0
    for (const cone of cones) {
        if (!readable(cone.position) || !(cone.range > 0)) {
            unreadable += 1
            continue
        }
        const tone = toneOf(cone.tone)
        for (let band = 0; band < count; band += 1) {
            const coordinates = bandRing(cone, (cone.range * band) / count, (cone.range * (band + 1)) / count)
            features.push({
                type: 'Feature',
                geometry: { type: 'Polygon', coordinates },
                properties: { [ID_PROPERTY]: `${cone.id}#${String(band)}`, kind: 'band', [TONE_PROPERTY]: tone, fade: 1 - band / count },
            })
        }
        const edge = coneEdge(cone)
        all.push(...edge)
        features.push({
            type: 'Feature',
            geometry: { type: 'LineString', coordinates: edge } satisfies LineString,
            properties: { [ID_PROPERTY]: `${cone.id}#edge`, kind: 'edge', [TONE_PROPERTY]: tone },
        })
    }
    for (const ring of rings) {
        if (!readable(ring.position)) {
            unreadable += 1
            continue
        }
        const tone = toneOf(ring.tone)
        for (const meters of ring.distances) {
            if (!(meters > 0)) continue
            const circle = arc(ring.position, meters, 0, 360, 72)
            all.push(...circle)
            features.push({
                type: 'Feature',
                geometry: { type: 'LineString', coordinates: circle },
                properties: { [ID_PROPERTY]: `${ring.id}#${String(meters)}`, kind: 'ring', [TONE_PROPERTY]: tone },
            })
            labels.push({
                key: `${ring.id}#${String(meters)}`,
                at: destination(ring.position, ring.labelBearing ?? 0, meters),
                text: ringDistance(meters, unit, locale),
            })
        }
    }
    const bounds: Bounds | null =
        all.length === 0
            ? null
            : [
                  Math.min(...all.map((at) => at[0])),
                  Math.min(...all.map((at) => at[1])),
                  Math.max(...all.map((at) => at[0])),
                  Math.max(...all.map((at) => at[1])),
              ]
    return { shapes: { collection: { type: 'FeatureCollection', features }, byId: new Map(), bounds, unreadable }, labels }
}

/** A sweep's turn and its trail unless given: a turn every four seconds, its glow a quarter turn behind. */
/** How many degrees the sweep's bright leading edge spans. */
export const SWEEP_EDGE = 1.2

export const SWEEP: Required<CoverageSweep> = { period: 4000, trail: 90 }

/** How many degrees each step of a swept cone turns, and how many rings it is cut into from the sensor out. */
const SWEEP_STEP = 2

const SWEEP_RINGS = 6

/** A sector's beam turns this far past the far edge before it starts again, in place of a whole circle; enough that it never wraps. */
const NO_WRAP = 100_000

/**
 * Each cone as a fan of triangles for the sweep, every vertex carrying where it stands, its angle
 * from where the beam starts, its share of the range, the degrees a turn covers and those it wraps
 * at (a disc wraps at 360; a sector's beam crosses it and its trail leaves before it starts again),
 * its tone and the cone's own start in the turn; positions are offsets from the mesh's origin.
 */
export function sweepMesh(cones: readonly SensorCone[], trail: number = SWEEP.trail): GlMesh {
    const vertices: number[] = []
    const indices: number[] = []
    for (const cone of cones) {
        if (!readable(cone.position) || !(cone.range > 0)) continue
        const width = Math.min(360, Math.max(0, cone.width ?? 360))
        if (width === 0) continue
        const disc = width >= 360
        const from = disc ? 0 : (cone.bearing ?? 0) - width / 2
        const steps = Math.max(FEWEST, Math.ceil(width / SWEEP_STEP))
        const [cycle, wrap] = disc ? [360, 360] : [width + trail, NO_WRAP]
        const [tone, start] = [toneIndex(toneOf(cone.tone)), idPhase(cone.id)]
        const first = vertices.length / 8
        for (let step = 0; step <= steps; step += 1) {
            const angle = (width * step) / steps
            for (let ring = 0; ring <= SWEEP_RINGS; ring += 1) {
                const at = ring === 0 ? cone.position : destination(cone.position, from + angle, (cone.range * ring) / SWEEP_RINGS)
                // Longitudes run on past 180 from the sensor's rather than jump back, so a cone across the antimeridian stays whole.
                const lng = cone.position[0] + (((((at[0] - cone.position[0]) % 360) + 540) % 360) - 180)
                vertices.push(...mercator([lng, at[1]]), angle, ring / SWEEP_RINGS, cycle, wrap, tone, start)
            }
        }
        const row = SWEEP_RINGS + 1
        for (let step = 0; step < steps; step += 1) {
            for (let ring = 0; ring < SWEEP_RINGS; ring += 1) {
                const [a, b] = [first + step * row + ring, first + (step + 1) * row + ring]
                indices.push(a, b, b + 1, a, b + 1, a + 1)
            }
        }
    }
    return relativeMesh(vertices, 8, [0], indices)
}

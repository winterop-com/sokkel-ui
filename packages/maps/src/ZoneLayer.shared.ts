import type { RenderedPoint, PixelBox, PlacedText } from './layer'
import type { LngLat, Bounds } from './geometry'
import type { Polygon, MultiPolygon, Feature } from 'geojson'
import { ID_PROPERTY } from './context.shared'
import { TONE_PROPERTY, toneOf, type MapTone, MAP_TONE_COLORS } from './tone'
import type { MapLegendEntry } from './MapLegend'
import type { Zone, ZoneFill, ZoneEdge, ZoneData } from './ZoneLayer'

/**
 * The box of a zone's label, centered on the middle of the zone. The width is approximately six pixels for
 * each letter of the 2xs text, and the padding.
 */
export const zoneLabelBox = (point: RenderedPoint): PixelBox => {
    const half = (point.text.length * 6 + 8) / 2
    return [point.x - half, point.y - 8, point.x + half, point.y + 8]
}

/** The opacity of the fill of a solid zone: normal, below the pointer and selected. */
export const ZONE_FILL = { rest: 0.18, hover: 0.24, selected: 0.3 } as const

const finite = (position: readonly number[]): boolean =>
    position.length >= 2 && Number.isFinite(position[0]) && Number.isFinite(position[1]) && Math.abs(position[1]) <= 90

/** A ring closed on its first position, or null when it has fewer than three positions it can read. */
function closedRing(ring: readonly (readonly number[])[]): LngLat[] | null {
    const read = ring.filter(finite).map((position): LngLat => [position[0], position[1]])
    if (read.length < 3) return null
    const [first, last] = [read[0], read[read.length - 1]]
    return first[0] === last[0] && first[1] === last[1] ? (read.length < 4 ? null : read) : [...read, first]
}

/** The area of a zone as a GeoJSON geometry with closed rings, or null when it has no ring that can be drawn. */
export function zoneGeometry(area: Zone['area']): Polygon | MultiPolygon | null {
    if (Array.isArray(area)) {
        const ring = closedRing(area as readonly LngLat[])
        return ring === null ? null : { type: 'Polygon', coordinates: [ring] }
    }
    const shape = area as Polygon | MultiPolygon
    const polygons = shape.type === 'Polygon' ? [shape.coordinates] : shape.type === 'MultiPolygon' ? shape.coordinates : []
    const read = polygons
        .map((rings) => rings.map(closedRing))
        .filter((rings): rings is LngLat[][] => rings.length > 0 && rings.every((ring) => ring !== null))
    if (read.length === 0) return null
    return read.length === 1 ? { type: 'Polygon', coordinates: read[0] } : { type: 'MultiPolygon', coordinates: read }
}

/** The signed area of a closed ring in square degrees, and its centroid, by the shoelace formula. */
function ringCentroid(ring: readonly LngLat[]): { area: number; center: LngLat } {
    let twice = 0
    let x = 0
    let y = 0
    for (let index = 0; index + 1 < ring.length; index += 1) {
        const [x0, y0] = ring[index]
        const [x1, y1] = ring[index + 1]
        const cross = x0 * y1 - x1 * y0
        twice += cross
        x += (x0 + x1) * cross
        y += (y0 + y1) * cross
    }
    if (Math.abs(twice) < 1e-12) {
        const count = ring.length - 1
        const sum = ring.slice(0, count).reduce<LngLat>((total, [lng, lat]) => [total[0] + lng, total[1] + lat], [0, 0])
        return { area: 0, center: [sum[0] / count, sum[1] / count] }
    }
    return { area: Math.abs(twice / 2), center: [x / (3 * twice), y / (3 * twice)] }
}

/**
 * The sign of a `line-offset` that moves a line from the edge of a zone to its outside. It is -1 when the
 * outline goes counterclockwise on the map, and 1 when it goes clockwise.
 */
export function zoneOutward(geometry: Polygon | MultiPolygon): 1 | -1 {
    const ring = (geometry.type === 'Polygon' ? geometry.coordinates[0] : geometry.coordinates[0][0]) as LngLat[]
    let twice = 0
    for (let index = 0; index + 1 < ring.length; index += 1)
        twice += ring[index][0] * ring[index + 1][1] - ring[index + 1][0] * ring[index][1]
    return twice >= 0 ? -1 : 1
}

/** The position of a zone's label: the middle of the area in its outline, or of its largest part. */
export function zoneCenter(geometry: Polygon | MultiPolygon): LngLat {
    const outers = (geometry.type === 'Polygon' ? [geometry.coordinates[0]] : geometry.coordinates.map((rings) => rings[0])) as LngLat[][]
    return outers.map(ringCentroid).reduce((largest, each) => (each.area > largest.area ? each : largest)).center
}

/**
 * Prepares zones for the map. The fill and edge of a zone are its own, or those of the layer. The result does
 * not include a zone whose area is not readable, but counts it.
 */
export function zoneData(zones: readonly Zone[], fill: ZoneFill = 'solid', edge: ZoneEdge = 'solid'): ZoneData {
    const features: Feature[] = []
    const byId = new Map<string, Feature>()
    const groups = new Map<string, string>()
    const labels: PlacedText[] = []
    let bounds: Bounds | null = null
    for (const zone of zones) {
        const geometry = zoneGeometry(zone.area)
        if (geometry === null) continue
        const feature: Feature = {
            type: 'Feature',
            geometry,
            properties: {
                [ID_PROPERTY]: zone.id,
                [TONE_PROPERTY]: toneOf(zone.tone),
                fill: zone.fill ?? fill,
                edge: zone.edge ?? edge,
                label: zone.label ?? null,
                outward: zoneOutward(geometry),
            },
        }
        features.push(feature)
        byId.set(zone.id, feature)
        if (zone.group !== undefined) groups.set(zone.id, zone.group)
        const rings = geometry.type === 'Polygon' ? [geometry.coordinates[0]] : geometry.coordinates.map((each) => each[0])
        for (const [lng, lat] of rings.flat()) {
            bounds =
                bounds === null
                    ? [lng, lat, lng, lat]
                    : [Math.min(bounds[0], lng), Math.min(bounds[1], lat), Math.max(bounds[2], lng), Math.max(bounds[3], lat)]
        }
        if (zone.label !== undefined && zone.label !== '') labels.push({ key: zone.id, at: zoneCenter(geometry), text: zone.label })
    }
    return {
        zones: {
            collection: { type: 'FeatureCollection', features },
            byId,
            bounds,
            unreadable: zones.length - features.length,
            groups: groups.size === 0 ? undefined : groups,
        },
        labels,
    }
}

/**
 * A legend line for the zones of a tone, with the same look as on the map. It is a light tint, diagonal lines
 * or no fill, with an edge in the tone.
 */
export function zoneLegendEntry(label: string, tone: MapTone, fill: ZoneFill = 'solid', color = MAP_TONE_COLORS[tone]): MapLegendEntry {
    const ground =
        fill === 'solid'
            ? `color-mix(in oklab, ${color} ${String(Math.round(ZONE_FILL.rest * 100))}%, var(--card))`
            : fill === 'hatched'
              ? `repeating-linear-gradient(135deg, ${color} 0 1px, transparent 1px 4px)`
              : 'transparent'
    return { label, color: ground, edge: color, shape: 'area' }
}

/** The width, blur and opacity of a zone's glow, which is just outside the edge. */
export const ZONE_GLOW = { width: 10, blur: 8, opacity: 0.55 } as const

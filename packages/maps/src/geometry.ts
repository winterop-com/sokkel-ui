import type { Feature, FeatureCollection, Geometry, Position } from 'geojson'

/** West, south, east and north, in degrees. */
export type Bounds = [number, number, number, number]

/** A longitude and a latitude. */
export type LngLat = [number, number]

function visit(geometry: Geometry | null, each: (position: Position) => void): void {
    if (geometry === null) return
    switch (geometry.type) {
        case 'Point':
            each(geometry.coordinates)
            return
        case 'MultiPoint':
        case 'LineString':
            geometry.coordinates.forEach(each)
            return
        case 'MultiLineString':
        case 'Polygon':
            geometry.coordinates.forEach((line) => line.forEach(each))
            return
        case 'MultiPolygon':
            geometry.coordinates.forEach((polygon) => polygon.forEach((ring) => ring.forEach(each)))
            return
        case 'GeometryCollection':
            geometry.geometries.forEach((part) => visit(part, each))
    }
}

/** A longitude brought into -180 to 180, where it lies outside. */
/** A longitude from -180 to 180. A map that moved past the date line continues to count. */
export const wrapLongitude = (lng: number) => (lng >= -180 && lng <= 180 ? lng : ((((lng + 180) % 360) + 360) % 360) - 180)

/**
 * The west and east limits that contain every span of longitude. Each span is a west and an east that is not
 * more than 360 degrees farther.
 *
 * When more than half of the world between the spans is empty, the limits go across the antimeridian, and the
 * east is then past 180. For example, the limits for islands on the two sides of it are 177 to 181.5, and not
 * the full world.
 */
export function longitudeSpan(spans: readonly (readonly [number, number])[]): [number, number] | null {
    if (spans.length === 0) return null
    const sorted = spans
        .map(([west, east]): [number, number] => [wrapLongitude(west), wrapLongitude(west) + Math.min(360, Math.max(0, east - west))])
        .sort((a, b) => a[0] - b[0])
    const merged: [number, number][] = []
    for (const [west, east] of sorted) {
        const last = merged.at(-1)
        if (last !== undefined && west <= last[1]) last[1] = Math.max(last[1], east)
        else merged.push([west, east])
    }
    // A run that reaches past 180 onto the first runs joins them across the antimeridian.
    while (merged.length > 1 && (merged.at(-1) as [number, number])[1] - 360 >= merged[0][0]) {
        const joined = merged.shift() as [number, number]
        const last = merged[merged.length - 1]
        last[1] = Math.max(last[1], joined[1] + 360)
    }
    const first = merged[0]
    const last = merged[merged.length - 1]
    if (merged.some(([west, east]) => east - west >= 360)) return [-180, 180]
    for (let index = 0; index < merged.length - 1; index += 1)
        if (merged[index + 1][0] - merged[index][1] > 180) return [merged[index + 1][0], merged[index][1] + 360]
    return [first[0], last[1]]
}

/**
 * The extent of all features in the collections, or null when none has coordinates. Its east is past 180 when
 * it goes across the antimeridian.
 */
export function boundsOf(collections: readonly FeatureCollection[]): Bounds | null {
    let west = Infinity
    let south = Infinity
    let east = -Infinity
    let north = -Infinity
    const each = (visitor: (position: Position) => void) => {
        for (const collection of collections) for (const feature of collection.features) visit(feature.geometry, visitor)
    }
    each(([lng, lat]) => {
        if (lng < west) west = lng
        if (lng > east) east = lng
        if (lat < south) south = lat
        if (lat > north) north = lat
    })
    if (west === Infinity) return null
    // Within half the world the plain extent is the narrowest; past it, the antimeridian may hold a narrower one.
    if (east - west <= 180) return [west, south, east, north]
    const longitudes: [number, number][] = []
    each(([lng]) => longitudes.push([lng, lng]))
    const span = longitudeSpan(longitudes) ?? [west, east]
    return [span[0], south, span[1], north]
}

/** The extent of the features with the given ids, or null when none of them has coordinates. */
export function boundsOfIds(collection: FeatureCollection, ids: Iterable<string>): Bounds | null {
    const wanted = new Set(ids)
    const features = collection.features.filter((feature) => feature.id !== undefined && wanted.has(String(feature.id)))
    return boundsOf([{ type: 'FeatureCollection', features }])
}

function isPosition(value: unknown): boolean {
    if (!Array.isArray(value) || value.length < 2) return false
    const [lng, lat] = value as unknown[]
    return typeof lng === 'number' && typeof lat === 'number' && Number.isFinite(lng) && Number.isFinite(lat) && Math.abs(lat) <= 90
}

function isLine(value: unknown, least: number): boolean {
    return Array.isArray(value) && value.length >= least && value.every(isPosition)
}

function isPolygon(value: unknown): boolean {
    return Array.isArray(value) && value.length > 0 && value.every((ring) => isLine(ring, 4))
}

/**
 * Whether a map can draw a geometry. Its type must be known, and its positions must be finite numbers with a
 * latitude that is possible on a map. A line must have two positions, and a ring must have four. A missing
 * geometry is a feature without a place, and does not count as unreadable.
 */
export function isReadable(geometry: Geometry | null | undefined): boolean {
    if (geometry === null || geometry === undefined) return true
    const shape = geometry as { type?: unknown; coordinates?: unknown; geometries?: unknown }
    const coordinates = shape.coordinates
    switch (shape.type) {
        case 'Point':
            return isPosition(coordinates)
        case 'MultiPoint':
            return isLine(coordinates, 1)
        case 'LineString':
            return isLine(coordinates, 2)
        case 'MultiLineString':
            return Array.isArray(coordinates) && coordinates.every((line) => isLine(line, 2))
        case 'Polygon':
            return isPolygon(coordinates)
        case 'MultiPolygon':
            return Array.isArray(coordinates) && coordinates.length > 0 && coordinates.every(isPolygon)
        case 'GeometryCollection':
            return Array.isArray(shape.geometries) && (shape.geometries as Geometry[]).every((part) => part !== null && isReadable(part))
        default:
            return false
    }
}

/** The union of extents, or null when there are none. It goes across the antimeridian when that is narrower. */
export function unionBounds(extents: readonly (Bounds | null)[]): Bounds | null {
    const present = extents.filter((extent): extent is Bounds => extent !== null)
    const span = longitudeSpan(present.map((extent) => [extent[0], extent[2]]))
    if (span === null) return null
    let south = Infinity
    let north = -Infinity
    for (const extent of present) {
        south = Math.min(south, extent[1])
        north = Math.max(north, extent[3])
    }
    return [span[0], south, span[1], north]
}

function ringArea(ring: Position[]): number {
    let sum = 0
    for (let index = 0, previous = ring.length - 1; index < ring.length; previous = index, index += 1) {
        sum += (ring[previous][0] - ring[index][0]) * (ring[previous][1] + ring[index][1])
    }
    return Math.abs(sum / 2)
}

function inside([x, y]: LngLat, polygon: Position[][]): boolean {
    let within = false
    for (const ring of polygon) {
        for (let index = 0, previous = ring.length - 1; index < ring.length; previous = index, index += 1) {
            const [xi, yi] = ring[index]
            const [xj, yj] = ring[previous]
            if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) within = !within
        }
    }
    return within
}

/** The midpoint of the widest stretch of a polygon along one latitude, or null if it misses. */
function widestAcross(polygon: Position[][], y: number): LngLat | null {
    const crossings: number[] = []
    for (const ring of polygon) {
        for (let index = 0, previous = ring.length - 1; index < ring.length; previous = index, index += 1) {
            const [xi, yi] = ring[index]
            const [xj, yj] = ring[previous]
            if (yi > y !== yj > y) crossings.push(((xj - xi) * (y - yi)) / (yj - yi) + xi)
        }
    }
    crossings.sort((a, b) => a - b)
    let best: LngLat | null = null
    let width = 0
    for (let index = 0; index + 1 < crossings.length; index += 2) {
        const span = crossings[index + 1] - crossings[index]
        if (span > width) {
            width = span
            best = [(crossings[index] + crossings[index + 1]) / 2, y]
        }
    }
    return best
}

function polygonAnchor(polygon: Position[][]): LngLat {
    const outer = polygon[0]
    let area = 0
    let cx = 0
    let cy = 0
    for (let index = 0, previous = outer.length - 1; index < outer.length; previous = index, index += 1) {
        const cross = outer[previous][0] * outer[index][1] - outer[index][0] * outer[previous][1]
        area += cross
        cx += (outer[previous][0] + outer[index][0]) * cross
        cy += (outer[previous][1] + outer[index][1]) * cross
    }
    const centroid: LngLat = area === 0 ? [outer[0][0], outer[0][1]] : [cx / (3 * area), cy / (3 * area)]
    if (inside(centroid, polygon)) return centroid
    return widestAcross(polygon, centroid[1]) ?? centroid
}

/** How long a line is, in degrees. */
function lineLength(line: Position[]): number {
    let length = 0
    for (let index = 1; index < line.length; index += 1) {
        length += Math.hypot(line[index][0] - line[index - 1][0], line[index][1] - line[index - 1][1])
    }
    return length
}

/** The spot halfway along a line. */
function lineMiddle(line: Position[]): LngLat {
    let left = lineLength(line) / 2
    for (let index = 1; index < line.length; index += 1) {
        const [ax, ay] = line[index - 1]
        const [bx, by] = line[index]
        const step = Math.hypot(bx - ax, by - ay)
        if (step >= left && step > 0) return [ax + ((bx - ax) * left) / step, ay + ((by - ay) * left) / step]
        left -= step
    }
    return [line[0][0], line[0][1]]
}

/**
 * The position that a popup about a feature points at. It is null for a geometry without positions.
 *
 * - For a point, it is the position of the point.
 * - For a polygon, it is a place in its largest part, near the centroid.
 * - For a line, it is the middle of its longest part.
 */
export function anchorOf(feature: Feature): LngLat | null {
    const geometry = feature.geometry
    if (geometry === null) return null
    if (geometry.type === 'Point') return geometry.coordinates.length < 2 ? null : [geometry.coordinates[0], geometry.coordinates[1]]
    if (geometry.type === 'Polygon' || geometry.type === 'MultiPolygon') {
        const polygons = (geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates).filter(
            (polygon) => (polygon[0]?.length ?? 0) > 0,
        )
        if (polygons.length === 0) return null
        return polygonAnchor(polygons.reduce((best, polygon) => (ringArea(polygon[0]) > ringArea(best[0]) ? polygon : best)))
    }
    if (geometry.type === 'LineString' || geometry.type === 'MultiLineString') {
        const lines = (geometry.type === 'LineString' ? [geometry.coordinates] : geometry.coordinates).filter((line) => line.length > 0)
        if (lines.length === 0) return null
        return lineMiddle(lines.reduce((best, line) => (lineLength(line) > lineLength(best) ? line : best)))
    }
    const extent = boundsOf([{ type: 'FeatureCollection', features: [feature] }])
    return extent === null ? null : [(extent[0] + extent[2]) / 2, (extent[1] + extent[3]) / 2]
}

/** The way that the map draws a geometry: an area with a fill and an outline, a line, or a point. */
export type GeometryKind = 'area' | 'line' | 'point'

/** The order in which a map draws the kinds, from the bottom. Thus lines are above areas, and points are above both. */
export const GEOMETRY_KINDS: readonly GeometryKind[] = ['area', 'line', 'point']

/** The kind of a single geometry. It is null for no geometry and for a collection. */
export function kindOf(geometry: Geometry | null): GeometryKind | null {
    switch (geometry?.type) {
        case 'Polygon':
        case 'MultiPolygon':
            return 'area'
        case 'LineString':
        case 'MultiLineString':
            return 'line'
        case 'Point':
        case 'MultiPoint':
            return 'point'
        default:
            return null
    }
}

/** The part of a geometry with one kind, from `splitByKind`. */
export interface GeometryPart {
    kind: GeometryKind
    geometry: Geometry
}

/**
 * A geometry split by kind, with one part for each kind, in the order of drawing. A single geometry is one
 * part. No geometry, or an empty collection, gives no parts.
 *
 * The members of a collection, also those in nested collections, are grouped by kind. More than one member of
 * a kind become one multi geometry. Points become a MultiPoint, lines become a MultiLineString, and areas
 * become a MultiPolygon.
 */
export function splitByKind(geometry: Geometry | null): GeometryPart[] {
    if (geometry === null) return []
    const kind = kindOf(geometry)
    if (kind !== null) return [{ kind, geometry }]
    const members: Record<GeometryKind, Geometry[]> = { area: [], line: [], point: [] }
    const gather = (part: Geometry) => {
        if (part.type === 'GeometryCollection') part.geometries.forEach(gather)
        else {
            const each = kindOf(part)
            if (each !== null) members[each].push(part)
        }
    }
    gather(geometry)
    return GEOMETRY_KINDS.flatMap((each): GeometryPart[] => {
        const found = members[each]
        if (found.length === 0) return []
        if (found.length === 1) return [{ kind: each, geometry: found[0] }]
        return [{ kind: each, geometry: joined(each, found) }]
    })
}

/** Several geometries of one kind as one multi geometry. */
function joined(kind: GeometryKind, parts: Geometry[]): Geometry {
    if (kind === 'point') {
        return {
            type: 'MultiPoint',
            coordinates: parts.flatMap((part) =>
                part.type === 'Point' ? [part.coordinates] : part.type === 'MultiPoint' ? part.coordinates : [],
            ),
        }
    }
    if (kind === 'line') {
        return {
            type: 'MultiLineString',
            coordinates: parts.flatMap((part) =>
                part.type === 'LineString' ? [part.coordinates] : part.type === 'MultiLineString' ? part.coordinates : [],
            ),
        }
    }
    return {
        type: 'MultiPolygon',
        coordinates: parts.flatMap((part) =>
            part.type === 'Polygon' ? [part.coordinates] : part.type === 'MultiPolygon' ? part.coordinates : [],
        ),
    }
}

/** The area of the outer rings of a polygon or multipolygon, in square degrees. It is zero for all other geometries. */
export function areaOf(feature: Feature): number {
    const geometry = feature.geometry
    if (geometry === null) return 0
    if (geometry.type === 'Polygon') return ringArea(geometry.coordinates[0])
    if (geometry.type === 'MultiPolygon') return geometry.coordinates.reduce((sum, polygon) => sum + ringArea(polygon[0]), 0)
    return 0
}

/** How far a point lies from the segment between two others, squared. */
function segmentDistance([x, y]: Position, [ax, ay]: Position, [bx, by]: Position): number {
    const dx = bx - ax
    const dy = by - ay
    const length = dx * dx + dy * dy
    const t = length === 0 ? 0 : Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / length))
    const px = ax + t * dx - x
    const py = ay + t * dy - y
    return px * px + py * py
}

/** A line without the points that are nearer than `tolerance` to the line through their neighbors (Douglas-Peucker). */
export function simplifyLine(line: Position[], tolerance: number): Position[] {
    if (line.length <= 2 || tolerance <= 0) return line
    const keep = new Uint8Array(line.length)
    keep[0] = 1
    keep[line.length - 1] = 1
    const squared = tolerance * tolerance
    const stack: [number, number][] = [[0, line.length - 1]]
    while (stack.length > 0) {
        const [first, last] = stack.pop() as [number, number]
        let farthest = -1
        let distance = squared
        for (let index = first + 1; index < last; index += 1) {
            const away = segmentDistance(line[index], line[first], line[last])
            if (away > distance) {
                farthest = index
                distance = away
            }
        }
        if (farthest === -1) continue
        keep[farthest] = 1
        stack.push([first, farthest], [farthest, last])
    }
    return line.filter((_, index) => keep[index] === 1)
}

/** A ring simplified, or as it was when simplifying would leave it no area. */
function simplifyRing(ring: Position[], tolerance: number): Position[] {
    const simpler = simplifyLine(ring, tolerance)
    return simpler.length < 4 ? ring : simpler
}

/** A geometry with its lines and rings simplified to `tolerance` degrees. Points do not change. */
export function simplifyGeometry(geometry: Geometry | null, tolerance: number): Geometry | null {
    if (geometry === null || tolerance <= 0) return geometry
    switch (geometry.type) {
        case 'LineString':
            return { ...geometry, coordinates: simplifyLine(geometry.coordinates, tolerance) }
        case 'MultiLineString':
            return { ...geometry, coordinates: geometry.coordinates.map((line) => simplifyLine(line, tolerance)) }
        case 'Polygon':
            return { ...geometry, coordinates: geometry.coordinates.map((ring) => simplifyRing(ring, tolerance)) }
        case 'MultiPolygon':
            return {
                ...geometry,
                coordinates: geometry.coordinates.map((polygon) => polygon.map((ring) => simplifyRing(ring, tolerance))),
            }
        case 'GeometryCollection':
            return { ...geometry, geometries: geometry.geometries.map((part) => simplifyGeometry(part, tolerance) ?? part) }
        default:
            return geometry
    }
}

/**
 * The tolerance for a collection with `simplify: true`. It is zero while the collection has no more positions
 * than `budget`. With more positions, it is 1/5000 of the larger side of the extent.
 */
export function autoTolerance(collection: FeatureCollection, budget = 200_000): number {
    let count = 0
    for (const feature of collection.features) visit(feature.geometry, () => (count += 1))
    if (count <= budget) return 0
    const extent = boundsOf([collection])
    return extent === null ? 0 : Math.max(extent[2] - extent[0], extent[3] - extent[1]) / 5000
}

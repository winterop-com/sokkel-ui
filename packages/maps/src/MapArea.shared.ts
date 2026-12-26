import type { WordsPart } from '@winterop-com/sokkel-ui/lib/words'
import { arc, destination, distance } from './geodesy'
import type { Bounds, LngLat } from './geometry'
import type { DrawnArea, MapAreaShape, MapAreaWords } from './MapArea'

export const MAP_AREA_WORDS: MapAreaWords = {
    draw: 'Draw an area',
    northwest: 'Northwest corner',
    northeast: 'Northeast corner',
    southeast: 'Southeast corner',
    southwest: 'Southwest corner',
    move: 'Move the area',
    radius: 'Radius',
}

/** Where a catalog holds an area tool's words. */
export const MAP_AREA_PART: WordsPart<MapAreaWords> = { id: 'mapArea', words: MAP_AREA_WORDS }

/** A handle on a drawn area: the corners and the middle of a box, or the center and the edge of a circle. */
export type AreaHandle = 'northwest' | 'northeast' | 'southeast' | 'southwest' | 'move' | 'radius'

/** How many steps a circle's outline takes. */
const CIRCLE_STEPS = 64

const boundsOf = (positions: readonly LngLat[]): Bounds => [
    Math.min(...positions.map((at) => at[0])),
    Math.min(...positions.map((at) => at[1])),
    Math.max(...positions.map((at) => at[0])),
    Math.max(...positions.map((at) => at[1])),
]

/** The box with two opposite corners, in any order. */
export function boxArea(one: LngLat, other: LngLat): DrawnArea {
    const [west, east] = [Math.min(one[0], other[0]), Math.max(one[0], other[0])]
    const [south, north] = [Math.min(one[1], other[1]), Math.max(one[1], other[1])]
    return {
        shape: 'box',
        bounds: [west, south, east, north],
        positions: [
            [west, south],
            [east, south],
            [east, north],
            [west, north],
            [west, south],
        ],
        center: [(west + east) / 2, (south + north) / 2],
    }
}

/** The circle around a center, with a closed outline. `radius` is in meters on the ground, from the center to the edge. */
export function circleArea(center: LngLat, radius: number): DrawnArea {
    const positions = arc(center, radius, 0, 360, CIRCLE_STEPS)
    return { shape: 'circle', bounds: boundsOf(positions), positions, center, radius }
}

/**
 * An area of a shape, from the start of a drag to its position now. A box goes from corner to corner, and a
 * circle goes out from its center.
 */
export function drawnArea(shape: MapAreaShape, from: LngLat, to: LngLat): DrawnArea {
    return shape === 'box' ? boxArea(from, to) : circleArea(from, distance(from, to))
}

/** The handles with which the user adjusts an area, and their positions. */
export function areaHandles(area: DrawnArea): { key: AreaHandle; at: LngLat }[] {
    if (area.shape === 'circle') {
        return [
            { key: 'move', at: area.center },
            { key: 'radius', at: destination(area.center, 90, area.radius ?? 0) },
        ]
    }
    const [west, south, east, north] = area.bounds
    return [
        { key: 'northwest', at: [west, north] },
        { key: 'northeast', at: [east, north] },
        { key: 'southeast', at: [east, south] },
        { key: 'southwest', at: [west, south] },
        { key: 'move', at: area.center },
    ]
}

/**
 * The area after a handle moves to a position. A corner moves its two edges, and when it goes past the
 * opposite corner, the box turns over. The middle moves the full area, and the edge of a circle sets its
 * radius.
 */
export function moveHandle(area: DrawnArea, handle: AreaHandle, to: LngLat): DrawnArea {
    if (handle === 'move') {
        const [dx, dy] = [to[0] - area.center[0], to[1] - area.center[1]]
        if (area.shape === 'circle') return circleArea(to, area.radius ?? 0)
        const [west, south, east, north] = area.bounds
        return boxArea([west + dx, south + dy], [east + dx, north + dy])
    }
    if (area.shape === 'circle') return circleArea(area.center, distance(area.center, to))
    const [west, south, east, north] = area.bounds
    const opposite: Record<Exclude<AreaHandle, 'move' | 'radius'>, LngLat> = {
        northwest: [east, south],
        northeast: [west, south],
        southeast: [west, north],
        southwest: [east, north],
    }
    return boxArea(opposite[handle as keyof typeof opposite], to)
}

import type { Feature, FeatureCollection } from 'geojson'
import { isReadable, boundsOf } from './geometry'
import { ID_PROPERTY } from './context.shared'
import type { ExpressionSpecification, Map as MapLibreMap } from 'maplibre-gl'
import type { FeatureAccessor, PreparedData, PixelBox, RenderedPoint, LabelRegistry } from './layer'

/** The feature property a layer stores each feature's class under; -1 is no data. */
export const CLASS_PROPERTY = '__class'

export function readValue(feature: Feature, accessor: FeatureAccessor): unknown {
    return typeof accessor === 'function' ? accessor(feature) : feature.properties?.[accessor]
}

/** A feature's id: its own `id`, else the named property. */
function featureId(feature: Feature, idProperty: string | undefined): string | null {
    const id = feature.id ?? (idProperty === undefined ? undefined : feature.properties?.[idProperty])
    return id === undefined || id === null ? null : String(id)
}

/**
 * A layer's data made ready to draw: each readable feature carries its id and what `derive` gives
 * it, and `parts`, when given, draws a feature as several, such as one per kind of geometry, each
 * keeping the feature's id so hover and selection reach them all.
 */
export function prepareData(
    data: FeatureCollection,
    idProperty: string | undefined,
    derive: (feature: Feature) => Record<string, unknown>,
    parts?: (feature: Feature) => Feature[],
    group?: FeatureAccessor,
): PreparedData {
    const byId = new Map<string, Feature>()
    const groups = new Map<string, string>()
    const readable = data.features.filter((feature) => isReadable(feature.geometry))
    const features = readable.flatMap((feature, index) => {
        const id = featureId(feature, idProperty) ?? `#${index}`
        byId.set(id, feature)
        const thing = group === undefined ? undefined : readValue(feature, group)
        if (typeof thing === 'string' || typeof thing === 'number') groups.set(id, String(thing))
        const drawn: Feature = {
            ...feature,
            id: undefined,
            properties: {
                ...feature.properties,
                ...derive(feature),
                [ID_PROPERTY]: id,
            },
        }
        return parts === undefined ? [drawn] : parts(drawn)
    })
    return {
        collection: { type: 'FeatureCollection', features },
        byId,
        bounds: boundsOf([{ type: 'FeatureCollection', features: readable }]),
        unreadable: data.features.length - readable.length,
        groups: groups.size === 0 ? undefined : groups,
    }
}

/**
 * The ids of a layer's features drawn selected: the one the selection names, and every feature that
 * is a part of the thing it names, in the layer's order.
 */
export function chosenIds(selected: string | null, byId: ReadonlyMap<string, Feature>, groups?: ReadonlyMap<string, string>): string[] {
    if (selected === null) return []
    const ids = byId.has(selected) ? [selected] : []
    if (groups !== undefined) for (const [id, group] of groups) if (group === selected && id !== selected) ids.push(id)
    return ids
}

/** A `match` on the class property: each class's color, and `fallback` for no data. */
export function classColor(colors: string[], fallback: string): ExpressionSpecification | string {
    if (colors.length === 0) return fallback
    return [
        'match',
        ['get', CLASS_PROPERTY],
        ...colors.flatMap((color, index) => [index, color]),
        fallback,
    ] as unknown as ExpressionSpecification
}

/** Set every paint property of a style layer. */
export function setPaint(map: MapLibreMap, layer: string, paint: object): void {
    for (const [property, value] of Object.entries(paint)) {
        map.setPaintProperty(layer, property as Parameters<MapLibreMap['setPaintProperty']>[1], value)
    }
}

/** True while a feature has the named feature state. */
export function state(name: 'hover' | 'selected' | 'highlighted'): ExpressionSpecification {
    return ['boolean', ['feature-state', name], false]
}

/** A diagonal hatch tile, drawn at twice the CSS pixel size, over a ground color. */
export function hatchImage(ground: string, line: string): ImageData {
    const size = 12
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const context = canvas.getContext('2d')
    if (context === null) return new ImageData(size, size)
    context.fillStyle = ground
    context.fillRect(0, 0, size, size)
    context.strokeStyle = line
    context.lineWidth = 2
    context.beginPath()
    for (const offset of [-size, 0, size]) {
        context.moveTo(offset, size)
        context.lineTo(offset + size, 0)
    }
    context.stroke()
    return context.getImageData(0, 0, size, size)
}

/**
 * Whether a place on the canvas lies over the ground: the position read there is drawn back at it.
 * Past the rim of a globe it is not, so a name whose box ends there would hang over space.
 */
export const groundAt =
    (map: MapLibreMap) =>
    (x: number, y: number): boolean => {
        const there = map.unproject([x, y])
        const back = map.project([there.lng, there.lat])
        return Math.abs(back.x - x) < 2 && Math.abs(back.y - y) < 2
    }

/** Whether two boxes on the canvas cover one another. */
export const overlaps = (a: PixelBox, b: PixelBox): boolean => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]

/**
 * The points whose boxes cover none placed before them, nor any box already `taken`, the `first`
 * key's placed first and always, then in the order given, so labels written in an overlay never
 * sit on one another, or on what another layer wrote first.
 */
export function placeClear(
    points: readonly RenderedPoint[],
    box: (point: RenderedPoint) => PixelBox,
    first: string | null = null,
    taken: readonly PixelBox[] = [],
): RenderedPoint[] {
    const ordered = [...points].sort((a, b) => Number(b.key === first) - Number(a.key === first))
    const held: PixelBox[] = [...taken]
    const placed: RenderedPoint[] = []
    for (const point of ordered) {
        const own = box(point)
        if (point.key !== first && held.some((other) => overlaps(own, other))) continue
        held.push(own)
        placed.push(point)
    }
    return placed
}

/**
 * Which overlay labels yield to which: a layer's labels keep clear of those of every layer of a lower
 * rank, so a zone's name gives way to a track's, a link's measure to both and a point's name to all three.
 */
export const LABEL_RANK = { track: 0, zone: 1, link: 2, point: 3 } as const

const NO_BOXES: readonly PixelBox[] = []

export function labelRegistry(): LabelRegistry {
    const entries = new Map<string, { rank: number; boxes: readonly PixelBox[]; text: string }>()
    const listeners = new Set<() => void>()
    const cache = new Map<number, readonly PixelBox[]>()
    return {
        set: (key, rank, boxes) => {
            const held = entries.get(key)
            const text = JSON.stringify(boxes)
            if (boxes.length === 0 ? held === undefined : held?.rank === rank && held.text === text) return
            if (boxes.length === 0) entries.delete(key)
            else entries.set(key, { rank, boxes, text })
            cache.clear()
            for (const listener of listeners) listener()
        },
        before: (rank) => {
            let found = cache.get(rank)
            if (found === undefined) {
                const boxes = [...entries.values()].filter((entry) => entry.rank < rank).flatMap((entry) => entry.boxes)
                found = boxes.length === 0 ? NO_BOXES : boxes
                cache.set(rank, found)
            }
            return found
        },
        subscribe: (listener) => {
            listeners.add(listener)
            return () => {
                listeners.delete(listener)
            }
        },
    }
}

/**
 * A longitude as the copy of it nearest another, which may lie past 180: what keeps a line whole
 * across the antimeridian, and a place in the copy of the world a camera looks at.
 */
export function nearLongitude(lng: number, to: number): number {
    const apart = lng - to
    return apart >= -180 && apart <= 180 ? lng : to + ((((apart + 180) % 360) + 360) % 360) - 180
}

/**
 * A shape as a signed distance field, which maplibre colors with `icon-color` and rings with
 * `icon-halo-color`: `draw` paints the shape on a square canvas `size` device pixels a side, then
 * each pixel takes its distance to the shape's edge, 0.75 of full at the edge as maplibre reads it,
 * rising inside and falling to nothing `buffer` device pixels outside.
 */
export function distanceField(size: number, buffer: number, draw: (context: CanvasRenderingContext2D) => void): ImageData {
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const context = canvas.getContext('2d', { willReadFrequently: true })
    if (context === null) return new ImageData(size, size)
    draw(context)
    const alpha = context.getImageData(0, 0, size, size).data
    const inside = new Uint8Array(size * size)
    for (let index = 0; index < inside.length; index += 1) inside[index] = alpha[index * 4 + 3] > 127 ? 1 : 0
    const edges: [number, number][] = []
    for (let y = 0; y < size; y += 1) {
        for (let x = 0; x < size; x += 1) {
            const here = inside[y * size + x]
            const differs =
                (x > 0 && inside[y * size + x - 1] !== here) ||
                (x < size - 1 && inside[y * size + x + 1] !== here) ||
                (y > 0 && inside[(y - 1) * size + x] !== here) ||
                (y < size - 1 && inside[(y + 1) * size + x] !== here)
            if (differs) edges.push([x, y])
        }
    }
    const image = new ImageData(size, size)
    for (let y = 0; y < size; y += 1) {
        for (let x = 0; x < size; x += 1) {
            let nearest = Infinity
            for (const [ex, ey] of edges) nearest = Math.min(nearest, (ex - x) ** 2 + (ey - y) ** 2)
            const reach = Math.max(0, Math.sqrt(nearest) - 0.5)
            const signed = inside[y * size + x] === 1 ? -reach : reach
            const value = 1 - (signed / buffer + 0.25)
            image.data[(y * size + x) * 4 + 3] = Math.round(255 * Math.min(1, Math.max(0, value)))
        }
    }
    return image
}

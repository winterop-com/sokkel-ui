import type { ExpressionSpecification } from 'maplibre-gl'
import { ID_PROPERTY } from './context.shared'
import type { LngLat } from './geometry'
import { type RenderedPoint, type PixelBox, type PreparedData } from './layer'
import { distanceField, state, overlaps } from './layer.shared'
import type { PointShape, PointSize } from './PointLayer'

/** The feature property that contains the size value of each point. */
export const SIZE_PROPERTY = '__size'

/** The feature property that marks the point that the user drags. */
export const LIFTED_PROPERTY = '__lifted'

/**
 * The points of a layer at the positions to which the user moved them, with a mark on the `lifted` one. When
 * no point moved and none is lifted, the result is the same data. The data of the points does not change, and
 * the bounds for the map's fit also stay the same.
 */
export function withPositions(data: PreparedData, positions: ReadonlyMap<string, LngLat>, lifted: string | null): PreparedData {
    if (positions.size === 0 && lifted === null) return data
    const features = data.collection.features.map((feature) => {
        const id = feature.properties?.[ID_PROPERTY] as string
        const at = positions.get(id)
        if (at === undefined && id !== lifted) return feature
        return {
            ...feature,
            geometry: at === undefined ? feature.geometry : { type: 'Point' as const, coordinates: at },
            properties: { ...feature.properties, [LIFTED_PROPERTY]: id === lifted },
        }
    })
    return { ...data, collection: { ...data.collection, features } }
}

/** The feature property that contains the shape of each point. */
export const SHAPE_PROPERTY = '__shape'

/** All shapes of a point, in the order of a legend. */
export const POINT_SHAPES: readonly PointShape[] = ['circle', 'square', 'diamond']

/** The given shape, or a circle for an unknown shape. */
export function shapeOf(shape: unknown): PointShape {
    return (POINT_SHAPES as readonly unknown[]).includes(shape) ? (shape as PointShape) : 'circle'
}

/** The size of a shape's image on a side, in device pixels at twice the CSS pixel. */
const SHAPE_ICON = 56

/** The distance from the center of a shape's image to the radius of its circle, in CSS pixels at an `icon-size` of 1. */
export const SHAPE_RADIUS = 7

/** The name of a shape's image on the map. */
export const shapeImage = (shape: PointShape) => `wui-point-${shape}`

const SHAPES = new Map<PointShape, ImageData>()

/**
 * Each shape as a distance field, drawn one time for all maps. The circle has a radius of `SHAPE_RADIUS`, and
 * the square and the diamond have the same area. Thus no shape looks larger than another.
 */
export function shapeImages(): Record<string, ImageData> {
    const middle = SHAPE_ICON / 2
    const radius = SHAPE_RADIUS * 2
    return Object.fromEntries(
        POINT_SHAPES.map((shape) => {
            let image = SHAPES.get(shape)
            if (image === undefined) {
                image = distanceField(SHAPE_ICON, 10, (context) => {
                    context.beginPath()
                    if (shape === 'circle') context.arc(middle, middle, radius, 0, Math.PI * 2)
                    else if (shape === 'square') {
                        const half = (radius * Math.sqrt(Math.PI)) / 2
                        context.rect(middle - half, middle - half, half * 2, half * 2)
                    } else {
                        const reach = radius * Math.sqrt(Math.PI / 2)
                        context.moveTo(middle, middle - reach)
                        context.lineTo(middle + reach, middle)
                        context.lineTo(middle, middle + reach)
                        context.lineTo(middle - reach, middle)
                        context.closePath()
                    }
                    context.fill()
                })
                SHAPES.set(shape, image)
            }
            return [shapeImage(shape), image]
        }),
    )
}

/**
 * The radius of a point. Without `size`, all points have one radius. With it, the radius goes from one end of
 * the range to the other, by the square root of the value in the domain. The ends of the domain that are
 * below zero count as zero.
 *
 * The two ends of the domain can be equal, for one point or the same value for all. Every point then has the
 * radius at the far end of the range. A reversed domain goes in the opposite direction. These cases are
 * necessary because maplibre refuses an interpolation whose stops do not increase, and then also the layer.
 */
export function pointRadius(size: PointSize | undefined, radius: number): ExpressionSpecification | number {
    if (size === undefined) return radius
    const [near, far] = [size.range?.[0] ?? 3, size.range?.[1] ?? 14]
    const [low, high] = size.domain.map((end) => Math.sqrt(Math.max(end, 0)))
    if (!(Number.isFinite(low) && Number.isFinite(high)) || low === high) return far
    const [from, to] =
        low < high
            ? [
                  [low, near],
                  [high, far],
              ]
            : [
                  [high, far],
                  [low, near],
              ]
    return ['interpolate', ['linear'], ['sqrt', ['max', ['to-number', ['get', SIZE_PROPERTY], 0], 0]], from[0], from[1], to[0], to[1]]
}

/**
 * The fill color of the points. It is the `own` color of a point. With `emphasis`, the selected point has the
 * selection color in its place, and the highlighted points have the highlight color.
 */
export function pointFill(
    own: ExpressionSpecification | string,
    selection: string,
    highlight: string,
    emphasis: boolean,
): ExpressionSpecification | string {
    return emphasis ? ['case', state('selected'), selection, state('highlighted'), highlight, own] : own
}

/** The radius of a point in pixels for its size value, the same as the map draws from `pointRadius`. */
export function radiusOf(size: PointSize | undefined, radius: number, value: unknown): number {
    if (size === undefined) return radius
    const [near, far] = [size.range?.[0] ?? 3, size.range?.[1] ?? 14]
    const [low, high] = size.domain.map((end) => Math.sqrt(Math.max(end, 0)))
    if (!(Number.isFinite(low) && Number.isFinite(high)) || low === high) return far
    const at = Math.sqrt(Math.max(typeof value === 'number' ? value : 0, 0))
    return near + (far - near) * Math.min(1, Math.max(0, (at - low) / (high - low)))
}

/**
 * The box of a point's name beside the point. The width is approximately six pixels for each letter of the
 * 2xs text, and the padding.
 */
export const pointLabelBox = (point: RenderedPoint, offset: number): PixelBox => {
    const left = point.x + offset
    return [left, point.y - 8, left + point.text.length * 6 + 8, point.y + 8]
}

/** The room a name keeps clear around its box, across and down in pixels, so the names on a crowded map stand apart. */
const ROOM: readonly [number, number] = [16, 5]

/**
 * The names that fit beside their points, in the given order. The name with the `first` key is always in the
 * result. For each other name, these conditions apply:
 *
 * - its box and the space around it cover no name before it, and no box in `taken`
 * - its far end and the place just before its point are `onGround`
 *
 * Thus no name goes past the edge of a globe, or names a point that turns out of view there.
 */
export function placeNames(
    points: readonly RenderedPoint[],
    box: (point: RenderedPoint) => PixelBox,
    first: string | null,
    taken: readonly PixelBox[],
    onGround: (x: number, y: number) => boolean,
): RenderedPoint[] {
    const ordered = [...points].sort((a, b) => Number(b.key === first) - Number(a.key === first))
    const held: PixelBox[] = [...taken]
    const placed: RenderedPoint[] = []
    for (const point of ordered) {
        const own = box(point)
        const roomy: PixelBox = [own[0] - ROOM[0], own[1] - ROOM[1], own[2] + ROOM[0], own[3] + ROOM[1]]
        const fits =
            point.key === first ||
            (!held.some((other) => overlaps(roomy, other)) &&
                onGround(point.x - ROOM[0], point.y) &&
                onGround(own[2], own[1]) &&
                onGround(own[2], own[3]))
        if (!fits) continue
        held.push(own)
        placed.push(point)
    }
    return placed
}

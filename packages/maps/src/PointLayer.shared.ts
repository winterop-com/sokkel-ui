import type { ExpressionSpecification } from 'maplibre-gl'
import { ID_PROPERTY } from './context.shared'
import type { LngLat } from './geometry'
import { type RenderedPoint, type PixelBox, type PreparedData } from './layer'
import { distanceField, state, overlaps } from './layer.shared'
import type { PointShape, PointSize } from './PointLayer'

/** The feature property a layer stores each point's size value under. */
export const SIZE_PROPERTY = '__size'

/** The feature property that marks the point held up while it is dragged. */
export const LIFTED_PROPERTY = '__lifted'

/**
 * A layer's points drawn where the reader moved them, the `lifted` one marked as held; the same
 * data when none moved and none is held. What the points are, and the bounds the map fits, stay.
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

/** The feature property a layer stores each point's shape under. */
export const SHAPE_PROPERTY = '__shape'

/** Every shape a point is drawn as, in the order a legend lists them. */
export const POINT_SHAPES: readonly PointShape[] = ['circle', 'square', 'diamond']

/** A shape as given, or a circle for one it does not know. */
export function shapeOf(shape: unknown): PointShape {
    return (POINT_SHAPES as readonly unknown[]).includes(shape) ? (shape as PointShape) : 'circle'
}

/** The size of a shape's image on a side, in device pixels at twice the CSS pixel. */
const SHAPE_ICON = 56

/** How far a shape's image reaches its circle's radius, in CSS pixels at an `icon-size` of 1. */
export const SHAPE_RADIUS = 7

/** The name of a shape's image on the map. */
export const shapeImage = (shape: PointShape) => `wui-point-${shape}`

const SHAPES = new Map<PointShape, ImageData>()

/**
 * Each shape as a distance field, drawn once for every map: a circle of `SHAPE_RADIUS`, and a
 * square and a diamond of the same area, so no shape weighs more than another.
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
 * A point's radius: one radius without `size`, or its value's square root drawn from one end of the
 * range to the other across the domain, ends below zero taken as zero. A domain whose ends are equal
 * (one point, or every value the same) draws every point at the range's far end, and a reversed one
 * runs the other way, as maplibre refuses an interpolation whose stops do not rise, and the layer with it.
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
 * The color points are filled in: a point's `own` color, and with `emphasis` the selection color
 * for the selected point and the highlight color for the highlighted ones in its place.
 */
export function pointFill(
    own: ExpressionSpecification | string,
    selection: string,
    highlight: string,
    emphasis: boolean,
): ExpressionSpecification | string {
    return emphasis ? ['case', state('selected'), selection, state('highlighted'), highlight, own] : own
}

/** A point's radius in pixels for its size value, as `pointRadius` has the map draw it. */
export function radiusOf(size: PointSize | undefined, radius: number, value: unknown): number {
    if (size === undefined) return radius
    const [near, far] = [size.range?.[0] ?? 3, size.range?.[1] ?? 14]
    const [low, high] = size.domain.map((end) => Math.sqrt(Math.max(end, 0)))
    if (!(Number.isFinite(low) && Number.isFinite(high)) || low === high) return far
    const at = Math.sqrt(Math.max(typeof value === 'number' ? value : 0, 0))
    return near + (far - near) * Math.min(1, Math.max(0, (at - low) / (high - low)))
}

/** A point name's box beside its point: about six pixels a letter of the 2xs text, and its padding. */
export const pointLabelBox = (point: RenderedPoint, offset: number): PixelBox => {
    const left = point.x + offset
    return [left, point.y - 8, left + point.text.length * 6 + 8, point.y + 8]
}

/** The room a name keeps clear around its box, across and down in pixels, so the names on a crowded map stand apart. */
const ROOM: readonly [number, number] = [16, 5]

/**
 * The names that fit beside their points: each taken in the order given, where its box and the
 * room around it cover no name taken before it nor a box already `taken`, and where its far end
 * and the ground just before its point are `onGround`, so no name hangs past the rim of a globe or
 * names a point that is turning out of sight there. The `first` key's name is always taken.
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

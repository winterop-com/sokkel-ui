import type { ExpressionSpecification } from 'maplibre-gl'
import { type RenderedPoint, type PixelBox } from './layer'
import { state, overlaps } from './layer.shared'
import type { PointSize } from './PointLayer'

/** The feature property a layer stores each point's size value under. */
export const SIZE_PROPERTY = '__size'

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

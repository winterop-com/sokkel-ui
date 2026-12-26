/** The place of a bar on top of a viewport: a corner, or the middle of an edge. */
export type ViewportPlacement = 'top-left' | 'top' | 'top-right' | 'right' | 'bottom-right' | 'bottom' | 'bottom-left' | 'left'

export const VIEWPORT_PLACEMENTS: readonly ViewportPlacement[] = [
    'top-left',
    'top',
    'top-right',
    'right',
    'bottom-right',
    'bottom',
    'bottom-left',
    'left',
]

/** The distance between a bar and the edges of the viewport: two steps of the spacing scale. */
export const OVERLAY_INSET = 'calc(var(--spacing) * 2)'

/** The position and the layout of a bar, as the styles of its box. */
export interface OverlayPlace {
    top?: string
    right?: string
    bottom?: string
    left?: string
    /** The shift that centers a bar along an edge. */
    translate?: string
    /** The maximum width of the bar, so that it never goes past the edges of the viewport. */
    maxWidth: string
    maxHeight: string
    /** The direction of the items: down at a corner or a side edge, and across at the top or bottom edge. */
    orientation: 'horizontal' | 'vertical'
    /** The edge with which the items align, across their direction. */
    align: 'start' | 'center' | 'end'
    /** The side toward the inside of the viewport. A tooltip on the bar opens on this side. */
    inward: 'top' | 'right' | 'bottom' | 'left'
}

/**
 * The place of a bar at `placement` in its viewport. A bar in a corner is `OVERLAY_INSET` from both edges. A
 * bar at the middle of an edge is at this distance from the edge, and is centered along it. The maximum space
 * of a bar is the viewport without the inset on both sides. Thus a long bar wraps or scrolls, and does not go
 * past the viewport.
 *
 * The items go down in a corner and at a side edge, and across at the top and bottom edges.
 */
export function placeViewportOverlay(placement: ViewportPlacement): OverlayPlace {
    const [first, second] = placement.split('-') as [string, string | undefined]
    const vertical = first === 'top' || first === 'bottom' ? first : undefined
    const horizontal = second ?? (first === 'left' || first === 'right' ? first : undefined)
    const place: OverlayPlace = {
        maxWidth: `calc(100% - ${OVERLAY_INSET} * 2)`,
        maxHeight: `calc(100% - ${OVERLAY_INSET} * 2)`,
        orientation: vertical !== undefined && horizontal === undefined ? 'horizontal' : 'vertical',
        align: horizontal === 'right' ? 'end' : horizontal === 'left' ? 'start' : 'center',
        inward: 'bottom',
    }
    if (vertical === 'top') place.top = OVERLAY_INSET
    if (vertical === 'bottom') place.bottom = OVERLAY_INSET
    if (horizontal === 'left') place.left = OVERLAY_INSET
    if (horizontal === 'right') place.right = OVERLAY_INSET
    if (vertical === undefined) {
        place.top = '50%'
        place.translate = '0 -50%'
    }
    if (horizontal === undefined) {
        place.left = '50%'
        place.translate = '-50% 0'
    }
    // A corner's and a side's bar runs down, so its tooltips open across; an edge's bar opens away from its edge.
    if (horizontal !== undefined) place.inward = horizontal === 'left' ? 'right' : 'left'
    else place.inward = vertical === 'bottom' ? 'top' : 'bottom'
    return place
}

/** Where a bar stands over a viewport: a corner, or the middle of an edge. */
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

/** How far a bar keeps from the viewport's edges: two steps of the spacing scale. */
export const OVERLAY_INSET = 'calc(var(--spacing) * 2)'

/** Where a bar stands and how it is laid out, as the styles of its box. */
export interface OverlayPlace {
    top?: string
    right?: string
    bottom?: string
    left?: string
    /** The shift that centers a bar on an edge. */
    translate?: string
    /** The most room it takes, so it never runs past the viewport's edges. */
    maxWidth: string
    maxHeight: string
    /** The way its pieces run: down a corner or a side edge, across the top or bottom edge. */
    orientation: 'horizontal' | 'vertical'
    /** The edge its pieces line up on across the way they run. */
    align: 'start' | 'center' | 'end'
    /** The side facing into the viewport, which a tooltip on the bar opens toward. */
    inward: 'top' | 'right' | 'bottom' | 'left'
}

/**
 * Where a bar at `placement` stands in its viewport: a corner keeps `OVERLAY_INSET` from both its
 * edges, and the middle of an edge keeps it from that edge and is centered along it. A bar's room is
 * the viewport less the inset on both sides, so a long bar wraps or scrolls rather than leave the
 * viewport. A corner's and a side edge's pieces run down it, the top and bottom edges' across.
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

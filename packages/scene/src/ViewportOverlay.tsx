'use client'

import { createContext, useContext, type ReactNode } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'

import { placeViewportOverlay, type OverlayPlace, type ViewportPlacement } from './ViewportOverlay.shared'

export { OVERLAY_INSET, VIEWPORT_PLACEMENTS, placeViewportOverlay } from './ViewportOverlay.shared'
export type { OverlayPlace, ViewportPlacement } from './ViewportOverlay.shared'

/** The bar a piece stands in: the side its tooltips open toward and the way it runs. */
const ViewportOverlayContext = createContext<Pick<OverlayPlace, 'inward' | 'orientation'> | null>(null)

/** The bar a piece stands in, or null outside one. */
export function useViewportOverlay(): Pick<OverlayPlace, 'inward' | 'orientation'> | null {
    return useContext(ViewportOverlayContext)
}

export interface ViewportOverlayProps {
    /** The corner or edge it is pinned to; the top left by default. */
    placement?: ViewportPlacement
    /**
     * Draws a floating bar around its pieces, on the popover's ground with its edge and shadow, as a
     * tool bar is. Without it the pieces stand bare, as the axis gizmo does.
     */
    bar?: boolean
    /** The way its pieces run; down a corner or a side edge and across the top or bottom edge by default. */
    orientation?: 'horizontal' | 'vertical'
    /** What the bar is called, for a screen reader; a bar with a label is a toolbar. */
    label?: string
    className?: string
    children: ReactNode
}

/**
 * Floating pieces pinned to a corner or the middle of an edge of the box it stands in: a
 * `SceneCanvas`'s children, or any positioned box. `placement` picks where; the pieces keep two
 * spacing steps from the edges and never take more room than the box less that inset. With `bar` they
 * are drawn as one floating bar, a toolbar when it has a `label`. Pieces in it open their tooltips
 * into the viewport, away from the edge.
 */
export function ViewportOverlay({ placement = 'top-left', bar = false, orientation, label, className, children }: ViewportOverlayProps) {
    const place = placeViewportOverlay(placement)
    const runs = orientation ?? place.orientation
    return (
        <ViewportOverlayContext.Provider value={{ inward: place.inward, orientation: runs }}>
            <div
                role={label === undefined ? undefined : 'toolbar'}
                aria-label={label}
                aria-orientation={label === undefined ? undefined : runs}
                data-placement={placement}
                style={{
                    top: place.top,
                    right: place.right,
                    bottom: place.bottom,
                    left: place.left,
                    translate: place.translate,
                    maxWidth: place.maxWidth,
                    maxHeight: place.maxHeight,
                }}
                className={cn(
                    'pointer-events-auto absolute flex min-w-0',
                    runs === 'vertical' ? 'flex-col' : 'flex-row flex-wrap',
                    place.align === 'start' ? 'items-start' : place.align === 'end' ? 'items-end' : 'items-center',
                    bar
                        ? 'gap-0.5 rounded-control border border-border bg-popover/95 p-0.5 text-popover-foreground shadow-surface'
                        : 'gap-1.5',
                    className,
                )}
            >
                {children}
            </div>
        </ViewportOverlayContext.Provider>
    )
}

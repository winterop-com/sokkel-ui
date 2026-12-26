'use client'

import { createContext, useContext, type ReactNode } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'

import { placeViewportOverlay, type OverlayPlace, type ViewportPlacement } from './ViewportOverlay.shared'

export { OVERLAY_INSET, VIEWPORT_PLACEMENTS, placeViewportOverlay } from './ViewportOverlay.shared'
export type { OverlayPlace, ViewportPlacement } from './ViewportOverlay.shared'

/** The bar a piece stands in: the side its tooltips open toward and the way it runs. */
const ViewportOverlayContext = createContext<Pick<OverlayPlace, 'inward' | 'orientation'> | null>(null)

/** The bar that contains the component, or null outside a bar. */
export function useViewportOverlay(): Pick<OverlayPlace, 'inward' | 'orientation'> | null {
    return useContext(ViewportOverlayContext)
}

export interface ViewportOverlayProps {
    /** The corner or edge of the overlay. The default is the top left. */
    placement?: ViewportPlacement
    /**
     * Draws a floating bar around the items, with the background, edge and shadow of a popover, as for a tool
     * bar. Without it, the items have no bar, as for the axis gizmo.
     */
    bar?: boolean
    /** The direction of the items. The default is down at a corner or a side edge, and across at the top or bottom edge. */
    orientation?: 'horizontal' | 'vertical'
    /** The name of the bar, for a screen reader. A bar with a label is a toolbar. */
    label?: string
    className?: string
    children: ReactNode
}

/**
 * Floating items at a corner or the middle of an edge of a box, such as the children of a `SceneCanvas`. The
 * box can be any positioned box. `placement` sets the place. The items stay two spacing steps from the edges,
 * and never go past the box without that inset.
 *
 * With `bar`, the items are in one floating bar, which is a toolbar when it has a `label`. The tooltips of
 * the items open toward the inside of the viewport.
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

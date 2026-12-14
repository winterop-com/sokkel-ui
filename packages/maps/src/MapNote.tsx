'use client'

import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { useMapContext, type MapCorner } from './context'

export interface MapNoteProps {
    /** What the note says: a short instruction or state, such as "Press the map to set the start". */
    children: ReactNode
    /** A mark before the words, drawn in the muted ink. */
    icon?: ReactNode
    /** The corner it stands in; the top left by default. */
    corner?: MapCorner
    className?: string
}

/**
 * A short instruction or state over the map, in a corner: on the card's ground with the shadow the
 * map's own controls have, so it reads over any basemap, and announced as a status as it changes.
 * For a note under the map, out of the way, the `MapView`'s `notes` take it.
 */
export function MapNote({ children, icon, corner = 'top-left', className }: MapNoteProps) {
    const { corners } = useMapContext()
    return createPortal(
        <div
            role="status"
            className={cn(
                'flex max-w-full items-center gap-1.5 rounded-control bg-card px-2 py-1 text-xs text-card-foreground shadow-surface ring-1 ring-foreground/10',
                className,
            )}
        >
            {icon !== undefined && (
                <span aria-hidden className="flex size-3.5 shrink-0 text-muted-foreground [&_svg]:size-full">
                    {icon}
                </span>
            )}
            <span className="min-w-0">{children}</span>
        </div>,
        corners[corner],
    )
}

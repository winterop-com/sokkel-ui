'use client'

import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { useMapContext, type MapCorner } from './context'

export interface MapNoteProps {
    /** The text of the note: a short instruction or state, such as "Press the map to set the start". */
    children: ReactNode
    /** An icon before the words, in the muted ink. */
    icon?: ReactNode
    /** The corner of the map for the note. The default is the top left. */
    corner?: MapCorner
    className?: string
}

/**
 * A short instruction or state on top of the map, in a corner. It has the background of the card and the
 * shadow of the map's own controls, so it is legible on any basemap. A screen reader announces it as a status
 * when it changes. For a note below the map, use the `notes` of the `MapView`.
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

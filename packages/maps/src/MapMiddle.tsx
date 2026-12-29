'use client'

import { Crosshair } from 'lucide-react'
import { useState } from 'react'
import { createPortal } from 'react-dom'

import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { useMapContext, type MapCorner } from './context'
import { wrapLongitude, type LngLat } from './geometry'

export interface MapMiddleProps {
    /** The words on the button, which tell what it does with the place: "Moor here", "Start here". */
    label: string
    /**
     * Called with the position in the middle of the map on a press of the button. The longitude is from -180
     * to 180. The app keeps the position and draws its own point there.
     */
    onTake: (at: LngLat) => void
    /**
     * The words that a screen reader says after each press, such as "The mooring is set". A person who does
     * not see the new point needs them. Without them, the part says nothing.
     */
    takenMessage?: string
    /** The corner of the map for the button. The default is the top left. */
    corner?: MapCorner
}

/** The arms of the cross, from 4 to 14 pixels away from the middle, which stays open. */
const ARMS = 'M4 0H14M-4 0H-14M0 4V14M0 -4V-14'

/**
 * Sets a place on a map without a pointer. A cross is in the middle of the map, and the user moves the map
 * below it, with the arrow keys, a drag or a finger. A press of the button gives the app the position below
 * the cross.
 *
 * The part draws no mark at the place. The map does not fit its layers after a press, so it does not move
 * when the app draws its point.
 */
export function MapMiddle({ label, onTake, takenMessage, corner = 'top-left' }: MapMiddleProps) {
    const [taken, setTaken] = useState(0)
    const { map, overlay, corners, holdCamera } = useMapContext()
    const take = () => {
        const { clientWidth, clientHeight } = map.getContainer()
        // The middle of the view, and not the camera's center, which the padding of a fit moves.
        const at = map.unproject([clientWidth / 2, clientHeight / 2])
        holdCamera()
        onTake([wrapLongitude(at.lng), at.lat])
        setTaken((times) => times + 1)
    }
    return (
        <>
            {createPortal(
                <svg
                    aria-hidden
                    data-map-middle=""
                    viewBox="-14 -14 28 28"
                    className="absolute top-1/2 left-1/2 size-7 -translate-1/2 overflow-visible fill-none"
                    strokeLinecap="round"
                >
                    <path d={ARMS} strokeWidth={4} className="stroke-card/80" />
                    <path d={ARMS} strokeWidth={2} className="stroke-map-selection" />
                </svg>,
                overlay,
            )}
            {createPortal(
                <Button
                    variant="outline"
                    size="sm"
                    className="gap-1.5 bg-card text-foreground shadow-surface hover:bg-hover dark:bg-card"
                    onClick={take}
                >
                    <Crosshair aria-hidden className="size-4" />
                    {label}
                </Button>,
                corners[corner],
            )}
            {takenMessage !== undefined &&
                createPortal(
                    // A screen reader says the same words again only when the text changes, so every second one ends in a space.
                    <span role="status" className="sr-only">
                        {taken === 0 ? '' : taken % 2 === 1 ? takenMessage : `${takenMessage}\u00a0`}
                    </span>,
                    overlay,
                )}
        </>
    )
}

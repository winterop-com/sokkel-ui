'use client'

import { LocateFixed, X } from 'lucide-react'
import type { Map as MapLibreMap } from 'maplibre-gl'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import { IconButton } from '@winterop-com/sokkel-ui/IconButton'
import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { useWords } from '@winterop-com/sokkel-ui/lib/words'
import { useMapContext, type MapCorner } from './context'
import type { LngLat } from './geometry'
import { MAP_FOLLOW_PART } from './MapFollow.shared'

export { MAP_FOLLOW_MESSAGES, MAP_FOLLOW_PART, MAP_FOLLOW_WORDS } from './MapFollow.shared'

/** The words of the banner for a followed track. */
export interface MapFollowWords {
    /** The text of the banner while the map follows a thing, from the name of that thing. */
    following: (name: string) => string
    /** The name of the button that stops the follow. */
    release: string
}

export interface MapFollowProps {
    /** The position of the followed thing now. The map keeps it centered when it changes. */
    position: LngLat
    /** The name of the followed thing in the banner. */
    name: string
    /** Called when the user stops the follow, with the banner's button or with a drag of the map. */
    onRelease: () => void
    /** The zoom of the map when the follow starts, unless the map is already zoomed in more. */
    zoom?: number
    /**
     * The time of each step after the followed thing, in milliseconds. Give it the `transition` of the
     * `TrackLayer`, so that the two move as one.
     */
    duration?: number
    /** The corner of the map for the banner. The default is the top left. */
    corner?: MapCorner
    className?: string
    words?: Partial<MapFollowWords>
}

/**
 * Keeps the map centered on one thing that moves, such as the selected track, while this component is drawn.
 * The map eases to each new position, and does not fit its layers during this time.
 *
 * A banner in a corner names the followed thing, and has a button that stops the follow. A drag of the map
 * also stops it. A map that has no size yet zooms in when it gets one. When the follow ends, the map eases
 * back to its `bounds` or its layers, unless the user moved the map before that.
 */
export function MapFollow({ position, name, onRelease, zoom, duration = 600, corner = 'top-left', className, words }: MapFollowProps) {
    const { map, corners, holdCamera } = useMapContext()
    const said = useWords(MAP_FOLLOW_PART, words)
    const releaseNow = useRef(onRelease)
    useEffect(() => {
        releaseNow.current = onRelease
    })

    // A map drawn before it is given room (stacked under a split pane on a phone) cannot go in to a
    // place yet: the first move waits for its size.
    const [sized, setSized] = useState(() => hasSize(map))
    useEffect(() => {
        if (sized) return
        const measure = () => {
            if (hasSize(map)) setSized(true)
        }
        map.on('resize', measure)
        measure()
        return () => {
            map.off('resize', measure)
        }
    }, [map, sized])

    const started = useRef(false)
    const letGo = useRef<(() => void) | null>(null)
    const [lng, lat] = position
    useEffect(() => {
        letGo.current = holdCamera()
        if (!sized) return
        const first = !started.current
        started.current = true
        if (first) map.easeTo({ center: [lng, lat], zoom: Math.max(map.getZoom(), zoom ?? 0), duration: 500 })
        else map.easeTo({ center: [lng, lat], duration, easing: (t) => 1 - (1 - t) ** 2 })
    }, [map, sized, lng, lat, zoom, duration, holdCamera])
    // The map takes its camera back when the follow ends, unless something moved it since.
    useEffect(
        () => () => {
            letGo.current?.()
            letGo.current = null
        },
        [],
    )

    useEffect(() => {
        const release = () => releaseNow.current()
        map.on('dragstart', release)
        return () => {
            map.off('dragstart', release)
        }
    }, [map])

    return createPortal(
        <div
            role="status"
            className={cn(
                'flex max-w-full items-center gap-1.5 self-start rounded-control bg-card/95 py-0.5 ps-2 pe-0.5 text-xs text-card-foreground shadow-surface ring-1 ring-map-selection',
                className,
            )}
        >
            <LocateFixed aria-hidden className="size-3.5 shrink-0 text-map-selection" />
            <span className="min-w-0 truncate font-medium">{said.following(name)}</span>
            <IconButton
                label={said.release}
                size="xs"
                side={corner.endsWith('left') ? 'right' : 'left'}
                onClick={() => releaseNow.current()}
            >
                <X aria-hidden />
            </IconButton>
        </div>,
        corners[corner],
    )
}

/** Whether the map's container has room to draw in. */
function hasSize(map: MapLibreMap): boolean {
    const container = map.getContainer()
    return container.clientWidth > 0 && container.clientHeight > 0
}

'use client'

import { Navigation2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

import { useWords } from '@winterop-com/sokkel-ui/lib/words'
import { useMapContext, type MapCorner } from './context'
import { ControlButton } from './control'
import { formatBearing } from './geodesy'
import { MAP_COMPASS_PART } from './MapCompass.shared'

export { MAP_COMPASS_MESSAGES, MAP_COMPASS_PART, MAP_COMPASS_WORDS } from './MapCompass.shared'

/** The words of a compass. */
export interface MapCompassWords {
    /** The name of the button: the action of a press, and the bearing of the map. */
    resetNorth: (bearing: string) => string
}

export interface MapCompassProps {
    /** The corner of the map for the compass. The default is the top right, below the map's own controls. */
    corner?: MapCorner
    words?: Partial<MapCompassWords>
}

/**
 * A compass among the buttons of the map. Its needle points north when the map turns, and a press turns the
 * map back to north. A map turns only with `rotate` on its `MapView`. Without it, the needle always points
 * up.
 */
export function MapCompass({ corner = 'top-right', words }: MapCompassProps) {
    const { map, scope, corners } = useMapContext()
    const said = useWords(MAP_COMPASS_PART, words)
    const [bearing, setBearing] = useState(() => map.getBearing())
    useEffect(() => {
        const update = () => setBearing(map.getBearing())
        update()
        map.on('rotate', update)
        return () => {
            map.off('rotate', update)
        }
    }, [map])
    return createPortal(
        <ControlButton
            label={said.resetNorth(formatBearing(bearing))}
            container={scope}
            corner={corner}
            onClick={() => map.easeTo({ bearing: 0, pitch: 0, duration: 300 })}
        >
            <Navigation2 className="fill-critical stroke-critical" style={{ transform: `rotate(${String(-bearing)}deg)` }} />
        </ControlButton>,
        corners[corner],
    )
}

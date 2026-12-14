'use client'

import { useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

import { useMapContext, type MapCorner } from './context'
import { ControlButton } from './control'

export interface MapLayerToggleProps {
    /** What the layer is, as the button's name and its tooltip: "Zones", "Traffic". */
    label: string
    /** The layer's mark, drawn in the button. */
    icon: ReactNode
    /** Whether the layer is shown, when the app holds it: hand the same to the layer's `visible`. */
    visible?: boolean
    /** Whether the layer is shown at first, when the toggle holds it. */
    defaultVisible?: boolean
    /** Called with whether the layer is to be shown, at every press. */
    onVisibleChange?: (visible: boolean) => void
    /** The corner it stands in; the top right, under the map's own controls, by default. */
    corner?: MapCorner
}

/**
 * A button among the map's controls that shows or hides one layer: the layer's icon on the
 * controls' card ground and shadow, pressed while the layer is shown, so its state reads at a glance
 * over any basemap, with the layer's name as its tooltip. The app hands `visible` to the layer; for
 * many layers with their opacity, `MapLayerList` is the panel.
 */
export function MapLayerToggle({
    label,
    icon,
    visible,
    defaultVisible = true,
    onVisibleChange,
    corner = 'top-right',
}: MapLayerToggleProps) {
    const { scope, corners } = useMapContext()
    const [held, setHeld] = useState(defaultVisible)
    const shown = visible ?? held
    return createPortal(
        <ControlButton
            label={label}
            container={scope}
            corner={corner}
            pressed={shown}
            onClick={() => {
                if (visible === undefined) setHeld(!shown)
                onVisibleChange?.(!shown)
            }}
        >
            {icon}
        </ControlButton>,
        corners[corner],
    )
}

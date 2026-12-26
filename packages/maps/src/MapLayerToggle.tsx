'use client'

import { useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

import { useMapContext, type MapCorner } from './context'
import { ControlButton } from './control'

export interface MapLayerToggleProps {
    /** The name of the layer, for the name and the tooltip of the button: "Zones", "Traffic". */
    label: string
    /** The icon of the layer, in the button. */
    icon: ReactNode
    /** Whether the layer shows, when the app controls it. Give the same value to the `visible` of the layer. */
    visible?: boolean
    /** Whether the layer shows at the start, when the toggle controls it. */
    defaultVisible?: boolean
    /** Called on every press, with true when the layer must show. */
    onVisibleChange?: (visible: boolean) => void
    /** The corner of the map for the button. The default is the top right, below the map's own controls. */
    corner?: MapCorner
}

/**
 * A button among the controls of the map that shows or hides one layer. It has the icon of the layer on the
 * card background and shadow of the controls, and the name of the layer as its tooltip. It shows as pressed
 * while the layer shows, so its state is clear on any basemap. The app gives `visible` to the layer. For many
 * layers with their opacity, use the `MapLayerList` panel.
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

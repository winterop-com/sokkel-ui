'use client'

import type { Feature } from 'geojson'
import type { Map as MapLibreMap, MapGeoJSONFeature } from 'maplibre-gl'
import { createContext, useContext } from 'react'

import type { Bounds, LngLat } from './geometry'
import type { LabelRegistry } from './layer'

export { ID_PROPERTY } from './context.shared'

/** A corner of the map, for controls, legends and other overlays, one below the other. */
export type MapCorner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'

/** What a layer tells the map about itself: what to query for hits, and what it draws. */
export interface MapLayerEntry {
    /** The source the layer's features live in, which hover and selection state is set on. */
    source: string
    /** The style layers a click or a hover is tested against. */
    hitLayers: string[]
    /** How far around the cursor a feature still counts as hit, in pixels. */
    tolerance: number
    /** The layer's own features by id, which is what selection reports back. */
    features: ReadonlyMap<string, Feature>
    /** The thing each feature is a part of, by its id: a press on the feature selects the thing. */
    groups?: ReadonlyMap<string, string>
    /** The extent of what the layer draws, which the map fits to. */
    bounds: Bounds | null
    /** How many of the layer's features have a geometry it could not read, and so does not draw. */
    unreadable: number
    /** Takes a click on a feature the layer handles itself; true when it did. */
    click?: (feature: MapGeoJSONFeature) => boolean
}

export interface MapContextValue {
    map: MapLibreMap
    /** The element the map lives in: tokens are read in its scope, and overlays portal into it. */
    scope: HTMLElement
    /** The element popups and labels are positioned in, over the canvas. */
    overlay: HTMLElement
    corners: Record<MapCorner, HTMLElement>
    /** Whether the map wears the dark scheme: the page's, or its own over a dark basemap. */
    dark: boolean
    /** Advances whenever the theme changes, so a layer knows to resolve its colors again. */
    reading: number
    /** The id of the selected feature, or of the thing several features are parts of. */
    selected: string | null
    /** Selects a feature or a thing by its id, reporting `feature` as the one picked, or the first that id names. */
    select: (id: string | null, feature?: Feature) => void
    register: (key: string, entry: MapLayerEntry) => () => void
    /**
     * Marks the camera as held, as a move by the reader does, so the map no longer fits its layers on
     * its own. What it returns lets go: the map eases back to its bounds or its layers, unless the
     * reader or another part moved it since.
     */
    holdCamera: () => () => void
    /**
     * Hands every click on the map to a tool, such as a ruler, in place of selecting what lies under
     * it, until it is called with null; the cursor is a crosshair meanwhile.
     */
    takeClicks: (handler: ((at: LngLat) => void) | null) => void
    /** The boxes the layers' overlay labels take, so a layer's labels keep clear of those of the layers before it. */
    labels: LabelRegistry
}

export const MapContext = createContext<MapContextValue | null>(null)

/** The map a layer or overlay is inside; throws outside a `MapView`. */
export function useMapContext(): MapContextValue {
    const value = useContext(MapContext)
    if (value === null) throw new Error('A map layer or overlay must be rendered inside a MapView.')
    return value
}

/** The map an overlay is inside, or null outside a `MapView`. */
export function useOptionalMapContext(): MapContextValue | null {
    return useContext(MapContext)
}

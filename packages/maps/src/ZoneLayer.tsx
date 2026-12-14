'use client'

import type { MultiPolygon, Polygon } from 'geojson'
import type { ExpressionSpecification, LayerSpecification } from 'maplibre-gl'
import { useMemo } from 'react'
import { createPortal } from 'react-dom'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { useMapContext } from './context'
import type { LngLat } from './geometry'
import {
    useGeoJsonLayer,
    useLabelBoxes,
    useProjectedPoints,
    useTakenLabels,
    type PlacedText,
    type PreparedData,
    useSameContent,
} from './layer'
import { hatchImage, LABEL_RANK, placeClear, state } from './layer.shared'
import { SELECTION_COLOR } from './scale'
import { MAP_TONE_COLORS, MAP_TONES, TONE_PROPERTY, toneColor, type MapTone } from './tone'
import { ZONE_FILL, ZONE_GLOW, zoneData, zoneLabelBox } from './ZoneLayer.shared'

export { ZONE_FILL, ZONE_GLOW, zoneCenter, zoneData, zoneGeometry, zoneLabelBox, zoneLegendEntry, zoneOutward } from './ZoneLayer.shared'

/** How a zone's inside is drawn: a light wash of its tone, diagonal lines in it, or nothing. */
export type ZoneFill = 'solid' | 'hatched' | 'none'

/** How a zone's edge is drawn: a line, or a dashed line. */
export type ZoneEdge = 'solid' | 'dashed'

/** One area on the map: a restricted water, a patrol box, an exercise area. */
export interface Zone {
    /** Unique among the layer's zones; what the map's selection names. */
    id: string
    /** Its outline as positions (longitude, latitude), closed or not, or a GeoJSON polygon or multipolygon, holes included. */
    area: readonly LngLat[] | Polygon | MultiPolygon
    /** The color it is drawn in; plain unless given. */
    tone?: MapTone
    /** How its inside is drawn, in place of the layer's. */
    fill?: ZoneFill
    /** How its edge is drawn, in place of the layer's. */
    edge?: ZoneEdge
    /** Written at its middle. */
    label?: string
    /**
     * The id of the thing it is a part of: features of this and other layers that name the same thing
     * are selected as one, a press on any of them selecting the thing, and all take the selection's look.
     */
    group?: string
}

/** Zones as the map draws them: one feature each carrying its tone, fill and edge, and the labels at their middles. */
export interface ZoneData {
    zones: PreparedData
    labels: PlacedText[]
}

export interface ZoneLayerProps {
    /** Unique among the map's layers. */
    id: string
    zones: readonly Zone[]
    /** How each zone's inside is drawn unless the zone says. */
    fill?: ZoneFill
    /** How each zone's edge is drawn unless the zone says. */
    edge?: ZoneEdge
    /** Writes each zone's label at its middle. */
    labels?: boolean
    /** The colors of the tones, in place of their tokens. */
    colors?: Partial<Record<MapTone, string>>
    /** How opaque the whole layer is, from 0 to 1. */
    opacity?: number
    visible?: boolean
    /** Whether zones answer hover and clicks; a click selects one as the map's selection. */
    interactive?: boolean
    /** A soft glow in each zone's tone just outside its edge. */
    glow?: boolean
}

const FILLED: Record<ZoneFill, ExpressionSpecification> = {
    solid: ['==', ['get', 'fill'], 'solid'],
    hatched: ['==', ['get', 'fill'], 'hatched'],
    none: ['==', ['get', 'fill'], 'none'],
}

/**
 * Areas on the map, each in its tone (a track affiliation's color, primary for the app's own, or
 * plain): its inside a light wash of the tone, diagonal lines in it (a pattern made in code) or
 * nothing, inside a solid or a dashed edge, and its label written at its middle, unless it would
 * cover another zone's label or a track's label (the selected zone's is placed first, and always).
 * The zone under the pointer deepens; the selected one (the map's `selected`, picked by a click) is
 * edged in the selection color. With `glow`, a soft blurred line in the zone's tone stands just
 * outside its edge, one more line layer and no animation.
 */
export function ZoneLayer({
    id,
    zones: given,
    fill = 'solid',
    edge = 'solid',
    labels = true,
    colors,
    opacity = 1,
    visible = true,
    interactive = true,
    glow = false,
}: ZoneLayerProps) {
    const { map, overlay } = useMapContext()
    const zones = useSameContent(given)
    const data = useMemo(() => zoneData(zones, fill, edge), [zones, fill, edge])
    const palette = { ...MAP_TONE_COLORS, ...colors, card: 'var(--card)', selection: SELECTION_COLOR }
    const hatch = (tone: MapTone) => `wui-${id}-hatch-${tone}`

    const { chosen } = useGeoJsonLayer({
        id,
        data: data.zones,
        colors: palette,
        images: (resolved) => Object.fromEntries(MAP_TONES.map((tone) => [hatch(tone), hatchImage('transparent', resolved[tone])])),
        interactive,
        visible,
        tolerance: 2,
        hitLayers: (source) => [`${source}-fill`, `${source}-hatch`, `${source}-area`, `${source}-edge`, `${source}-dashed`],
        layers: (source, resolved): LayerSpecification[] => {
            const tone = toneColor(resolved)
            const line: ExpressionSpecification = ['case', state('selected'), resolved.selection, tone]
            const width: ExpressionSpecification = ['case', state('selected'), 2.5, state('hover'), 2, 1.5]
            return [
                {
                    id: `${source}-fill`,
                    type: 'fill',
                    source,
                    filter: FILLED.solid,
                    paint: {
                        'fill-color': tone,
                        'fill-opacity': [
                            '*',
                            ['case', state('selected'), ZONE_FILL.selected, state('hover'), ZONE_FILL.hover, ZONE_FILL.rest],
                            opacity,
                        ],
                    },
                },
                {
                    id: `${source}-hatch`,
                    type: 'fill',
                    source,
                    filter: FILLED.hatched,
                    paint: {
                        'fill-pattern': ['concat', `wui-${id}-hatch-`, ['get', TONE_PROPERTY]],
                        'fill-opacity': ['*', ['case', state('selected'), 1, state('hover'), 0.95, 0.7], opacity],
                    },
                },
                {
                    // A zone drawn with no inside still answers the pointer inside it.
                    id: `${source}-area`,
                    type: 'fill',
                    source,
                    filter: FILLED.none,
                    paint: { 'fill-color': tone, 'fill-opacity': 0 },
                },
                {
                    // A line at no opacity is not drawn at all, so a layer without the glow pays nothing for it.
                    id: `${source}-glow`,
                    type: 'line',
                    source,
                    layout: { 'line-join': 'round', 'line-cap': 'round' },
                    paint: {
                        'line-color': tone,
                        'line-width': ZONE_GLOW.width,
                        'line-blur': ZONE_GLOW.blur,
                        'line-offset': ['*', ['to-number', ['get', 'outward'], 1], ZONE_GLOW.width / 2],
                        'line-opacity': glow ? ZONE_GLOW.opacity * opacity : 0,
                    },
                },
                {
                    id: `${source}-halo`,
                    type: 'line',
                    source,
                    layout: { 'line-join': 'round' },
                    paint: { 'line-color': resolved.card, 'line-width': ['case', state('selected'), 5, 0], 'line-opacity': opacity },
                },
                {
                    id: `${source}-edge`,
                    type: 'line',
                    source,
                    filter: ['==', ['get', 'edge'], 'solid'],
                    layout: { 'line-join': 'round' },
                    paint: { 'line-color': line, 'line-width': width, 'line-opacity': opacity },
                },
                {
                    id: `${source}-dashed`,
                    type: 'line',
                    source,
                    filter: ['==', ['get', 'edge'], 'dashed'],
                    layout: { 'line-join': 'round' },
                    paint: { 'line-color': line, 'line-width': width, 'line-opacity': opacity, 'line-dasharray': [3, 2] },
                },
            ]
        },
    })

    const names = useProjectedPoints(map, data.labels, labels && visible)
    const placed = placeClear(names, zoneLabelBox, chosen[0] ?? null, useTakenLabels(LABEL_RANK.zone))
    useLabelBoxes(`wui-${id}`, LABEL_RANK.zone, visible ? placed.map(zoneLabelBox) : [])
    if (!visible || placed.length === 0) return null
    return createPortal(
        placed.map((name) => (
            <span
                key={`zone-${name.key}`}
                aria-hidden
                className={cn(
                    'absolute -translate-x-1/2 -translate-y-1/2 rounded-mini bg-card/80 px-1 text-2xs leading-tight font-medium whitespace-nowrap text-foreground',
                    chosen.includes(name.key) && 'bg-card ring-1 ring-map-selection',
                )}
                style={{ left: name.x, top: name.y }}
            >
                {name.text}
            </span>
        )),
        overlay,
    )
}

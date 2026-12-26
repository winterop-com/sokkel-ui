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

/** The fill of a zone: a light tint of its tone, diagonal lines in its tone, or nothing. */
export type ZoneFill = 'solid' | 'hatched' | 'none'

/** The edge of a zone: a solid line or a dashed line. */
export type ZoneEdge = 'solid' | 'dashed'

/** One area on the map, such as a restricted water, a patrol box or an exercise area. */
export interface Zone {
    /** The id of the zone. It is unique among the zones of the layer, and the selection of the map uses it. */
    id: string
    /**
     * The outline of the zone as positions (longitude, latitude), closed or not closed. It can also be a
     * GeoJSON polygon or multipolygon, with holes.
     */
    area: readonly LngLat[] | Polygon | MultiPolygon
    /** The color of the zone. The default is plain. */
    tone?: MapTone
    /** The fill of the zone, in place of the layer's fill. */
    fill?: ZoneFill
    /** The edge of the zone, in place of the layer's edge. */
    edge?: ZoneEdge
    /** The text at the middle of the zone. */
    label?: string
    /**
     * The id of the thing that the zone is a part of. Features of this layer and other layers with the same
     * id are selected as one. A press on one of them selects the thing, and all its features get the look of
     * the selection.
     */
    group?: string
}

/**
 * The zones, prepared for the map. Each zone is one feature with its tone, fill and edge. The labels are at
 * the middles of the zones.
 */
export interface ZoneData {
    zones: PreparedData
    labels: PlacedText[]
}

export interface ZoneLayerProps {
    /** The id of the layer. It is unique among the layers of the map. */
    id: string
    zones: readonly Zone[]
    /** The fill of every zone that does not have its own. */
    fill?: ZoneFill
    /** The edge of every zone that does not have its own. */
    edge?: ZoneEdge
    /** Shows the label of each zone at its middle. */
    labels?: boolean
    /** The colors of the tones, in place of their tokens. */
    colors?: Partial<Record<MapTone, string>>
    /** The opacity of the full layer, from 0 to 1. */
    opacity?: number
    visible?: boolean
    /** Whether the zones react to hover and clicks. A click makes a zone the selection of the map. */
    interactive?: boolean
    /** A soft glow in the tone of each zone, just outside its edge. */
    glow?: boolean
}

const FILLED: Record<ZoneFill, ExpressionSpecification> = {
    solid: ['==', ['get', 'fill'], 'solid'],
    hatched: ['==', ['get', 'fill'], 'hatched'],
    none: ['==', ['get', 'fill'], 'none'],
}

/**
 * Areas on the map, each in its tone: the color of a track affiliation, primary for the app's own areas, or
 * plain. The fill is a light tint of the tone, diagonal lines (a pattern made in code) or nothing. The edge
 * is solid or dashed.
 *
 * The label is at the middle of the zone. It does not show when it would cover the label of another zone or
 * of a track. The label of the selected zone is placed first, and always shows.
 *
 * The zone below the pointer has a stronger fill. The selected zone (the map's `selected`, or a click) has an
 * edge in the selection color. With `glow`, a soft blurred line in the tone of the zone is just outside its
 * edge. This is only one more line layer, without animation.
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

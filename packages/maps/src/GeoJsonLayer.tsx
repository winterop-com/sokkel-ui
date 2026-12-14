'use client'

import type { FeatureCollection } from 'geojson'
import type { ExpressionSpecification, FilterSpecification, LayerSpecification } from 'maplibre-gl'
import { useMemo } from 'react'

import { type GeometryKind } from './geometry'
import { useGeoJsonLayer, type FeatureAccessor } from './layer'
import { classColor, state } from './layer.shared'
import { HIGHLIGHT_COLOR, NO_DATA_POINT_COLOR, SELECTION_COLOR, scaleColors, type ColorScale } from './scale'
import { GEOJSON_FILL, KIND_PROPERTY, prepareGeoJson } from './GeoJsonLayer.shared'

export { GEOJSON_FILL, KIND_PROPERTY, geoJsonEntry, prepareGeoJson } from './GeoJsonLayer.shared'

export type { GeometryKind } from './geometry'
export type { FeatureAccessor, PreparedData } from './layer'

export interface GeoJsonLayerProps {
    /** Unique among the map's layers. */
    id: string
    /**
     * Any features: polygons, lines and points, alone or mixed in one collection, their multi forms
     * and geometry collections of them.
     */
    data: FeatureCollection
    /** Colors each feature by its value. */
    scale?: ColorScale
    /** Where each feature's value is read, for the scale: a property's name or a function of the feature. */
    value?: FeatureAccessor
    /** The color of every feature without a scale: any CSS color, a token included. */
    color?: string
    /** The property a feature's id is read from when it has no `id` of its own. */
    idProperty?: string
    /** How much of its color an area's fill carries, from 0 to 1; outlines, lines and points carry all of it. */
    fill?: number
    /** The width of a line, in pixels. */
    lineWidth?: number
    /** The radius of a point, in pixels. */
    radius?: number
    /** How opaque the whole layer is, from 0 to 1. */
    opacity?: number
    visible?: boolean
    /** Whether features answer hover and clicks. */
    interactive?: boolean
    /** The ids of features drawn at the middle emphasis, between the selected one and the rest. */
    highlighted?: readonly string[]
    /**
     * Where the thing each feature is a part of is read, as an id: features of this and other layers
     * that name the same thing are selected as one, a press on any of them selecting the thing (its
     * id becomes the map's `selected`), and all of them take the selection's look. A function is
     * read with the data.
     */
    group?: FeatureAccessor
}

const IS: Record<GeometryKind, FilterSpecification> = {
    area: ['==', ['get', KIND_PROPERTY], 'area'],
    line: ['==', ['get', KIND_PROPERTY], 'line'],
    point: ['==', ['get', KIND_PROPERTY], 'point'],
}

/**
 * Any GeoJSON on the map, drawn by its geometry in the theme's colors: polygons as a light fill inside
 * an outline, lines as lines over a casing in the card color, points as circles ringed in it. One
 * collection may mix them, and a geometry collection is drawn part by part as one feature. Every
 * feature takes `color` (the first chart color unless told), or its class color from `scale` by its
 * `value`, and one with no value under a scale is drawn gray.
 *
 * The feature under the cursor grows. The selected feature is drawn in the selection color and the
 * `highlighted` ones in the highlight color: as their own color when the layer has one, and as an
 * area's outline, a line's casing or a point's ring when a scale colors them. Selection, popups, the
 * layer list and the legend work as for the other layers: the map reports the feature chosen, a
 * `MapPopup` points at it (halfway along a line), `visible` and `opacity` follow a `MapLayerList`,
 * and `geoJsonEntry` keys the layer in a `MapLegend` as the map paints it.
 */
export function GeoJsonLayer({
    id,
    data,
    scale,
    value,
    color = 'var(--chart-1)',
    idProperty,
    fill = GEOJSON_FILL,
    lineWidth = 2,
    radius = 5,
    opacity = 1,
    visible = true,
    interactive = true,
    highlighted,
    group,
}: GeoJsonLayerProps) {
    // A function written inline is new each render: the features take their things again when the data changes.
    const groupKey = typeof group === 'function' ? 'by-feature' : group
    const prepared = useMemo(
        () => prepareGeoJson(data, { idProperty, scale, value, group }),
        // oxlint-disable-next-line react-hooks/exhaustive-deps -- a group function is read with the data
        [data, idProperty, scale, value, groupKey],
    )
    const plain = scale === undefined
    const classes = plain ? [color] : scaleColors(scale)
    const colors = {
        ...Object.fromEntries(classes.map((css, index) => [`class${index}`, css])),
        noData: NO_DATA_POINT_COLOR,
        card: 'var(--card)',
        selection: SELECTION_COLOR,
        highlight: HIGHLIGHT_COLOR,
    }

    useGeoJsonLayer({
        id,
        data: prepared,
        colors,
        interactive,
        visible,
        highlighted,
        tolerance: 3,
        hitLayers: (source) => [`${source}-circle`, `${source}-line`, `${source}-casing`, `${source}-fill`],
        layers: (source, resolved): LayerSpecification[] => {
            const fills = classes.map((_, index) => resolved[`class${index}` as keyof typeof resolved])
            const own: ExpressionSpecification | string = plain ? fills[0] : classColor(fills, resolved.noData)
            // With one color the emphasis is the feature's own color; under a scale it is the edge around it.
            const emphasized: ExpressionSpecification = [
                'case',
                state('selected'),
                resolved.selection,
                state('highlighted'),
                resolved.highlight,
                own,
            ]
            const edge: ExpressionSpecification | string = plain
                ? resolved.card
                : ['case', state('selected'), resolved.selection, state('highlighted'), resolved.highlight, resolved.card]
            return [
                {
                    id: `${source}-fill`,
                    type: 'fill',
                    source,
                    filter: IS.area,
                    paint: {
                        'fill-color': plain ? emphasized : own,
                        'fill-opacity': ['*', ['case', state('selected'), fill + 0.14, state('hover'), fill + 0.1, fill], opacity],
                    },
                },
                {
                    id: `${source}-halo`,
                    type: 'line',
                    source,
                    filter: IS.area,
                    layout: { 'line-join': 'round' },
                    paint: { 'line-color': resolved.card, 'line-width': ['case', state('selected'), 5, 0], 'line-opacity': opacity },
                },
                {
                    id: `${source}-outline`,
                    type: 'line',
                    source,
                    filter: IS.area,
                    layout: { 'line-join': 'round' },
                    paint: {
                        'line-color': emphasized,
                        'line-width': ['case', state('selected'), 2.5, state('hover'), 2, state('highlighted'), 2, 1.25],
                        'line-opacity': opacity,
                    },
                },
                {
                    id: `${source}-casing`,
                    type: 'line',
                    source,
                    filter: IS.line,
                    layout: { 'line-join': 'round', 'line-cap': 'round' },
                    paint: {
                        'line-color': edge,
                        'line-width': [
                            '+',
                            lineWidth,
                            ['case', state('selected'), 5, state('highlighted'), plain ? 2 : 4, state('hover'), 3, 2],
                        ],
                        'line-opacity': ['*', plain ? 0.85 : ['case', state('selected'), 1, state('highlighted'), 1, 0.85], opacity],
                    },
                },
                {
                    id: `${source}-line`,
                    type: 'line',
                    source,
                    filter: IS.line,
                    layout: { 'line-join': 'round', 'line-cap': 'round' },
                    paint: {
                        'line-color': plain ? emphasized : own,
                        'line-width': ['+', lineWidth, ['case', state('selected'), 1.5, state('hover'), 1, 0]],
                        'line-opacity': opacity,
                    },
                },
                {
                    id: `${source}-circle`,
                    type: 'circle',
                    source,
                    filter: IS.point,
                    paint: {
                        'circle-color': plain ? emphasized : own,
                        'circle-radius': ['+', radius, ['case', state('selected'), 2.5, state('hover'), 1.5, 0]],
                        'circle-opacity': 0.95 * opacity,
                        'circle-stroke-opacity': opacity,
                        'circle-stroke-color': edge,
                        'circle-stroke-width': plain
                            ? ['case', state('selected'), 2, 1.25]
                            : ['case', state('selected'), 2.5, state('highlighted'), 2, 1.25],
                    },
                },
            ]
        },
    })
    return null
}

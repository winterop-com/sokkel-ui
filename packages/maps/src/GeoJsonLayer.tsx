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
    /** The id of the layer. It is unique among the layers of the map. */
    id: string
    /**
     * Any features: polygons, lines and points, and their multi forms and geometry collections. One
     * collection can contain different kinds.
     */
    data: FeatureCollection
    /** The color scale for the value of each feature. */
    scale?: ColorScale
    /** The place of each feature's value, for the scale: the name of a property, or a function of the feature. */
    value?: FeatureAccessor
    /** The color of every feature without a scale. It is any CSS color, which can be a token. */
    color?: string
    /** The property that contains the id of a feature, when the feature has no `id` of its own. */
    idProperty?: string
    /** The opacity of an area's fill, from 0 to 1. Outlines, lines and points have the full color. */
    fill?: number
    /** The width of a line, in pixels. */
    lineWidth?: number
    /** The radius of a point, in pixels. */
    radius?: number
    /** The opacity of the full layer, from 0 to 1. */
    opacity?: number
    visible?: boolean
    /** Whether the features react to hover and clicks. */
    interactive?: boolean
    /** The ids of the features with the middle emphasis, between the selected feature and the others. */
    highlighted?: readonly string[]
    /**
     * The place of the id of the thing that each feature is a part of. Features of this layer and other
     * layers with the same id are selected as one. A press on one of them selects the thing, and its id
     * becomes the map's `selected`. All its features then get the look of the selection. The layer calls a
     * function when it reads the data.
     */
    group?: FeatureAccessor
}

const IS: Record<GeometryKind, FilterSpecification> = {
    area: ['==', ['get', KIND_PROPERTY], 'area'],
    line: ['==', ['get', KIND_PROPERTY], 'line'],
    point: ['==', ['get', KIND_PROPERTY], 'point'],
}

/**
 * Any GeoJSON on the map, with the theme's colors and a look for each kind of geometry. A polygon is a light
 * fill in an outline. A line has a casing in the card color, and a point is a circle with a ring in that
 * color. One collection can contain all kinds. The parts of a geometry collection are drawn separately, but
 * they are one feature.
 *
 * Every feature has `color` (the default is the first chart color), or the color of its class from `scale`
 * for its `value`. With a scale, a feature without a value is gray.
 *
 * The feature below the pointer grows. The selected feature has the selection color, and the `highlighted`
 * features have the highlight color. In a layer with one color, this replaces their color. With a scale, it
 * is the color of an area's outline, a line's casing or a point's ring.
 *
 * Selection, popups, the layer list and the legend work as for the other layers. The map reports the chosen
 * feature, and a `MapPopup` points at it (at the middle of a line). `visible` and `opacity` can come from a
 * `MapLayerList`. `geoJsonEntry` makes a key for the layer in a `MapLegend`, with the same look as on the
 * map.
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

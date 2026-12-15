import type { FeatureCollection, Feature } from 'geojson'
import { type ColorScale, classOf } from './scale'
import { type FeatureAccessor, type PreparedData } from './layer'
import { prepareData, CLASS_PROPERTY, readValue } from './layer.shared'
import { splitByKind, type GeometryKind } from './geometry'
import type { MapLegendEntry } from './MapLegend'

/** The feature property each drawn part stores what it is drawn as under: `area`, `line` or `point`. */
export const KIND_PROPERTY = '__kind'

/** How much of its color an area's fill carries unless told; its outline carries all of it. */
export const GEOJSON_FILL = 0.28

/**
 * A layer's features made ready to draw, each split into one part per kind of geometry it holds
 * (`splitByKind`), every part marked with its kind and its feature's id and class. A feature whose
 * geometry cannot be read is left out and counted.
 */
export function prepareGeoJson(
    data: FeatureCollection,
    { idProperty, scale, value, group }: { idProperty?: string; scale?: ColorScale; value?: FeatureAccessor; group?: FeatureAccessor } = {},
): PreparedData {
    return prepareData(
        data,
        idProperty,
        (feature) => ({
            [CLASS_PROPERTY]: scale === undefined ? 0 : (classOf(scale, value === undefined ? undefined : readValue(feature, value)) ?? -1),
        }),
        (feature) =>
            splitByKind(feature.geometry).map(({ kind, geometry }): Feature => ({
                ...feature,
                geometry,
                properties: { ...feature.properties, [KIND_PROPERTY]: kind },
            })),
        group,
    )
}

/**
 * A legend line keying what a GeoJSON layer draws in one color, as the map paints it: an area as its
 * light fill inside its outline, a line as a stroke, a point as a dot. Give `fill` and `opacity` when
 * the layer is given them, so the swatch is the wash the map shows.
 */
export function geoJsonEntry(label: string, color: string, kind: GeometryKind = 'area', fill = GEOJSON_FILL, opacity = 1): MapLegendEntry {
    const faded = (share: number) => (share >= 1 ? color : `color-mix(in oklab, ${color} ${Math.round(share * 100)}%, var(--card))`)
    if (kind !== 'area') return { label, color: faded(opacity), shape: kind }
    return { label, color: faded(fill * opacity), edge: faded(opacity), shape: 'area' }
}

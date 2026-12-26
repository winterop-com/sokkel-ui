import type { FeatureCollection, Feature } from 'geojson'
import { type ColorScale, classOf } from './scale'
import { type FeatureAccessor, type PreparedData } from './layer'
import { prepareData, CLASS_PROPERTY, readValue } from './layer.shared'
import { splitByKind, type GeometryKind } from './geometry'
import type { MapLegendEntry } from './MapLegend'

/** The feature property that contains the kind of each drawn part: `area`, `line` or `point`. */
export const KIND_PROPERTY = '__kind'

/** The default opacity of an area's fill. The outline has the full color. */
export const GEOJSON_FILL = 0.28

/**
 * Prepares the features of a layer for the map. Each feature is split into one part for each kind of geometry
 * in it (`splitByKind`). Every part contains its kind, and the id and class of its feature. The result does
 * not include a feature whose geometry is not readable, but counts it.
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
 * A legend line for the things that a GeoJSON layer draws in one color, with the same look as on the map. An
 * area is a light fill in an outline, a line is a stroke, and a point is a dot. If the layer has `fill` and
 * `opacity`, give the same values here, so that the swatch has the same tint as the map.
 */
export function geoJsonEntry(label: string, color: string, kind: GeometryKind = 'area', fill = GEOJSON_FILL, opacity = 1): MapLegendEntry {
    const faded = (share: number) => (share >= 1 ? color : `color-mix(in oklab, ${color} ${Math.round(share * 100)}%, var(--card))`)
    if (kind !== 'area') return { label, color: faded(opacity), shape: kind }
    return { label, color: faded(fill * opacity), edge: faded(opacity), shape: 'area' }
}

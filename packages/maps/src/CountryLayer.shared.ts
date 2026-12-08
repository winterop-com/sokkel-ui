import type { FeatureCollection } from 'geojson'

/** The property a country's value is kept under, for the scale. */
export const VALUE = '__value'

/** The countries the layer draws, each with its value: every country, or only those with one. */
export function countryFeatures(
    world: FeatureCollection,
    values: Readonly<Record<string, number | string | null | undefined>>,
    unvalued: 'no-data' | 'hidden',
): FeatureCollection {
    const features = world.features.flatMap((feature) => {
        const value = feature.id === undefined ? undefined : values[String(feature.id)]
        if (unvalued === 'hidden' && (value === undefined || value === null)) return []
        return [{ ...feature, properties: { ...feature.properties, [VALUE]: value } }]
    })
    return { type: 'FeatureCollection', features }
}

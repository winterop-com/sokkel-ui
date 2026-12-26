'use client'

import type { FeatureCollection } from 'geojson'
import { useMemo } from 'react'

import { BoundaryLayer, type BoundaryLayerProps } from './BoundaryLayer'
import { useWorld } from './world'
import { VALUE, countryFeatures } from './CountryLayer.shared'

export { countryFeatures } from './CountryLayer.shared'

export interface CountryLayerProps extends Omit<BoundaryLayerProps, 'data' | 'value' | 'idProperty'> {
    /** The value of each country by its code, `NOR` or `BRA`, as in the feature ids of the geometry. */
    values?: Readonly<Record<string, number | string | null | undefined>>
    /**
     * The countries, where the id of each feature is the country code. The default is the world geometry in
     * the package (see `loadWorld`), which loads when a layer first draws it. An app can give its own
     * geometry, such as a more detailed one.
     */
    data?: FeatureCollection
    /**
     * The look of the countries without a value. `no-data` makes them hatched. `hidden` does not draw them,
     * so that the basemap shows.
     */
    unvalued?: 'no-data' | 'hidden'
}

/**
 * Countries with a fill color for their value: a choropleth of the world, from a record of values by country
 * code. The countries look like the areas of `BoundaryLayer`. A country without a value is hatched, and a
 * country has an outline on hover. The id of the selected country is its code.
 *
 * Without `data`, the layer draws the world geometry in the package. This loads only when a layer first draws
 * it, so a page without countries does not load it. Without a scale, the countries are plain boundaries.
 */
export function CountryLayer({ values = {}, data, unvalued = 'no-data', scale, ...layer }: CountryLayerProps) {
    const bundled = useWorld(data === undefined)
    const world = data ?? bundled
    const drawn = useMemo(() => (world === null ? null : countryFeatures(world, values, unvalued)), [world, values, unvalued])
    if (drawn === null) return null
    return <BoundaryLayer {...layer} data={drawn} scale={scale} value={scale === undefined ? undefined : VALUE} />
}

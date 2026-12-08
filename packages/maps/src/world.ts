'use client'

import type { FeatureCollection, MultiPolygon, Polygon } from 'geojson'
import { useEffect, useState } from 'react'
import { loadWorld, loadedWorld } from './world.shared'

export { WORLD_BASEMAP, WORLD_DETAIL_ZOOM, loadWorld, loadWorldDetail } from './world.shared'

/** Countries as polygons, each feature's id its code and its `name` among its properties. */
export type WorldGeometry = FeatureCollection<Polygon | MultiPolygon, { name: string }>

/**
 * The bundled countries once they have arrived, fetched the first time a component asks while
 * `wanted`; null until then, and while not wanted.
 */
export function useWorld(wanted = true): WorldGeometry | null {
    const [arrived, setArrived] = useState<WorldGeometry | null>(loadedWorld() ?? null)
    useEffect(() => {
        if (arrived !== null || !wanted) return
        let live = true
        loadWorld().then(
            (next) => {
                if (live) setArrived(next)
            },
            (reason: unknown) => console.error('The world geometry could not be loaded.', reason),
        )
        return () => {
            live = false
        }
    }, [arrived, wanted])
    return wanted ? arrived : null
}

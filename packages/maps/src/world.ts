'use client'

import type { FeatureCollection, MultiPolygon, Polygon } from 'geojson'
import { useEffect, useState } from 'react'
import { loadWorld, loadedWorld } from './world.shared'

export { WORLD_BASEMAP, WORLD_DETAIL_ZOOM, loadWorld, loadWorldDetail } from './world.shared'

/** Countries as polygons. The id of each feature is its country code, and its properties contain its `name`. */
export type WorldGeometry = FeatureCollection<Polygon | MultiPolygon, { name: string }>

/**
 * The countries from the package, after they have loaded. They load when a component first asks for them with
 * `wanted`. The result is null until then, and while `wanted` is false.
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

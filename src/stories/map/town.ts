import type { LngLat } from '@winterop-com/sokkel-ui-maps/geometry'
import type { Street, StreetClass } from '@winterop-com/sokkel-ui-maps/streets'

/** A place in the plan of the invented town: units to the east and to the south of its middle. */
type Spot = [east: number, south: number]

/** The middle of the invented town of Harbor. */
export const TOWN: LngLat = [5.32, 60.39]

const ALONG = ['Capstan Street', 'Chandler Street', 'Beacon Street', 'Tiller Street', 'Herring Street', 'Anchor Street', 'Compass Street']
const ACROSS = ['Juniper Lane', 'Larkspur Lane', 'Sailmaker Lane', 'Mooring Lane', 'Tern Lane', 'Rigger Lane', 'Pilot Lane']
const ROADS = ['North Dock Road', 'Mill Road', 'Harbor Road', 'Quay Road', 'Ropewalk Road']
const AVENUES = ['West Avenue', 'Customs Avenue', 'Market Avenue', 'Station Avenue', 'East Avenue']

/** The width of the world in units of the plan. */
const WORLD = 40_960

/** The position of a spot in the plan, on the Mercator map. */
export function townPosition([east, south]: Spot): LngLat {
    const middle = Math.asinh(Math.tan((TOWN[1] * Math.PI) / 180))
    const y = middle - (south / WORLD) * 2 * Math.PI
    return [TOWN[0] + (east / WORLD) * 360, (Math.atan(Math.sinh(y)) * 180) / Math.PI]
}

/** A street of the plan, with a small bend, so that nothing is fully straight. */
function street(road: StreetClass, name: string, from: Spot, to: Spot, tunnel = false): Street {
    const line = Array.from({ length: 25 }, (_, index) => {
        const share = index / 24
        const [a, b] = [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share]
        return townPosition([a + Math.sin(b * 0.9) * 0.12, b + Math.sin(a * 0.7) * 0.16])
    })
    return { road, name, line, tunnel }
}

/** The streets of the invented town: a grid with main roads, a footpath, and a ring road with a tunnel. */
export const TOWN_STREETS: readonly Street[] = [
    ...Array.from({ length: 29 }, (_, index) => {
        const [nth, on] = [index - 14, (index - 14) / 5]
        const main = nth % 5 === 0
        const road = main ? 'main' : 'street'
        const east = 1.4 + on / 2
        return [
            street(road, main ? ROADS[nth / 5 + 2] : ALONG[index % 7], [-0.1, on], [2.9, on]),
            street(road, main ? AVENUES[nth / 5 + 2] : ACROSS[index % 7], [east, -2.8], [east, 2.8]),
        ]
    }).flat(),
    street('main', 'Lighthouse Road', [-4, -2.2], [0.2, -0.6]),
    street('path', 'Heron Walk', [0.6, -1.3], [1.9, -0.4]),
    street('motorway', 'Tidevann Ring', [3.1, -8], [3.1, -0.6]),
    street('motorway', 'Tidevann Ring', [3.1, -0.6], [3.1, 0.7], true),
    street('motorway', 'Tidevann Ring', [3.1, 0.7], [3.1, 8]),
]

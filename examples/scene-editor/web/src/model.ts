/** The scene as the editor keeps it: objects made from prefabs, each placed, tinted and maybe scripted. */

import type { SceneObject, SceneShape, Vector3Tuple } from '@winterop-com/sokkel-ui-scene/SceneCanvas'

/** The kinds of object the project's prefabs make. */
export type PrefabId = 'lighthouse' | 'pier' | 'buoy' | 'trawler' | 'skiff' | 'rock'

/** One object of the scene. */
export interface Thing {
    id: string
    name: string
    prefab: PrefabId
    position: Vector3Tuple
    rotation: Vector3Tuple
    scale: Vector3Tuple
    /** The tint of its body, any CSS color as `#rrggbb`. */
    color: string
    /** Drawn in the viewport. */
    visible: boolean
    /** The id of the script that plays it, if one does. */
    script: string | null
}

/** The scene document the backend keeps. */
export interface Scene {
    id: string
    name: string
    things: Thing[]
}

/** A Lua script of the project. */
export interface Script {
    id: string
    name: string
    source: string
}

/** The person's settings. */
export interface Prefs {
    id: string
    grid: boolean
    snapMove: number
    snapRotate: number
    snapScale: number
    /** How fast time runs while the scene plays. */
    timeScale: number
}

export const DEFAULT_PREFS: Omit<Prefs, 'id'> = { grid: true, snapMove: 0.5, snapRotate: 15, snapScale: 0.1, timeScale: 1 }

export interface Prefab {
    id: PrefabId
    name: string
    color: string
    shapes: (color: string) => SceneShape[]
}

const buoy = (color: string): SceneShape[] => [
    { kind: 'cylinder', position: [0, 0.15, 0], scale: [1, 0.3, 1], color: '#f5f5f5' },
    { kind: 'cone', position: [0, 0.8, 0], scale: [0.64, 1, 0.64], color },
    { kind: 'torus', position: [0, 0.3, 0], rotation: [90, 0, 0], scale: [1.3, 1.3, 1.3], color: '#2f4f4f' },
]

const posts: SceneShape[] = [-4, -2, 0, 2, 4].flatMap((z) =>
    [-0.65, 0.65].map((x): SceneShape => ({ kind: 'cylinder', position: [x, 0.2, z], scale: [0.18, 1.2, 0.18], color: '#8b4513' })),
)

/** A low pyramid of rock, given as triangles. */
const ROCK = {
    positions: [-1, 0, -0.8, 1, 0, -0.9, 1.1, 0, 0.8, -0.9, 0, 1, 0.1, 0.9, 0],
    indices: [0, 1, 2, 0, 2, 3, 0, 4, 1, 1, 4, 2, 2, 4, 3, 3, 4, 0],
}

export const PREFABS: Record<PrefabId, Prefab> = {
    lighthouse: {
        id: 'lighthouse',
        name: 'Lighthouse',
        color: '#b22222',
        shapes: (color) => [
            { kind: 'sphere', position: [0, -0.1, 0], scale: [4.6, 1.2, 4], color: '#708090' },
            { kind: 'cylinder', position: [0, 2.4, 0], scale: [1.3, 4.2, 1.3], color: '#fffff0' },
            { kind: 'cylinder', position: [0, 1.4, 0], scale: [1.5, 0.7, 1.5], color },
            { kind: 'cylinder', position: [0, 3.2, 0], scale: [1.4, 0.6, 1.4], color },
            { kind: 'cylinder', position: [0, 4.55, 0], scale: [1.56, 0.15, 1.56], color: '#2f4f4f' },
            { kind: 'cylinder', position: [0, 5, 0], scale: [0.9, 0.7, 0.9], color: '#ffd700' },
            { kind: 'box', position: [0, 5, 0], scale: [6, 0.12, 0.12], color: '#ffd700' },
            { kind: 'cone', position: [0, 5.7, 0], scale: [1.24, 0.7, 1.24], color: '#2f4f4f' },
        ],
    },
    pier: {
        id: 'pier',
        name: 'Pier',
        color: '#cd853f',
        shapes: (color) => [
            { kind: 'box', position: [0, 0.8, 0], scale: [1.6, 0.25, 9], color },
            ...posts,
            ...[-3, 0, 3].map((z): SceneShape => ({
                kind: 'cylinder',
                position: [0.6, 1.1, z],
                scale: [0.26, 0.35, 0.26],
                color: '#2f4f4f',
            })),
        ],
    },
    buoy: { id: 'buoy', name: 'Buoy', color: '#b22222', shapes: buoy },
    trawler: {
        id: 'trawler',
        name: 'Trawler',
        color: '#4682b4',
        shapes: (color) => [
            { kind: 'box', position: [0, 0.35, 0], scale: [4.2, 0.9, 1.6], color },
            { kind: 'box', position: [0, 0.85, 0], scale: [4.3, 0.15, 1.7], color: '#f5f5f5' },
            { kind: 'box', position: [0.5, 1.35, 0], scale: [1.3, 0.9, 1.2], color: '#d3d3d3' },
            { kind: 'cylinder', position: [-1.2, 2, 0], scale: [0.1, 2.4, 0.1], color: '#2f4f4f' },
        ],
    },
    skiff: {
        id: 'skiff',
        name: 'Skiff',
        color: '#2e8b57',
        shapes: (color) => [
            { kind: 'box', position: [0, 0.25, 0], scale: [2.2, 0.5, 0.9], color },
            { kind: 'cone', position: [1.3, 0.25, 0], rotation: [0, 0, -90], scale: [0.9, 0.5, 0.9], color },
            { kind: 'box', position: [-0.3, 0.55, 0], scale: [0.25, 0.1, 0.85], color: '#deb887' },
        ],
    },
    rock: {
        id: 'rock',
        name: 'Rock',
        color: '#696969',
        shapes: (color) => [{ kind: 'mesh', mesh: ROCK, scale: [1.4, 1, 1.2], color }],
    },
}

/** The objects as the canvas draws them: the visible ones, each a group of its prefab's shapes. */
export function sceneObjects(things: readonly Thing[]): SceneObject[] {
    return things
        .filter((thing) => thing.visible)
        .map((thing) => ({
            id: thing.id,
            name: thing.name,
            kind: 'group',
            position: thing.position,
            rotation: thing.rotation,
            scale: thing.scale,
            children: PREFABS[thing.prefab].shapes(thing.color),
        }))
}

/** A name not taken yet in the scene: the name itself, or with the next free number after it. */
export function freeName(name: string, things: readonly Thing[]): string {
    const taken = new Set(things.map((thing) => thing.name))
    if (!taken.has(name)) return name
    for (let n = 2; ; n++) if (!taken.has(`${name} ${String(n)}`)) return `${name} ${String(n)}`
}

let made = 0
/** A new object's id. */
export function newId(prefix: string): string {
    made += 1
    return `${prefix}-${Date.now().toString(36)}-${String(made)}`
}

/** A new object made from a prefab, standing at `at`. */
export function thingOf(prefab: PrefabId, things: readonly Thing[], at: Vector3Tuple = [0, 0, 0]): Thing {
    const one = PREFABS[prefab]
    return {
        id: newId(prefab),
        name: freeName(one.name, things),
        prefab,
        position: at,
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        color: one.color,
        visible: true,
        script: null,
    }
}

/** Rounds a number for show and for keeping, to three places. */
export const round = (value: number) => Math.round(value * 1000) / 1000

export const roundVector = (vector: readonly number[]): Vector3Tuple => [
    round(vector[0] ?? 0),
    round(vector[1] ?? 0),
    round(vector[2] ?? 0),
]

/** A copy of an object a step to the side, named with the next free number after its name. */
export function copyOf(thing: Thing, things: readonly Thing[]): Thing {
    const stem = thing.name.replace(/ \d+$/, '')
    const taken = new Set(things.map((one) => one.name))
    let n = 2
    while (taken.has(`${stem} ${String(n)}`)) n += 1
    return {
        ...thing,
        id: newId(thing.prefab),
        name: `${stem} ${String(n)}`,
        position: roundVector([thing.position[0] + 1.5, thing.position[1], thing.position[2] + 1.5]),
    }
}

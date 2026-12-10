import type { WordsPart } from '@winterop-com/sokkel-ui/lib/words'

import type { SceneCanvasWords, SceneSnap, SceneTransform } from './SceneCanvas'

export const SCENE_CANVAS_WORDS: SceneCanvasWords = {
    label: '3D viewport',
    loading: 'Loading the 3D view',
    unavailable: 'This browser cannot draw the scene, because WebGL is not available.',
    failed: 'The 3D engine could not be loaded.',
    retry: 'Try again',
}

/** Where a catalog holds a scene canvas's words. */
export const SCENE_CANVAS_PART: WordsPart<SceneCanvasWords> = { id: 'sceneCanvas', words: SCENE_CANVAS_WORDS }

/** The steps a handle snaps to with `snap` on: half a unit, 15 degrees and a tenth of the size. */
export const SNAP_STEPS: Required<SceneSnap> = { move: 0.5, rotate: 15, scale: 0.1 }

/** Which way an arrow key steps through the objects: Right and Down to the next, Left and Up to the one before, 0 for any other key. */
export function cycleStep(key: string): -1 | 0 | 1 {
    if (key === 'ArrowRight' || key === 'ArrowDown') return 1
    if (key === 'ArrowLeft' || key === 'ArrowUp') return -1
    return 0
}

/**
 * The object an arrow key picks: the next or the one before the selected one in the list's order,
 * wrapping at its ends; with nothing selected (or a selection not in the list), the first going
 * forward and the last going back. Undefined for an empty list.
 */
export function cycleObject<T extends { id: string }>(objects: readonly T[], selected: string | null, step: -1 | 1): T | undefined {
    if (objects.length === 0) return undefined
    const at = selected === null ? -1 : objects.findIndex((object) => object.id === selected)
    if (at < 0) return step === 1 ? objects[0] : objects[objects.length - 1]
    return objects[(at + step + objects.length) % objects.length]
}

/** How far a pointer may travel between press and release and still count as a click that picks. */
export const CLICK_SLOP = 4

/** Whether two transforms are the same to a thousandth, so a drag that ends where it began is no change. */
export function sameTransform(a: SceneTransform, b: SceneTransform): boolean {
    const near = (x: readonly number[], y: readonly number[]) => x.every((value, index) => Math.abs(value - y[index]) < 0.001)
    return near(a.position, b.position) && near(a.rotation, b.rotation) && near(a.scale, b.scale)
}

/** How much of its tube three.js's rotate rings keep, so a ring reads as a line beside the move arrows' shafts. */
export const RING_TUBE = 0.7

/**
 * Thins a torus in place: each vertex moves toward the middle of its tube by `keep`. The positions
 * are a torus's as `TorusGeometry` lays them out, `radial + 1` rings of `tubular + 1` vertices, in
 * any orientation, since each tube middle is found as the mean of the tube's own vertices.
 */
export function thinTorus(positions: Float32Array, radial: number, tubular: number, keep: number): void {
    const row = tubular + 1
    for (let i = 0; i < row; i++) {
        const middle = [0, 0, 0]
        for (let j = 0; j < radial; j++) for (let axis = 0; axis < 3; axis++) middle[axis] += positions[(j * row + i) * 3 + axis] / radial
        for (let j = 0; j <= radial; j++)
            for (let axis = 0; axis < 3; axis++) {
                const at = (j * row + i) * 3 + axis
                positions[at] = middle[axis] + (positions[at] - middle[axis]) * keep
            }
    }
}

export type Engine = typeof import('./engine')

let engine: Promise<Engine> | undefined

/** three.js and the scene drawn on it, fetched once by the first canvas drawn and shared by the rest. */
export function loadEngine(): Promise<Engine> {
    engine ??= import('./engine').catch((error: unknown) => {
        engine = undefined
        throw error
    })
    return engine
}

/**
 * Loads three.js, once, and resolves when it is ready. `SceneCanvas` calls it itself the first time
 * a canvas is drawn; an app that knows a scene is coming can call it ahead, so the scene draws at once.
 */
export function loadSceneEngine(): Promise<void> {
    return loadEngine().then(() => undefined)
}

let webgl: boolean | undefined

/** Whether the browser draws WebGL2, probed once for every canvas and its context let go; true on a server, so it renders the canvas's box. */
export function webglAvailable(): boolean {
    if (typeof document === 'undefined') return true
    if (webgl === undefined) {
        try {
            const context = document.createElement('canvas').getContext('webgl2')
            webgl = context !== null
            context?.getExtension('WEBGL_lose_context')?.loseContext()
        } catch {
            webgl = false
        }
    }
    return webgl
}

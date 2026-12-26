import type { WordsPart } from '@winterop-com/sokkel-ui/lib/words'

import type { SceneCanvasWords, SceneSnap, SceneTransform } from './SceneCanvas'

export const SCENE_CANVAS_WORDS: SceneCanvasWords = {
    label: '3D viewport',
    loading: 'Loading the 3D view',
    unavailable: 'This view cannot draw the scene.',
    failed: 'The 3D view could not be loaded.',
    retry: 'Try again',
}

/** Where a catalog holds a scene canvas's words. */
export const SCENE_CANVAS_PART: WordsPart<SceneCanvasWords> = { id: 'sceneCanvas', words: SCENE_CANVAS_WORDS }

/** The default steps of the handles with `snap`: half a unit, 15 degrees, and a tenth of the size. */
export const SNAP_STEPS: Required<SceneSnap> = { move: 0.5, rotate: 15, scale: 0.1 }

/**
 * The direction in which an arrow key goes through the objects. Right and Down go to the next object, and
 * Left and Up go to the one before. The result is 0 for all other keys.
 */
export function cycleStep(key: string): -1 | 0 | 1 {
    if (key === 'ArrowRight' || key === 'ArrowDown') return 1
    if (key === 'ArrowLeft' || key === 'ArrowUp') return -1
    return 0
}

/**
 * The object that an arrow key selects: the one after or before the selected object in the order of the list.
 * At an end of the list, it continues at the other end. When nothing in the list is selected, forward gives
 * the first object and back gives the last. The result is undefined for an empty list.
 */
export function cycleObject<T extends { id: string }>(objects: readonly T[], selected: string | null, step: -1 | 1): T | undefined {
    if (objects.length === 0) return undefined
    const at = selected === null ? -1 : objects.findIndex((object) => object.id === selected)
    if (at < 0) return step === 1 ? objects[0] : objects[objects.length - 1]
    return objects[(at + step + objects.length) % objects.length]
}

/** The maximum distance in pixels that the pointer can move between press and release for a click that selects. */
export const CLICK_SLOP = 4

/**
 * Whether two transforms are the same, with a tolerance of one thousandth. Thus a drag that ends at its start
 * is not a change.
 */
export function sameTransform(a: SceneTransform, b: SceneTransform): boolean {
    const near = (x: readonly number[], y: readonly number[]) => x.every((value, index) => Math.abs(value - y[index]) < 0.001)
    return near(a.position, b.position) && near(a.rotation, b.rotation) && near(a.scale, b.scale)
}

/**
 * The share of the thickness that the rotate rings of three.js keep. A ring then looks like a line beside the
 * shafts of the move arrows.
 */
export const RING_TUBE = 0.7

/**
 * Makes a torus thinner in place. Each vertex moves toward the middle of its tube, and `keep` is the share of
 * the thickness that stays. The positions are in the order of `TorusGeometry`: `radial + 1` rings of
 * `tubular + 1` vertices. The torus can have any orientation, because the middle of a tube is the mean of its
 * own vertices.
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

/** three.js and the scene code. The first canvas loads them one time, and the other canvases share them. */
export function loadEngine(): Promise<Engine> {
    engine ??= import('./engine').catch((error: unknown) => {
        engine = undefined
        throw error
    })
    return engine
}

/**
 * Loads three.js one time, and resolves when it is ready. `SceneCanvas` calls it when it first draws a
 * canvas. If an app knows that a scene comes soon, it can call this function earlier, so that the scene shows
 * immediately.
 */
export function loadSceneEngine(): Promise<void> {
    return loadEngine().then(() => undefined)
}

let webgl: boolean | undefined

/**
 * Whether the browser can draw WebGL2. The function tests this one time for all canvases, and then releases
 * the context. On a server it is true, so that the server renders the box of the canvas.
 */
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

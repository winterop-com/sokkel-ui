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

/** How far a pointer may travel between press and release and still count as a click that picks. */
export const CLICK_SLOP = 4

/** Whether two transforms are the same to a thousandth, so a drag that ends where it began is no change. */
export function sameTransform(a: SceneTransform, b: SceneTransform): boolean {
    const near = (x: readonly number[], y: readonly number[]) => x.every((value, index) => Math.abs(value - y[index]) < 0.001)
    return near(a.position, b.position) && near(a.rotation, b.rotation) && near(a.scale, b.scale)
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

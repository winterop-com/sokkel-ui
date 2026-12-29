import type { WordsPart, WordMessages } from '@winterop-com/sokkel-ui/lib/words'
import type { MapWords, ZoomPitch } from './MapView'

export const MAP_WORDS: MapWords = {
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    fit: 'Fit to the data',
    fullscreen: 'Full screen',
    exitFullscreen: 'Exit full screen',
    globe: 'View as a globe',
    flat: 'View as a flat map',
    basemap: 'Basemap',
    export: 'Export as PNG',
    loading: 'Loading the map',
    unavailable: 'This browser cannot draw the map, because WebGL is not available.',
    failed: 'The map could not be loaded.',
    retry: 'Try again',
    unreadable: (count) =>
        count === 1
            ? '1 geometry could not be read and is not drawn.'
            : `${count.toLocaleString('en-US')} geometries could not be read and are not drawn.`,
}

/** Where a catalog holds a map's words, and the arguments its phrases name. */
export const MAP_PART: WordsPart<MapWords> = { id: 'map', words: MAP_WORDS, args: { unreadable: 'count' } }

/** A map's phrases as ICU messages in English, for the catalog. */
export const MAP_MESSAGES: WordMessages<MapWords> = {
    unreadable:
        '{count, plural, =1 {1 geometry could not be read and is not drawn.} other {# geometries could not be read and are not drawn.}}',
}

/**
 * The pitch of the map at a zoom. The map is level up to `from`, and has the full `pitch` from `to`. Between
 * them, the pitch changes smoothly.
 */
export function pitchAtZoom(zoom: number, { from, to, pitch }: Required<ZoomPitch>): number {
    if (to <= from) return zoom >= to ? pitch : 0
    const share = Math.min(1, Math.max(0, (zoom - from) / (to - from)))
    return pitch * share * share * (3 - 2 * share)
}

/**
 * Gives the canvas of a map the name of the map, in place of the engine's English "Map". The canvas has the
 * focus while the user moves the map. A map that takes keys is an application, so a screen reader gives it the
 * arrow keys. Another map is an image.
 */
export function nameCanvas(canvas: HTMLCanvasElement, label: string): void {
    canvas.setAttribute('aria-label', label)
    canvas.setAttribute('role', canvas.tabIndex >= 0 ? 'application' : 'img')
}

export type Engine = typeof import('./engine')

let engine: Promise<Engine> | undefined

let loaded: Engine | undefined

/** The maplibre module. The first map loads it one time, and the other maps share it. */
export function loadEngine(): Promise<Engine> {
    engine ??= import('./engine').then(
        (module) => {
            loaded = module
            return module
        },
        (error: unknown) => {
            engine = undefined
            throw error
        },
    )
    return engine
}

/**
 * Loads the map engine one time, and resolves when it is ready. `MapView` calls it when it first draws a map.
 * If an app knows that a map comes soon, it can call this function earlier, so that the map shows
 * immediately.
 */
export function loadMapEngine(): Promise<void> {
    return loadEngine().then(() => undefined)
}

/** The map engine, after it has loaded. */
export function loadedEngine(): Engine | undefined {
    return loaded
}

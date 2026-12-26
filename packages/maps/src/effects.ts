'use client'

import type { CustomRenderMethodInput, Map as MapLibreMap } from 'maplibre-gl'
import { useEffect, useMemo, useRef, useState } from 'react'

import { useReducedMotion } from '@winterop-com/sokkel-ui/hooks/use-reduced-motion'
import { labelAnchor } from './basemap'
import { GlLayer } from './effects.shared'

export { GlLayer, fromOrigin, idPhase, mercator, relativeMesh, rgbOf, toneIndex, toneTriples } from './effects.shared'

/**
 * Whether a map is to be animated: its element on the screen and the document shown. Watched only
 * while `wanted`, and true while not.
 */
export function useMapShown(map: MapLibreMap, wanted: boolean): boolean {
    const [onScreen, setOnScreen] = useState(true)
    const [documentShown, setDocumentShown] = useState(() => typeof document === 'undefined' || document.visibilityState !== 'hidden')
    useEffect(() => {
        if (!wanted || typeof IntersectionObserver === 'undefined') return
        const observer = new IntersectionObserver((seen) => {
            const last = seen.at(-1)
            if (last !== undefined) setOnScreen(last.isIntersecting)
        })
        observer.observe(map.getContainer())
        return () => observer.disconnect()
    }, [map, wanted])
    useEffect(() => {
        if (!wanted || typeof document === 'undefined') return
        const changed = () => setDocumentShown(document.visibilityState !== 'hidden')
        changed()
        document.addEventListener('visibilitychange', changed)
        return () => document.removeEventListener('visibilitychange', changed)
    }, [wanted])
    return !wanted || (onScreen && documentShown)
}

/**
 * The frames an effect is drawn in: while `wanted`, motion is not reduced and the map is shown, the
 * map is repainted every frame. Returns whether the effect is to hold still, as reduced motion asks.
 */
export function useEffectFrames(map: MapLibreMap, wanted: boolean): { still: boolean } {
    const still = useReducedMotion()
    const shown = useMapShown(map, wanted)
    const running = wanted && !still && shown
    useEffect(() => {
        if (!running) return
        let frame = requestAnimationFrame(function tick() {
            map.triggerRepaint()
            frame = requestAnimationFrame(tick)
        })
        return () => cancelAnimationFrame(frame)
    }, [map, running])
    return { still }
}

/** What a custom layer draws: its shaders' bodies, after the projection's prelude, and its attributes by name and size. */
export interface GlProgram {
    vertex: string
    fragment: string
    attributes: readonly (readonly [name: string, size: number])[]
}

/**
 * Triangles for the map: the attributes of each vertex in sequence, and three vertex indices for each
 * triangle. The positions on the Mercator square are offsets from `origin`, so that 32-bit floats are
 * sufficiently exact at any zoom. The matrices of the projection add the origin again in 64 bits.
 */
export interface GlMesh {
    vertices: Float32Array
    indices: Uint32Array
    origin: readonly [number, number]
}

/** Sets the layer's own uniforms before a draw, by name. */
export type GlUniforms = (
    gl: WebGL2RenderingContext,
    at: (name: string) => WebGLUniformLocation | null,
    input: CustomRenderMethodInput,
) => void

/**
 * A custom layer drawing `mesh` with `program` while `id` is given (null takes it down), its uniforms
 * set each frame by the latest `uniforms`, and its mesh uploaded again only when a new one is given.
 */
export function useGlEffect(map: MapLibreMap, id: string | null, program: GlProgram, mesh: GlMesh | null, uniforms: GlUniforms): void {
    const latest = useRef(uniforms)
    useEffect(() => {
        latest.current = uniforms
    })
    const layer = useMemo(
        () => (id === null ? null : new GlLayer(id, program, (gl, at, input) => latest.current(gl, at, input))),
        [id, program],
    )
    useEffect(() => {
        if (layer === null || mesh === null) return
        layer.setMesh(mesh)
        map.triggerRepaint()
    }, [map, layer, mesh])
    useCustomLayer(map, layer)
}

/**
 * Keeps a custom layer on the map while it is given, under the basemap's place names and over the
 * layers added before it, and puts it back when a new basemap's style drops it.
 */
export function useCustomLayer(map: MapLibreMap, layer: GlLayer | null): void {
    useEffect(() => {
        if (layer === null) return
        const add = () => {
            if (map.getLayer(layer.id) !== undefined) return
            try {
                map.addLayer(layer, labelAnchor(map))
            } catch {
                // The style is still loading; its `styledata` comes again once it has.
            }
        }
        add()
        map.on('styledata', add)
        return () => {
            map.off('styledata', add)
            if (map.getLayer(layer.id) !== undefined) map.removeLayer(layer.id)
        }
    }, [map, layer])
}

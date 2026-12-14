'use client'
import type { LayerSpecification } from 'maplibre-gl'
import { useMemo, useRef } from 'react'
import { createPortal } from 'react-dom'

import { useLocale } from '@winterop-com/sokkel-ui/lib/words'
import { resolveColors } from './color'
import { useMapContext } from './context'
import { useEffectFrames, useGlEffect, type GlProgram } from './effects'
import { toneTriples } from './effects.shared'
import { type DistanceUnit } from './geodesy'
import type { LngLat } from './geometry'
import { useGeoJsonLayer, useProjectedPoints, useSameContent, type PlacedText, type PreparedData } from './layer'
import { MAP_TONE_COLORS, MAP_TONES, toneColor, type MapTone } from './tone'
import { CONE_FADE, CONE_FILL, SWEEP, SWEEP_EDGE, coverageData, sweepMesh } from './CoverageLayer.shared'

export { CONE_FADE, CONE_FILL, SWEEP, SWEEP_EDGE, coverageData, ringDistance, sweepMesh } from './CoverageLayer.shared'

/** What a sensor covers: a wedge from where it stands, turned to its bearing, as wide as its width and as long as its range. */
export interface SensorCone {
    /** Unique among the layer's cones. */
    id: string
    /** Where the sensor stands: longitude, latitude. */
    position: LngLat
    /** How far it reaches, in meters. */
    range: number
    /** Which way the wedge's middle points, in degrees clockwise from north; north unless given. */
    bearing?: number
    /** How wide the wedge opens, in degrees; 360, the whole circle, unless given. */
    width?: number
    /** The color it is drawn in; plain unless given. */
    tone?: MapTone
}

/** Circles at given distances round a position, each written with its distance. */
export interface RangeRings {
    /** Unique among the layer's rings. */
    id: string
    /** Their middle: longitude, latitude. */
    position: LngLat
    /** The distances, in meters. */
    distances: readonly number[]
    /** The color they are drawn in; plain unless given. */
    tone?: MapTone
    /** The bearing each ring's distance is written at, in degrees clockwise from north; north unless given. */
    labelBearing?: number
}

/** Sensors' cones and range rings as the map draws them, and the distances written on the rings. */
export interface CoverageData {
    shapes: PreparedData
    labels: PlacedText[]
}

/** A radar's beam turning round each cone: how long a turn takes, and how far behind it its glow fades. */
export interface CoverageSweep {
    /** How long one turn takes, in milliseconds. */
    period?: number
    /** How wide the fading glow behind the beam's edge is, in degrees. */
    trail?: number
}

/**
 * The sweep's shaders: the beam stands where the turn has reached; a point is lit by how little it
 * trails the beam, brightest on the leading edge and fading as its share of the trail to the power 1.6,
 * and dimmer toward the range. Colors are premultiplied, as maplibre blends.
 */
const SWEEP_PROGRAM: GlProgram = {
    attributes: [
        ['a_pos', 2],
        ['a_sweep', 4],
        ['a_look', 2],
    ],
    vertex: `
in vec2 a_pos;
in vec4 a_sweep;
in vec2 a_look;
uniform vec3 u_colors[${MAP_TONES.length}];
out vec4 v_sweep;
out vec3 v_color;
out float v_start;
void main() {
    gl_Position = projectTile(a_pos);
    v_sweep = a_sweep;
    v_color = u_colors[int(a_look.x + 0.5)];
    v_start = a_look.y;
}`,
    fragment: `
in vec4 v_sweep;
in vec3 v_color;
in float v_start;
uniform float u_phase;
uniform float u_trail;
uniform float u_opacity;
uniform float u_dark;
void main() {
    float reached = fract(u_phase + v_start) * v_sweep.z;
    float behind = mod(reached - v_sweep.x, v_sweep.w);
    float glow = pow(clamp(1.0 - behind / u_trail, 0.0, 1.0), 1.6);
    float edge = clamp(1.0 - behind / ${SWEEP_EDGE.toFixed(1)}, 0.0, 1.0);
    float alpha = min(1.0, (0.6 * glow + 0.7 * edge) * (1.0 - 0.45 * v_sweep.y) * u_opacity);
    vec3 color = mix(v_color, vec3(1.0), 0.5 * edge * u_dark);
    fragColor = vec4(color * alpha, alpha);
}`,
}

/** Where the beam holds when motion is reduced, as a share of its turn. */
const STILL_PHASE = 0.3

export interface CoverageLayerProps {
    /** Unique among the map's layers. */
    id: string
    /** What sensors cover, each as a wedge fading out with distance. */
    cones?: readonly SensorCone[]
    /** Circles at given distances, each written with its distance. */
    rings?: readonly RangeRings[]
    /** How many bands a cone fades out over. */
    bands?: number
    /** The unit the rings' distances are written in; meters below a kilometer. */
    unit?: DistanceUnit
    /** Writes each ring's distance on it. */
    labels?: boolean
    /** The colors of the tones, in place of their tokens. */
    colors?: Partial<Record<MapTone, string>>
    /** How opaque the whole layer is, from 0 to 1. */
    opacity?: number
    visible?: boolean
    /**
     * A radar's beam turning round each cone, a bright edge with a glow fading behind it, once each
     * `period`; a sector's beam crosses it from one side to the other. It holds still where motion is
     * reduced, and stops while the map is out of sight.
     */
    sweep?: boolean | CoverageSweep
}

const NO_CONES: readonly SensorCone[] = []
const NO_RINGS: readonly RangeRings[] = []

/**
 * What sensors cover, under the tracks: each cone a wedge from where its sensor stands, turned to
 * its bearing and opened to its width (360 is a whole disc), in its tone, fading out with distance
 * to its range, inside a faint edge; and range rings, dashed circles at given distances round a
 * position, each written with its distance. With `sweep`, a beam turns round each cone, drawn by a
 * small shader over one mesh, so a frame sets only where the beam stands. The layer answers no
 * pointer, so what lies under it stays pickable.
 */
export function CoverageLayer({
    id,
    cones: givenCones = NO_CONES,
    rings: givenRings = NO_RINGS,
    bands = 6,
    unit = 'km',
    labels = true,
    colors,
    opacity = 1,
    visible = true,
    sweep = false,
}: CoverageLayerProps) {
    const { map, overlay, scope, reading, dark } = useMapContext()
    const locale = useLocale()
    const cones = useSameContent(givenCones)
    const rings = useSameContent(givenRings)
    const data = useMemo(() => coverageData(cones, rings, { bands, unit, locale }), [cones, rings, bands, unit, locale])
    const palette = { ...MAP_TONE_COLORS, ...colors }

    const turning = sweep !== false && visible
    const { period, trail } = { ...SWEEP, ...(typeof sweep === 'object' ? sweep : {}) }
    const { still } = useEffectFrames(map, turning)
    const mesh = useMemo(() => (turning ? sweepMesh(cones, trail) : null), [turning, cones, trail])
    const paletteKey = JSON.stringify(palette)
    const triples = useMemo(
        () => (turning ? toneTriples(resolveColors(scope, palette)) : null),
        // `reading` advances when the theme changes, which is when the same CSS colors resolve anew.
        [turning, scope, paletteKey, reading],
    )

    useGeoJsonLayer({
        id,
        data: data.shapes,
        colors: palette,
        interactive: false,
        visible,
        tolerance: 0,
        hitLayers: () => [],
        layers: (source, resolved): LayerSpecification[] => {
            const tone = toneColor(resolved)
            return [
                {
                    id: `${source}-band`,
                    type: 'fill',
                    source,
                    filter: ['==', ['get', 'kind'], 'band'],
                    paint: {
                        'fill-color': tone,
                        'fill-opacity': ['*', CONE_FILL, ['^', ['to-number', ['get', 'fade'], 1], CONE_FADE], opacity],
                        'fill-antialias': false,
                    },
                },
                {
                    id: `${source}-edge`,
                    type: 'line',
                    source,
                    filter: ['==', ['get', 'kind'], 'edge'],
                    layout: { 'line-join': 'round' },
                    paint: { 'line-color': tone, 'line-width': 1, 'line-opacity': 0.55 * opacity },
                },
                {
                    id: `${source}-ring`,
                    type: 'line',
                    source,
                    filter: ['==', ['get', 'kind'], 'ring'],
                    paint: { 'line-color': tone, 'line-width': 1, 'line-opacity': 0.7 * opacity, 'line-dasharray': [2, 2] },
                },
            ]
        },
    })

    const started = useRef<number | null>(null)
    useGlEffect(map, turning ? `wui-${id}-sweep` : null, SWEEP_PROGRAM, mesh, (gl, at) => {
        const now = performance.now()
        started.current ??= now
        const turn = Math.max(1, period)
        gl.uniform1f(at('u_phase'), still ? STILL_PHASE : ((now - started.current) % turn) / turn)
        gl.uniform1f(at('u_trail'), Math.max(1, trail))
        gl.uniform1f(at('u_opacity'), opacity)
        gl.uniform1f(at('u_dark'), dark ? 1 : 0)
        if (triples !== null) gl.uniform3fv(at('u_colors'), triples)
    })

    const distances = useProjectedPoints(map, data.labels, labels && visible)
    if (!visible || distances.length === 0) return null
    return createPortal(
        distances.map((distance) => (
            <span
                key={`ring-${distance.key}`}
                aria-hidden
                className="absolute -translate-x-1/2 -translate-y-1/2 rounded-mini bg-card/80 px-1 text-2xs leading-tight whitespace-nowrap text-muted-foreground tabular-nums"
                style={{ left: distance.x, top: distance.y }}
            >
                {distance.text}
            </span>
        )),
        overlay,
    )
}

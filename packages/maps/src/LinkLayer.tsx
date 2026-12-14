'use client'

import type { Feature, LineString } from 'geojson'
import type { ExpressionSpecification, LayerSpecification } from 'maplibre-gl'
import { useMemo, useRef } from 'react'
import { createPortal } from 'react-dom'

import { useLocale, useWords } from '@winterop-com/sokkel-ui/lib/words'
import { resolveColors } from './color'
import { useMapContext } from './context'
import { useEffectFrames, useGlEffect, type GlProgram } from './effects'
import { toneTriples } from './effects.shared'
import { type DistanceUnit } from './geodesy'
import type { LngLat } from './geometry'
import {
    useGeoJsonLayer,
    useLabelBoxes,
    useProjectedPoints,
    useTakenLabels,
    type PlacedText,
    type PreparedData,
    useSameContent,
} from './layer'
import { LABEL_RANK, placeClear, state } from './layer.shared'
import { SELECTION_COLOR } from './scale'
import { MAP_TONE_COLORS, MAP_TONES, toneColor, type MapTone } from './tone'
import { ARC_HEIGHT, DEFAULT_RATE, FLOW_LINE, FLOW_WIDTH, LINK_PART, flowMesh, linkData, measureBox } from './LinkLayer.shared'

export {
    ARC_HEIGHT,
    ARC_STEPS,
    FLOW_LINE,
    FLOW_WIDTH,
    LINK_MESSAGES,
    LINK_PART,
    LINK_WORDS,
    arcLine,
    flowMesh,
    linkData,
    linkLine,
    linkMeasure,
    measureBox,
} from './LinkLayer.shared'

/** How a link runs: straight on the map, or along the great circle, the shortest way over the earth. */
export type LinkPath = 'straight' | 'great-circle'

/** One line between two positions: a track to its objective, a home to a remote host. */
export interface MapLink {
    /** Unique among the layer's links; what the map's selection names. */
    id: string
    /** Where it starts: longitude, latitude. */
    from: LngLat
    /** Where it ends: longitude, latitude. */
    to: LngLat
    /** The color it is drawn in; plain unless given. */
    tone?: MapTone
    /** How it runs, in place of the layer's. */
    path?: LinkPath
    /** Dashed, in place of the layer's. */
    dashed?: boolean
    /** Shows its distance and bearing midway, in place of the layer's. */
    measure?: boolean
    /**
     * How busy it is, from 0 to 1, such as its bytes a second over the busiest link's: with the
     * layer's `flow`, light runs along it faster, more often and brighter the busier it is. Half unless given.
     */
    rate?: number
    /**
     * The id of the thing it is a part of: features of this and other layers that name the same thing
     * are selected as one, a press on any of them selecting the thing, and all take the selection's look.
     */
    group?: string
}

/** The words a link layer says. */
export interface LinkWords {
    /** A link's measure as its chip says it: the distance, then the bearing from where it starts. */
    measured: (distance: string, bearing: string) => string
}

/** Links as the map draws them, and the measures written midway along those that show one. */
export interface LinkData {
    links: PreparedData
    /** Each shown measure at its link's middle, its text the distance and the bearing from where the link starts. */
    measures: PlacedText[]
}

/**
 * The flow's shaders: each step of a link is a quad widened across the screen to `u_width`; along it
 * comets run from `from` to `to`, one to three by the link's rate and faster the busier it is, each a
 * bright head (white-hot in the dark scheme) with a tail fading behind it, soft across the strip.
 * Colors are premultiplied, as maplibre blends.
 */
const FLOW_PROGRAM: GlProgram = {
    attributes: [
        ['a_ends', 4],
        ['a_corner', 4],
        ['a_look', 2],
    ],
    vertex: `
in vec4 a_ends;
in vec4 a_corner;
in vec2 a_look;
uniform vec3 u_colors[${MAP_TONES.length}];
uniform vec2 u_viewport;
uniform float u_width;
out float v_along;
out float v_side;
out float v_rate;
out float v_start;
out vec3 v_color;
void main() {
    vec4 a = projectTile(a_ends.xy);
    vec4 b = projectTile(a_ends.zw);
    vec2 step = (b.xy / b.w - a.xy / a.w) * u_viewport;
    float size = length(step);
    vec2 direction = size > 0.0 ? step / size : vec2(1.0, 0.0);
    vec4 here = a_corner.x < 0.5 ? a : b;
    here.xy += vec2(-direction.y, direction.x) * a_corner.y * u_width / u_viewport * here.w;
    gl_Position = here;
    v_along = a_corner.z;
    v_side = a_corner.y;
    v_rate = a_corner.w;
    v_start = a_look.y;
    v_color = u_colors[int(a_look.x + 0.5)];
}`,
    fragment: `
in float v_along;
in float v_side;
in float v_rate;
in float v_start;
in vec3 v_color;
uniform float u_time;
uniform float u_opacity;
uniform float u_dark;
void main() {
    float comets = 1.0 + floor(v_rate * 2.999);
    float head = u_time * (0.06 + 0.3 * v_rate) * comets + v_start;
    float behind = fract(head - v_along * comets);
    float tail = clamp(1.0 - behind / 0.5, 0.0, 1.0);
    float glow = tail * tail;
    float across = 1.0 - smoothstep(0.2, 1.0, abs(v_side));
    float alpha = min(1.0, glow * across * (0.45 + 0.55 * v_rate) * u_opacity);
    vec3 color = mix(v_color, vec3(1.0), u_dark * 0.7 * glow * glow * glow);
    fragColor = vec4(color * alpha, alpha);
}`,
}

/** The moment the flow holds at where motion is reduced, in seconds. */
const STILL_TIME = 1.2

export interface LinkLayerProps {
    /** Unique among the map's layers. */
    id: string
    links: readonly MapLink[]
    /** How each link runs unless the link says. */
    path?: LinkPath
    /** Dashes each link unless the link says. */
    dashed?: boolean
    /** Shows each link's distance and bearing midway unless the link says. */
    measure?: boolean
    /** The unit a measure's distance is written in; whole meters under a kilometer. */
    unit?: DistanceUnit
    /** The width of a link, in pixels. */
    width?: number
    /** The colors of the tones, in place of their tokens. */
    colors?: Partial<Record<MapTone, string>>
    /** How opaque the whole layer is, from 0 to 1. */
    opacity?: number
    visible?: boolean
    /** Whether links answer hover and clicks; a click selects one as the map's selection. */
    interactive?: boolean
    words?: Partial<LinkWords>
    /** Lifts each link into an arc to the north side of it: `true` rises `ARC_HEIGHT` of its length at the middle, a number that share. */
    arc?: boolean | number
    /**
     * Light running along each link from `from` to `to`: comets with fading tails, more, faster and
     * brighter the higher the link's `rate`. It holds still where motion is reduced, and stops while
     * the map is out of sight.
     */
    flow?: boolean
}

/**
 * Lines between two positions, each in its tone over a casing in the card color: straight on the
 * map, or along the great circle, solid or dashed, and with `measure` a chip midway saying the
 * distance and the bearing from where it starts, as the ruler's does, unless it would cover another
 * link's chip, a track's label or a zone's label (the selected link's is placed first, and always).
 * All the links are one source and three style layers however many there are, and a chip is written
 * only while its middle is in view, so hundreds of links stay cheap. The link under the pointer thickens; the selected one is
 * drawn in the selection color. With `arc` the links curve, and with `flow` light runs along them,
 * drawn by a small shader over one mesh of every link, so a frame sets only the time.
 */
export function LinkLayer({
    id,
    links: given,
    path = 'great-circle',
    dashed = false,
    measure = false,
    unit = 'km',
    width = 1.5,
    colors,
    opacity = 1,
    visible = true,
    interactive = true,
    words,
    arc = false,
    flow = false,
}: LinkLayerProps) {
    const { map, overlay, scope, reading, dark } = useMapContext()
    const { measured } = useWords(LINK_PART, words)
    const locale = useLocale()
    const links = useSameContent(given)
    const height = arc === true ? ARC_HEIGHT : arc === false ? 0 : Math.max(0, arc)
    const data = useMemo(
        () => linkData(links, { path, dashed, measure, unit, locale, words: { measured }, arc: height }),
        [links, path, dashed, measure, unit, locale, measured, height],
    )
    const palette = { ...MAP_TONE_COLORS, ...colors, card: 'var(--card)', selection: SELECTION_COLOR }

    const flowing = flow && visible
    const { still } = useEffectFrames(map, flowing)
    const lines = data.links.collection.features as Feature<LineString>[]
    const mesh = useMemo(
        () => (flowing ? flowMesh(lines, new Map(links.map((link) => [link.id, link.rate ?? DEFAULT_RATE]))) : null),
        [flowing, links, lines],
    )
    const tones = { ...MAP_TONE_COLORS, ...colors }
    const tonesKey = JSON.stringify(tones)
    const triples = useMemo(
        () => (flowing ? toneTriples(resolveColors(scope, tones)) : null),
        // `reading` advances when the theme changes, which is when the same CSS colors resolve anew.
        [flowing, scope, tonesKey, reading],
    )

    const { chosen } = useGeoJsonLayer({
        id,
        data: data.links,
        colors: palette,
        interactive,
        visible,
        tolerance: 4,
        hitLayers: (source) => [`${source}-line`, `${source}-dashed`],
        layers: (source, resolved): LayerSpecification[] => {
            const ink: ExpressionSpecification = ['case', state('selected'), resolved.selection, toneColor(resolved)]
            const thick: ExpressionSpecification = ['+', width, ['case', state('selected'), 1, state('hover'), 0.75, 0]]
            // Under a flow the lines step back, so the light running along them reads; the link under the pointer or selected does not.
            const shown: ExpressionSpecification | number = flow
                ? ['case', ['any', state('selected'), state('hover')], opacity, FLOW_LINE * opacity]
                : opacity
            return [
                {
                    id: `${source}-casing`,
                    type: 'line',
                    source,
                    layout: { 'line-cap': 'round', 'line-join': 'round' },
                    paint: {
                        'line-color': resolved.card,
                        'line-width': ['+', thick, 2.5],
                        'line-opacity': 0.8 * (flow ? FLOW_LINE : 1) * opacity,
                    },
                },
                {
                    id: `${source}-line`,
                    type: 'line',
                    source,
                    filter: ['!=', ['get', 'dashed'], true],
                    layout: { 'line-cap': 'round', 'line-join': 'round' },
                    paint: { 'line-color': ink, 'line-width': thick, 'line-opacity': shown },
                },
                {
                    id: `${source}-dashed`,
                    type: 'line',
                    source,
                    filter: ['==', ['get', 'dashed'], true],
                    layout: { 'line-join': 'round' },
                    paint: { 'line-color': ink, 'line-width': thick, 'line-opacity': shown, 'line-dasharray': [3, 2] },
                },
            ]
        },
    })

    const started = useRef<number | null>(null)
    useGlEffect(map, flowing ? `wui-${id}-flow` : null, FLOW_PROGRAM, mesh, (gl, at) => {
        const now = performance.now()
        started.current ??= now
        gl.uniform1f(at('u_time'), still ? STILL_TIME : (now - started.current) / 1000)
        gl.uniform1f(at('u_width'), (width + FLOW_WIDTH) * map.getPixelRatio())
        gl.uniform1f(at('u_opacity'), opacity)
        gl.uniform1f(at('u_dark'), dark ? 1 : 0)
        if (triples !== null) gl.uniform3fv(at('u_colors'), triples)
    })

    const chips = useProjectedPoints(map, data.measures, visible)
    const placed = placeClear(chips, measureBox, chosen[0] ?? null, useTakenLabels(LABEL_RANK.link))
    useLabelBoxes(`wui-${id}`, LABEL_RANK.link, visible ? placed.map(measureBox) : [])
    if (!visible || placed.length === 0) return null
    return createPortal(
        placed.map((chip) => (
            <span
                key={`link-${chip.key}`}
                className="absolute z-10 -translate-x-1/2 -translate-y-[calc(100%+0.5rem)] rounded-control bg-card px-1.5 py-0.5 text-xs font-medium whitespace-nowrap text-foreground tabular-nums shadow-surface ring-1 ring-foreground/10"
                style={{ left: chip.x, top: chip.y }}
            >
                {chip.text}
            </span>
        )),
        overlay,
    )
}

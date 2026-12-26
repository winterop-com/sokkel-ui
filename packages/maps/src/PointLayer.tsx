'use client'

import type { Feature, FeatureCollection } from 'geojson'
import type {
    ExpressionSpecification,
    GeoJSONSource,
    LayerSpecification,
    Map as MapLibreMap,
    MapMouseEvent,
    MapTouchEvent,
} from 'maplibre-gl'
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { useLocale } from '@winterop-com/sokkel-ui/lib/words'
import { useMapContext } from './context'
import { ID_PROPERTY } from './context.shared'
import { anchorOf, type LngLat } from './geometry'
import {
    useGeoJsonLayer,
    useLabelBoxes,
    useProjectedPoints,
    useRenderedPoints,
    useTakenLabels,
    type FeatureAccessor,
    type RenderedPoint,
} from './layer'
import { CLASS_PROPERTY, LABEL_RANK, classColor, groundAt, prepareData, readValue, state } from './layer.shared'
import { HIGHLIGHT_COLOR, NO_DATA_POINT_COLOR, SELECTION_COLOR, classOf, scaleColors, type ColorScale } from './scale'
import {
    LIFTED_PROPERTY,
    SHAPE_PROPERTY,
    SHAPE_RADIUS,
    SIZE_PROPERTY,
    placeNames,
    pointFill,
    pointLabelBox,
    pointRadius,
    radiusOf,
    shapeImages,
    shapeOf,
    withPositions,
} from './PointLayer.shared'

export { POINT_SHAPES, placeNames, pointFill, pointLabelBox, pointRadius, radiusOf, shapeOf, withPositions } from './PointLayer.shared'

/** The shape of a point, which shows its kind in addition to its color. */
export type PointShape = 'circle' | 'square' | 'diamond'

export type { FeatureAccessor } from './layer'

/** Sets the size of the points by a value: the domain of the value, and the radii at its two ends. */
export interface PointSize {
    value: FeatureAccessor
    domain: [number, number]
    /** The radii in pixels. The area grows with the value. */
    range?: [number, number]
}

export interface PointLayerProps {
    /** The id of the layer. It is unique among the layers of the map. */
    id: string
    /** Points. */
    data: FeatureCollection
    /** The color scale for the value of each point. */
    scale?: ColorScale
    /** The place of each point's value, for the scale. */
    value?: FeatureAccessor
    /** The color of the points without a scale. */
    color?: string
    /** The radius in pixels, when no value sets the size of the points. */
    radius?: number
    size?: PointSize
    /**
     * The shape of every point, or a function that gives the shape of each point from its feature. When the
     * function gives none, the point is a circle. A square and a diamond have the area of a circle with the
     * point's radius.
     *
     * Only a circle grows in the selection color. For another shape, the ring marks the selection. Lights
     * (`glow`) are always round. The layer calls a function when it reads the data. It reads one time whether
     * there are shapes other than circles.
     */
    shape?: PointShape | ((feature: Feature) => PointShape | undefined)
    /**
     * Puts points that are near each other into clusters with their count. A click on a cluster zooms in. The
     * layer reads this one time.
     */
    cluster?: boolean | { radius?: number; maxZoom?: number }
    /**
     * Draws each point as a light: a soft halo of its color around a core without a ring. The light is flat
     * on the ground, so it gets thinner near the edge of a globe. Use it for points on a dark background. The
     * layer reads this one time.
     */
    glow?: boolean
    /**
     * The place of each point's name, which shows beside the point. The layer shows as many names as fit
     * without an overlap. The names of the points with the largest `size` value come first, and more names
     * show when the map zooms in. The names of the point below the pointer and of the selected point always
     * show.
     */
    label?: FeatureAccessor
    /** The property that contains the id of a feature, when the feature has no `id` of its own. */
    idProperty?: string
    /** The opacity of the full layer, from 0 to 1. */
    opacity?: number
    visible?: boolean
    /** Whether the points react to hover and clicks. */
    interactive?: boolean
    /** The ids of the points with the middle emphasis, such as the points below the selected area. */
    highlighted?: readonly string[]
    /**
     * Lets the user move all points, or only those for which the function returns true. The user drags a
     * point with a pointer or a finger. The point follows it and is lifted a little during the drag, and
     * Escape puts it back. While such a point is selected and the map has the keyboard focus, the arrow keys
     * move it, with Shift for a longer step. This does not work with `cluster`.
     */
    draggable?: boolean | ((feature: Feature) => boolean)
    /**
     * Called with the id of a point and its new position, after a drag or an arrow key. The point stays there
     * until the layer gets new data. An app that stores the position must give that data to the layer.
     */
    onPositionChange?: (id: string, position: LngLat) => void
    /**
     * The place of the id of the thing that each feature is a part of. Features of this layer and other
     * layers with the same id are selected as one. A press on one of them selects the thing, and its id
     * becomes the map's `selected`. All its features then get the look of the selection. The layer calls a
     * function when it reads the data.
     */
    group?: FeatureAccessor
}

/** A light's core for its color: the color lifted toward starlight, so the middle of its halo burns brighter than its edge. */
const lit = (color: string) => `color-mix(in oklab, ${color} 45%, var(--globe-star))`

/** How far a point's hit reaches beyond its edge, in pixels. */
const TOLERANCE = 4

/** How far an arrow key nudges a point, in pixels, and with Shift. */
const NUDGE = 4
const NUDGE_FAR = 24

const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }

const NO_POSITIONS: ReadonlyMap<string, LngLat> = new Map()

/** The id of the point of a style layer at a place on the canvas, within the hit's reach, or null. */
function pointAt(map: MapLibreMap, layer: string, { x, y }: { x: number; y: number }): string | null {
    if (map.getLayer(layer) === undefined) return null
    const found = map.queryRenderedFeatures(
        [
            [x - TOLERANCE, y - TOLERANCE],
            [x + TOLERANCE, y + TOLERANCE],
        ],
        { layers: [layer] },
    )[0]
    const id: unknown = found?.properties[ID_PROPERTY]
    return typeof id === 'string' ? id : null
}

interface PointDrag {
    map: MapLibreMap
    scope: HTMLElement
    layer: string
    enabled: boolean
    /** Whether the point of an id may be moved. */
    movable: (id: string) => boolean
    /** Where a point is drawn now. */
    positionOf: (id: string) => LngLat | null
    selected: string | null
    /** Draws a point at a position while it moves, lifted or set down. */
    place: (id: string, at: LngLat, lifted: boolean) => void
    /** A point was let go of, or nudged, where it now is. */
    settle: (id: string, at: LngLat) => void
}

/**
 * Moves points by hand: a press on a movable point takes it, from maplibre's own pointer and touch
 * events so the map does not pan meanwhile, and it follows the pointer, kept at the place on it where
 * it was taken, until it is let go of; Escape puts it back. The arrow keys nudge the selected point
 * while the map's canvas has the keyboard, ahead of the map's own panning.
 */
function usePointDrag(options: PointDrag): void {
    const latest = useRef(options)
    useEffect(() => {
        latest.current = options
    })
    const { map, scope, layer, enabled } = options
    useEffect(() => {
        if (!enabled) return
        const canvas = map.getCanvas()
        let held: { id: string; from: LngLat; offset: [number, number]; at: LngLat } | null = null
        const finish = (put: boolean) => {
            if (held === null) return
            const { id, from, at } = held
            held = null
            canvas.style.cursor = ''
            const moved = put && (at[0] !== from[0] || at[1] !== from[1])
            latest.current.place(id, moved ? at : from, false)
            if (moved) latest.current.settle(id, at)
        }
        const release = () => finish(true)
        const escape = (event: KeyboardEvent) => {
            if (held === null || event.key !== 'Escape') return
            event.preventDefault()
            event.stopPropagation()
            finish(false)
        }
        const take = (event: MapMouseEvent | MapTouchEvent) => {
            if (held !== null || ('points' in event ? event.points.length !== 1 : event.originalEvent.button !== 0)) return
            const id = pointAt(map, layer, event.point)
            const from = id === null ? null : latest.current.positionOf(id)
            if (id === null || from === null || !latest.current.movable(id)) return
            // Keeps the map from panning under the point.
            event.preventDefault()
            const drawn = map.project(from)
            held = { id, from, offset: [drawn.x - event.point.x, drawn.y - event.point.y], at: from }
            latest.current.place(id, from, true)
        }
        const move = (event: MapMouseEvent | MapTouchEvent) => {
            if (held !== null) {
                const at = map.unproject([event.point.x + held.offset[0], event.point.y + held.offset[1]])
                held.at = [at.lng, at.lat]
                latest.current.place(held.id, held.at, true)
            }
            const id = held?.id ?? pointAt(map, layer, event.point)
            if (id !== null && latest.current.movable(id)) canvas.style.cursor = held === null ? 'grab' : 'grabbing'
        }
        const events = [
            ['mousedown', take],
            ['touchstart', take],
            ['mousemove', move],
            ['touchmove', move],
            ['touchend', release],
            ['touchcancel', release],
        ] as const
        for (const [name, handler] of events) map.on(name, handler)
        window.addEventListener('mouseup', release)
        window.addEventListener('keydown', escape, true)
        return () => {
            finish(false)
            for (const [name, handler] of events) map.off(name, handler)
            window.removeEventListener('mouseup', release)
            window.removeEventListener('keydown', escape, true)
        }
    }, [map, layer, enabled])

    useEffect(() => {
        if (!enabled) return
        const container = map.getCanvasContainer()
        const nudge = (event: KeyboardEvent) => {
            const way = ARROWS[event.key]
            const { selected, movable, positionOf, place, settle } = latest.current
            if (way === undefined || event.altKey || event.ctrlKey || event.metaKey || selected === null) return
            if (!(event.target instanceof Node) || !container.contains(event.target) || !movable(selected)) return
            const from = positionOf(selected)
            if (from === null) return
            // Ahead of the map's own keyboard, which would pan it.
            event.preventDefault()
            event.stopPropagation()
            const step = event.shiftKey ? NUDGE_FAR : NUDGE
            const drawn = map.project(from)
            const at = map.unproject([drawn.x + way[0] * step, drawn.y + way[1] * step])
            place(selected, [at.lng, at.lat], false)
            settle(selected, [at.lng, at.lat])
        }
        scope.addEventListener('keydown', nudge, true)
        return () => scope.removeEventListener('keydown', nudge, true)
    }, [map, scope, enabled])
}

/** A point's name as it is written: its text, where its point is, how far right of the point it starts, and its place in line for room. */
interface PointName {
    text: string
    at: LngLat
    offset: number
    order: number
}

/** The id of the point of a style layer under the cursor, or null: the point whose name is written whatever else is. */
function useHoveredPoint(map: MapLibreMap, layer: string, enabled: boolean): string | null {
    const [hovered, setHovered] = useState<string | null>(null)
    useEffect(() => {
        if (!enabled) {
            setHovered(null)
            return
        }
        const move = (event: MapMouseEvent) => {
            if (map.getLayer(layer) === undefined) return
            const { x, y } = event.point
            const found = map.queryRenderedFeatures(
                [
                    [x - TOLERANCE, y - TOLERANCE],
                    [x + TOLERANCE, y + TOLERANCE],
                ],
                { layers: [layer] },
            )[0]
            const id: unknown = found?.properties[ID_PROPERTY]
            setHovered(typeof id === 'string' ? id : null)
        }
        const leave = () => setHovered(null)
        map.on('mousemove', move)
        map.on('mouseout', leave)
        return () => {
            map.off('mousemove', move)
            map.off('mouseout', leave)
        }
    }, [map, layer, enabled])
    return hovered
}

const COMPACT = new Map<string, Intl.NumberFormat>()

/** A cluster's count written short in a locale: `1.2K`. */
function compact(locale: string): Intl.NumberFormat {
    let found = COMPACT.get(locale)
    if (found === undefined) {
        found = new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 })
        COMPACT.set(locale, found)
    }
    return found
}

/**
 * Points on the map, as circles, or as squares and diamonds with `shape`. The color comes from a scale or is
 * one color, and the size comes from a value or is one radius. Each point has a ring in the card color, so
 * that adjacent points stay separate. The layer does not draw a point whose position it cannot read, and the
 * note of the map counts it.
 *
 * - Points in a cluster show as one circle with their count.
 * - The selected point grows in the selection color, and the `highlighted` points have the highlight color.
 *   In a layer with one color, this is their fill. With a scale, it is their ring.
 * - With `glow`, each point is a light: a halo around a core.
 * - With `label`, the names show beside the points where they fit, with the largest points first. The names
 *   of the point below the pointer and of the selected point always show.
 */
export function PointLayer({
    id,
    data,
    scale,
    value,
    color = 'var(--chart-2)',
    radius = 5,
    size,
    shape = 'circle',
    cluster = false,
    glow = false,
    label,
    idProperty,
    opacity = 1,
    visible = true,
    interactive = true,
    highlighted,
    draggable = false,
    onPositionChange,
    group,
}: PointLayerProps) {
    const { map, scope, overlay, selected, dark } = useMapContext()
    const locale = useLocale()
    // A function written inline is new each render: the points take their shapes again when the data changes.
    const shapeKey = typeof shape === 'function' ? 'by-feature' : shape
    const groupKey = typeof group === 'function' ? 'by-feature' : group
    const prepared = useMemo(
        () =>
            prepareData(
                data,
                idProperty,
                (feature) => {
                    const sized = size === undefined ? undefined : readValue(feature, size.value)
                    return {
                        [CLASS_PROPERTY]:
                            scale === undefined ? 0 : (classOf(scale, value === undefined ? undefined : readValue(feature, value)) ?? -1),
                        [SIZE_PROPERTY]: typeof sized === 'number' ? sized : null,
                        [SHAPE_PROPERTY]: shapeOf(typeof shape === 'function' ? shape(feature) : shape),
                    }
                },
                undefined,
                group,
            ),
        [data, idProperty, scale, value, size, shapeKey, groupKey],
    )
    // Points of other shapes than the circle are drawn as distance-field symbols, all of them, in the layer the circles would be.
    const shaped = shape !== 'circle' && !glow
    const plain = scale === undefined
    const classes = plain ? [color] : scaleColors(scale)
    const clusterOptions = cluster === false ? undefined : cluster === true ? {} : cluster

    // Where the reader has moved points to, kept for the data they were moved in; and the point held now.
    const [moved, setMoved] = useState<{ of: FeatureCollection; at: ReadonlyMap<string, LngLat> }>({ of: data, at: NO_POSITIONS })
    const positions = moved.of === data ? moved.at : NO_POSITIONS
    const [lifted, setLifted] = useState<string | null>(null)
    const shown = useMemo(() => withPositions(prepared, positions, lifted), [prepared, positions, lifted])
    const dragging = draggable !== false && interactive && visible && clusterOptions === undefined
    usePointDrag({
        map,
        scope,
        layer: `wui-${id}-circle`,
        enabled: dragging,
        movable: (key) => {
            const feature = prepared.byId.get(key)
            return feature !== undefined && (typeof draggable === 'function' ? draggable(feature) : draggable)
        },
        positionOf: (key) => positions.get(key) ?? (prepared.byId.has(key) ? anchorOf(prepared.byId.get(key) as Feature) : null),
        selected,
        place: (key, at, lift) => {
            setLifted(lift ? key : null)
            setMoved((was) => ({ of: data, at: new Map(was.of === data ? was.at : NO_POSITIONS).set(key, at) }))
        },
        settle: (key, at) => onPositionChange?.(key, at),
    })

    const colors = {
        ...Object.fromEntries(classes.map((css, index) => [`class${index}`, css])),
        ...Object.fromEntries(classes.map((css, index) => [`core${index}`, lit(css)])),
        noData: NO_DATA_POINT_COLOR,
        ring: 'var(--card)',
        selection: SELECTION_COLOR,
        selectionCore: lit(SELECTION_COLOR),
        highlight: HIGHLIGHT_COLOR,
        highlightCore: lit(HIGHLIGHT_COLOR),
        cluster: 'color-mix(in oklab, var(--foreground) 78%, var(--card))',
        // A shadow is the darker ink of the scheme the map wears.
        shadow: dark ? 'var(--background)' : 'var(--foreground)',
    }

    const base = pointRadius(size, radius)

    const { source, chosen } = useGeoJsonLayer({
        id,
        data: shown,
        source:
            clusterOptions === undefined
                ? undefined
                : { cluster: true, clusterRadius: clusterOptions.radius ?? 40, clusterMaxZoom: clusterOptions.maxZoom ?? 11 },
        colors,
        images: shaped ? shapeImages : undefined,
        sdf: shaped,
        interactive,
        visible,
        highlighted,
        tolerance: TOLERANCE,
        hitLayers: (source) => [`${source}-circle`, `${source}-cluster`],
        click: (feature, source) => {
            const clusterId: unknown = feature.properties['cluster_id']
            if (typeof clusterId !== 'number' || feature.geometry.type !== 'Point') return false
            const center = feature.geometry.coordinates as [number, number]
            void (map.getSource(source) as GeoJSONSource)
                .getClusterExpansionZoom(clusterId)
                .then((zoom) => map.easeTo({ center, zoom, duration: 400 }))
            return true
        },
        layers: (source, resolved): LayerSpecification[] => {
            const fills = classes.map((_, index) => resolved[`class${index}` as keyof typeof resolved])
            // A light has no ring to mark it by, so its halo and its core carry the selection and the highlight themselves.
            const colored = (colors: string[]) => (plain ? colors[0] : classColor(colors, resolved.noData))
            const fill = pointFill(colored(fills), resolved.selection, resolved.highlight, plain || glow)
            const cores = classes.map((_, index) => resolved[`core${index}` as keyof typeof resolved])
            const core = glow ? pointFill(colored(cores), resolved.selectionCore, resolved.highlightCore, true) : fill
            const lift: ExpressionSpecification = ['case', ['boolean', ['get', LIFTED_PROPERTY], false], 2, 0]
            const grown: ExpressionSpecification = ['+', base, ['case', state('selected'), 2.5, state('hover'), 1.5, 0], lift]
            const layers: LayerSpecification[] = []
            if (draggable !== false && !glow)
                // The ground under a point held up, a little below it.
                layers.push({
                    id: `${source}-lifted`,
                    type: 'circle',
                    source,
                    filter: ['boolean', ['get', LIFTED_PROPERTY], false],
                    paint: {
                        'circle-color': resolved.shadow,
                        'circle-radius': ['+', grown, 3],
                        'circle-blur': 0.7,
                        'circle-opacity': 0.5 * opacity,
                        'circle-translate': [0, 5],
                    },
                })
            if (glow) {
                layers.push({
                    id: `${source}-glow`,
                    type: 'circle',
                    source,
                    filter: ['!', ['has', 'point_count']],
                    paint: {
                        'circle-color': fill,
                        'circle-radius': ['*', grown, 3.4],
                        'circle-blur': 1,
                        'circle-opacity': ['*', ['case', state('selected'), 0.75, state('hover'), 0.65, 0.42], opacity],
                        'circle-pitch-alignment': 'map',
                    },
                })
            }
            const ring = plain
                ? resolved.ring
                : ([
                      'case',
                      state('selected'),
                      resolved.selection,
                      state('highlighted'),
                      resolved.highlight,
                      resolved.ring,
                  ] as ExpressionSpecification)
            const ringWidth: ExpressionSpecification = plain
                ? ['case', state('selected'), 2, 1.25]
                : ['case', state('selected'), 2.5, state('highlighted'), 2, 1.25]
            if (shaped)
                layers.push({
                    id: `${source}-circle`,
                    type: 'symbol',
                    source,
                    filter: ['!', ['has', 'point_count']],
                    layout: {
                        'icon-image': ['concat', 'wui-point-', ['get', SHAPE_PROPERTY]],
                        'icon-size': ['/', ['+', base, lift], SHAPE_RADIUS],
                        'icon-allow-overlap': true,
                        'icon-ignore-placement': true,
                        'symbol-sort-key': ['-', 0, ['to-number', ['get', SIZE_PROPERTY], 0]],
                    },
                    paint: {
                        'icon-color': fill,
                        'icon-opacity': 0.95 * opacity,
                        'icon-halo-color': ring,
                        'icon-halo-width': ringWidth,
                    },
                })
            else
                layers.push({
                    id: `${source}-circle`,
                    type: 'circle',
                    source,
                    filter: ['!', ['has', 'point_count']],
                    layout: { 'circle-sort-key': ['-', 0, ['to-number', ['get', SIZE_PROPERTY], 0]] },
                    paint: {
                        'circle-color': core,
                        'circle-radius': grown,
                        'circle-opacity': 0.95 * opacity,
                        'circle-stroke-opacity': opacity,
                        'circle-stroke-color': ring,
                        'circle-stroke-width': glow ? 0 : ringWidth,
                        'circle-pitch-alignment': glow ? 'map' : 'viewport',
                    },
                })
            if (clusterOptions !== undefined) {
                layers.push({
                    id: `${source}-cluster`,
                    type: 'circle',
                    source,
                    filter: ['has', 'point_count'],
                    paint: {
                        'circle-color': resolved.cluster,
                        'circle-radius': ['step', ['get', 'point_count'], 11, 10, 14, 50, 17, 150, 21],
                        'circle-stroke-color': resolved.ring,
                        'circle-stroke-width': 2,
                        'circle-opacity': opacity,
                        'circle-stroke-opacity': opacity,
                    },
                })
            }
            return layers
        },
    })

    const clustered = clusterOptions !== undefined
    const counts = useRenderedPoints(map, `${source}-cluster`, clustered, (properties) => {
        const clusterId: unknown = properties['cluster_id']
        const count: unknown = properties['point_count']
        return typeof clusterId === 'number' && typeof count === 'number'
            ? { key: String(clusterId), text: compact(locale).format(count) }
            : null
    })

    // Each point's name by its id, the points with the largest size value first in line for room.
    const names = useMemo(() => {
        const found = new Map<string, PointName>()
        if (label === undefined) return found
        const weighed = [...prepared.byId].map(([key, feature]) => {
            const text = readValue(feature, label)
            const sized = size === undefined ? undefined : readValue(feature, size.value)
            return {
                key,
                at: positions.get(key) ?? anchorOf(feature),
                text: typeof text === 'string' || typeof text === 'number' ? String(text) : '',
                sized,
            }
        })
        const weight = (sized: unknown) => (typeof sized === 'number' ? sized : -Infinity)
        weighed.sort((a, b) => weight(b.sized) - weight(a.sized))
        weighed.forEach(({ key, at, text, sized }, order) => {
            if (text !== '' && at !== null) found.set(key, { text, at, offset: Math.round(radiusOf(size, radius, sized)) + 5, order })
        })
        return found
    }, [prepared, positions, label, size, radius])
    const named = names.size > 0 && visible
    // Where the named points stand: each where it is, or, when points gather into clusters, the ones the map draws on their own.
    const places = useMemo(
        () => (clustered ? [] : [...names].map(([key, name]) => ({ key, at: name.at, text: name.text }))),
        [names, clustered],
    )
    const standing = useProjectedPoints(map, places, named && !clustered)
    const drawn = useRenderedPoints(map, `${source}-circle`, named && clustered, (properties) => {
        const key: unknown = properties[ID_PROPERTY]
        const name = typeof key === 'string' ? names.get(key) : undefined
        return typeof key !== 'string' || name === undefined ? null : { key, text: name.text }
    })
    const points = clustered ? drawn : standing
    const hovered = useHoveredPoint(map, `${source}-circle`, named && interactive)
    const taken = useTakenLabels(LABEL_RANK.point)
    const box = (point: RenderedPoint) => pointLabelBox(point, names.get(point.key)?.offset ?? 0)
    const inLine = [...points].sort((a, b) => (names.get(a.key)?.order ?? 0) - (names.get(b.key)?.order ?? 0))
    const placed = named ? placeNames(inLine, box, chosen[0] ?? null, taken, groundAt(map)) : []
    useLabelBoxes(source, LABEL_RANK.point, placed.map(box))
    const pointed =
        hovered === null || placed.some((point) => point.key === hovered) ? undefined : points.find((point) => point.key === hovered)
    const written = pointed === undefined ? placed : [...placed, pointed]

    if (!visible || (counts.length === 0 && written.length === 0)) return null
    return createPortal(
        <>
            {written.map((name) => (
                <span
                    key={`name-${name.key}`}
                    aria-hidden
                    className={cn(
                        'absolute -translate-y-1/2 rounded-mini bg-card/80 px-1 text-2xs leading-tight whitespace-nowrap text-foreground',
                        name.key === hovered && 'z-10 bg-card font-medium',
                        chosen.includes(name.key) && 'bg-card font-medium ring-1 ring-map-selection',
                    )}
                    style={{ left: name.x + (names.get(name.key)?.offset ?? 0), top: name.y }}
                >
                    {name.text}
                </span>
            ))}
            {counts.map((count) => (
                <span
                    key={`count-${count.key}`}
                    aria-hidden
                    className="absolute -translate-x-1/2 -translate-y-1/2 text-2xs leading-none font-medium text-card tabular-nums"
                    style={{ left: count.x, top: count.y }}
                >
                    {count.text}
                </span>
            ))}
        </>,
        overlay,
    )
}

'use client'

import { CircleDashed, SquareDashed } from 'lucide-react'
import type { GeoJSONSource, MapMouseEvent, MapTouchEvent } from 'maplibre-gl'
import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { createPortal } from 'react-dom'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { useWords } from '@winterop-com/sokkel-ui/lib/words'
import { resolveColors } from './color'
import { useMapContext, type MapCorner } from './context'
import { ControlButton } from './control'
import { distance } from './geodesy'
import type { Bounds, LngLat } from './geometry'
import { useProjectedPoints } from './layer'
import { MAP_AREA_PART, areaHandles, boxArea, circleArea, drawnArea, moveHandle, type AreaHandle } from './MapArea.shared'
import { SELECTION_COLOR } from './scale'

export { MAP_AREA_PART, MAP_AREA_WORDS, areaHandles, boxArea, circleArea, drawnArea, moveHandle } from './MapArea.shared'
export type { AreaHandle } from './MapArea.shared'

/** The words of an area tool. */
export interface MapAreaWords {
    /** The name of the button that starts to draw an area. */
    draw: string
    /** The names of the corner handles of a box, by their position. */
    northwest: string
    northeast: string
    southeast: string
    southwest: string
    /** The name of the handle in the middle, which moves the full area. */
    move: string
    /** The name of the handle on the edge of a circle, which sets its radius. */
    radius: string
}

/** The shape of an area. The user drags a box from corner to corner, or a circle out from its center. */
export type MapAreaShape = 'box' | 'circle'

/** An area on the map, as positions and as a bounding box. */
export interface DrawnArea {
    shape: MapAreaShape
    /** West, south, east and north, in degrees. */
    bounds: Bounds
    /** The closed outline of the area: the four corners of a box from the southwest, or the ring of a circle. */
    positions: LngLat[]
    /** The middle of a box, or the center of a circle. */
    center: LngLat
    /** The radius of a circle from its center, in meters on the ground. */
    radius?: number
}

export interface MapAreaProps {
    /** The area, when the app controls it. Null is no area. */
    area?: DrawnArea | null
    /** The area at the start, when the tool controls the area. */
    defaultArea?: DrawnArea | null
    /** Called with the area each time the user draws or adjusts it, and with null when the user clears it. */
    onAreaChange?: (area: DrawnArea | null) => void
    /** The shape of a new area: a box (the default) or a circle. */
    shape?: MapAreaShape
    /** Whether the user can draw a new area now, when the app controls this. */
    active?: boolean
    /** Whether the user can draw a new area at the start, when the tool controls this. */
    defaultActive?: boolean
    onActiveChange?: (active: boolean) => void
    /** The corner of the map for the button. The default is the top right, below the map's own controls. */
    corner?: MapCorner
    /** Shows the button that starts to draw. Set it to false when the app controls `active` from its own toolbar. */
    button?: boolean
    words?: Partial<MapAreaWords>
}

/** How far a drag must go before it draws an area, in pixels; a shorter one is a press. */
const LEAST = 4

/** How far an arrow key moves a handle, in pixels, and with Shift. */
const NUDGE = 4
const NUDGE_FAR = 24

const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }

/**
 * A tool with which the user draws an area on the map and then adjusts it, in the ink of the selection.
 *
 * The tool draws after a press on its button, or with `active`. A drag then draws a box from corner to
 * corner, or a circle out from its center, and the map does not move. Enter draws an area in the middle of
 * the view, and Escape stops.
 *
 * Handles then adjust the area. The corners of a box move its edges, and its middle moves the full box. The
 * center of a circle moves it, and the handle on its edge sets its radius. The user drags a handle, or puts
 * the focus on it and moves it with the arrow keys (with Shift for a longer step). Delete or Backspace on a
 * handle clears the area.
 *
 * `onAreaChange` is called with every new or adjusted area, with its outline as positions and its bounding
 * box.
 */
export function MapArea({
    area,
    defaultArea = null,
    onAreaChange,
    shape = 'box',
    active,
    defaultActive = false,
    onActiveChange,
    corner = 'top-right',
    button = true,
    words,
}: MapAreaProps) {
    const { map, scope, overlay, corners, reading, takeClicks } = useMapContext()
    const said = useWords(MAP_AREA_PART, words)
    const [heldArea, setHeldArea] = useState<DrawnArea | null>(defaultArea)
    const current = area !== undefined ? area : heldArea
    const [heldActive, setHeldActive] = useState(defaultActive)
    const on = active ?? heldActive
    // The area as a drag shows it before it is let go of.
    const [draft, setDraft] = useState<DrawnArea | null>(null)
    const shown = draft ?? current
    const source = `wui-area-${useId().replace(/[^a-zA-Z0-9]/g, '')}`

    const turn = useCallback(
        (next: boolean) => {
            if (active === undefined) setHeldActive(next)
            onActiveChange?.(next)
        },
        [active, onActiveChange],
    )
    const commit = useCallback(
        (next: DrawnArea | null) => {
            if (area === undefined) setHeldArea(next)
            onAreaChange?.(next)
        },
        [area, onAreaChange],
    )
    const latest = useRef({ shape, turn, commit })
    useEffect(() => {
        latest.current = { shape, turn, commit }
    })

    // Drawing: a drag on the map draws the area, and a press on it selects nothing.
    useEffect(() => {
        if (!on) return
        takeClicks(() => undefined)
        const canvas = map.getCanvas()
        let from: { at: LngLat; x: number; y: number } | null = null
        let drawn: DrawnArea | null = null
        const start = (event: MapMouseEvent | MapTouchEvent) => {
            if ('points' in event ? event.points.length !== 1 : event.originalEvent.button !== 0) return
            event.preventDefault()
            from = { at: [event.lngLat.lng, event.lngLat.lat], x: event.point.x, y: event.point.y }
            drawn = null
        }
        const move = (event: MapMouseEvent | MapTouchEvent) => {
            if (from === null) return
            if (drawn === null && Math.hypot(event.point.x - from.x, event.point.y - from.y) < LEAST) return
            drawn = drawnArea(latest.current.shape, from.at, [event.lngLat.lng, event.lngLat.lat])
            setDraft(drawn)
        }
        const end = () => {
            if (from === null) return
            from = null
            setDraft(null)
            if (drawn === null) return
            latest.current.commit(drawn)
            latest.current.turn(false)
        }
        const keys = (event: globalThis.KeyboardEvent) => {
            if (event.key === 'Escape') {
                from = null
                setDraft(null)
                latest.current.turn(false)
                return
            }
            if (event.key !== 'Enter' || !(event.target instanceof Node) || !map.getCanvasContainer().contains(event.target)) return
            event.preventDefault()
            const [width, height] = [canvas.clientWidth, canvas.clientHeight]
            const middle = map.unproject([width / 2, height / 2])
            const center: LngLat = [middle.lng, middle.lat]
            const reach = Math.min(width, height) / 4
            const corner = map.unproject([width / 2 + reach, height / 2 + reach])
            latest.current.commit(
                latest.current.shape === 'box'
                    ? boxArea(center, [corner.lng, corner.lat])
                    : circleArea(center, distance(center, [corner.lng, center[1]])),
            )
            latest.current.turn(false)
        }
        const events = [
            ['mousedown', start],
            ['touchstart', start],
            ['mousemove', move],
            ['touchmove', move],
            ['touchend', end],
            ['touchcancel', end],
        ] as const
        for (const [name, handler] of events) map.on(name, handler)
        window.addEventListener('mouseup', end)
        scope.addEventListener('keydown', keys)
        return () => {
            takeClicks(null)
            setDraft(null)
            for (const [name, handler] of events) map.off(name, handler)
            window.removeEventListener('mouseup', end)
            scope.removeEventListener('keydown', keys)
        }
    }, [map, scope, on, takeClicks])

    // The area on the map: its inside washed and its edge drawn in the selection's ink.
    const palette = useMemo(() => resolveColors(scope, { ink: SELECTION_COLOR, casing: 'var(--card)' }), [scope, reading])
    useEffect(() => {
        map.addSource(source, { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
        map.addLayer({ id: `${source}-fill`, type: 'fill', source, paint: { 'fill-opacity': 0.12 } })
        map.addLayer({
            id: `${source}-casing`,
            type: 'line',
            source,
            layout: { 'line-join': 'round' },
            paint: { 'line-width': 4, 'line-opacity': 0.8 },
        })
        map.addLayer({ id: `${source}-edge`, type: 'line', source, layout: { 'line-join': 'round' }, paint: { 'line-width': 2 } })
        return () => {
            for (const layer of ['edge', 'casing', 'fill'])
                if (map.getLayer(`${source}-${layer}`) !== undefined) map.removeLayer(`${source}-${layer}`)
            if (map.getSource(source) !== undefined) map.removeSource(source)
        }
    }, [map, source])
    useEffect(() => {
        if (map.getLayer(`${source}-edge`) === undefined) return
        map.setPaintProperty(`${source}-fill`, 'fill-color', palette.ink)
        map.setPaintProperty(`${source}-casing`, 'line-color', palette.casing)
        map.setPaintProperty(`${source}-edge`, 'line-color', palette.ink)
    }, [map, source, palette])
    useEffect(() => {
        ;(map.getSource(source) as GeoJSONSource | undefined)?.setData({
            type: 'FeatureCollection',
            features:
                shown === null ? [] : [{ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [shown.positions] } }],
        })
    }, [map, source, shown])

    // The handles, over the map where their places are drawn.
    const handles = useMemo(
        () => (shown === null || on ? [] : areaHandles(shown).map(({ key, at }) => ({ key, at, text: '' }))),
        [shown, on],
    )
    const placed = useProjectedPoints(map, handles, handles.length > 0)
    const dragged = useRef<{ key: AreaHandle; area: DrawnArea; from: LngLat } | null>(null)
    const pointAt = (event: PointerEvent) => {
        const box = map.getCanvas().getBoundingClientRect()
        const at = map.unproject([event.clientX - box.left, event.clientY - box.top])
        return [at.lng, at.lat] as LngLat
    }
    // The middle moves the area by how far the pointer moved, wherever on the handle it was taken.
    const adjusted = (held: { key: AreaHandle; area: DrawnArea; from: LngLat }, to: LngLat) =>
        moveHandle(
            held.area,
            held.key,
            held.key === 'move' ? [held.area.center[0] + to[0] - held.from[0], held.area.center[1] + to[1] - held.from[1]] : to,
        )
    const take = (key: AreaHandle) => (event: PointerEvent<HTMLButtonElement>) => {
        if (current === null || event.button !== 0) return
        event.preventDefault()
        event.currentTarget.setPointerCapture(event.pointerId)
        event.currentTarget.focus()
        dragged.current = { key, area: current, from: pointAt(event) }
    }
    const follow = (event: PointerEvent) => {
        const held = dragged.current
        if (held !== null) setDraft(adjusted(held, pointAt(event)))
    }
    const release = (event: PointerEvent) => {
        const held = dragged.current
        if (held === null) return
        dragged.current = null
        setDraft(null)
        const next = adjusted(held, pointAt(event))
        if (next.positions.some((at, index) => at[0] !== held.area.positions[index]?.[0] || at[1] !== held.area.positions[index]?.[1]))
            commit(next)
    }
    const nudge = (key: AreaHandle, at: LngLat) => (event: KeyboardEvent) => {
        if (current === null) return
        if (event.key === 'Delete' || event.key === 'Backspace') {
            event.preventDefault()
            commit(null)
            return
        }
        const way = ARROWS[event.key]
        if (way === undefined) return
        event.preventDefault()
        event.stopPropagation()
        const step = event.shiftKey ? NUDGE_FAR : NUDGE
        const drawn = map.project(at)
        const to = map.unproject([drawn.x + way[0] * step, drawn.y + way[1] * step])
        commit(
            moveHandle(
                current,
                key,
                key === 'move' ? [current.center[0] + to.lng - at[0], current.center[1] + to.lat - at[1]] : [to.lng, to.lat],
            ),
        )
    }

    const Icon = shape === 'box' ? SquareDashed : CircleDashed
    return (
        <>
            {button &&
                createPortal(
                    <ControlButton label={said.draw} container={scope} corner={corner} pressed={on} onClick={() => turn(!on)}>
                        <Icon />
                    </ControlButton>,
                    corners[corner],
                )}
            {placed.length > 0 &&
                createPortal(
                    placed.map((point) => {
                        const key = point.key as AreaHandle
                        const at = handles.find((handle) => handle.key === key)?.at ?? [0, 0]
                        return (
                            <button
                                key={key}
                                type="button"
                                aria-label={said[key]}
                                data-area-handle={key}
                                className={cn(
                                    'pointer-events-auto absolute size-3.5 -translate-1/2 touch-none border-2 border-map-selection bg-card shadow-surface outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                                    key === 'move' ? 'cursor-move rounded-full' : 'rounded-mini',
                                    key === 'radius' && 'cursor-ew-resize rounded-full',
                                    (key === 'northwest' || key === 'southeast') && 'cursor-nwse-resize',
                                    (key === 'northeast' || key === 'southwest') && 'cursor-nesw-resize',
                                )}
                                style={{ left: point.x, top: point.y }}
                                onPointerDown={take(key)}
                                onPointerMove={follow}
                                onPointerUp={release}
                                onPointerCancel={() => {
                                    dragged.current = null
                                    setDraft(null)
                                }}
                                onKeyDown={nudge(key, at)}
                            />
                        )
                    }),
                    overlay,
                )}
        </>
    )
}

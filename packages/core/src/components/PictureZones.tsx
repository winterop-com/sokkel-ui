'use client'

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'

import { cn } from '../lib/cn'
import { FINGER_AREA } from '../lib/finger'
import { useWords } from '../lib/words'
import { PICTURE_ZONES_PART } from './PictureZones.shared'

export { PICTURE_ZONES_MESSAGES, PICTURE_ZONES_PART, PICTURE_ZONES_WORDS } from './PictureZones.shared'

/** A point of a picture, in shares of its width and height from its top left corner. */
export type PicturePoint = readonly [x: number, y: number]

/** The look of a zone: the primary color, or a warning or critical tone for a zone that raises alerts. */
export type ZoneTone = 'primary' | 'warning' | 'critical'

/**
 * A part of a picture that a detector watches. A `region` is a closed shape with three or more
 * points. A `line` is a tripwire with two or more points, which raises an alert when something
 * crosses it.
 */
export interface PictureZone {
    id: string
    name: string
    kind: 'region' | 'line'
    points: readonly PicturePoint[]
    tone?: ZoneTone
}

export interface PictureZonesWords {
    /** The name of the layer for a screen reader. */
    zones: string
    /** The handle of a corner, from the name of its zone and its place in the zone. */
    point: (zone: string, place: number) => string
    /** The instruction to a person who draws. */
    drawing: string
    /** The place of the drawing cursor, in full percent of the picture across and down. A screen reader reads it when the cursor moves. */
    cursor: (across: number, down: number) => string
    /** Read when Enter puts a point at the cursor. It gets the place of the point in the new zone. */
    placed: (place: number) => string
}

export interface PictureZonesProps {
    zones: readonly PictureZone[]
    /** The selected zone. With `onZonesChange`, its corners have handles that move them. */
    selected?: string
    /**
     * Lets a person press each zone. A press selects the zone, or clears the selection of the
     * selected one. The names of the zones become a list with one tab stop. The arrow keys move
     * between them, and Enter selects.
     */
    onSelect?: (id: string | undefined) => void
    /**
     * Lets a person move the corners of the selected zone with a drag or with the arrow keys. It is
     * called with all the zones, in which the moved zone has changed.
     */
    onZonesChange?: (zones: PictureZone[]) => void
    /**
     * Draws a new zone of this kind. Each press adds a point. From the keyboard, the arrow keys
     * move a cursor and Enter adds a point at it. A double press, or Enter at the last point,
     * completes the zone, and Escape cancels it.
     */
    draw?: 'region' | 'line'
    /** Called with the points of a new zone when it has sufficient points: three for a region, two for a line. */
    onDrawn?: (points: PicturePoint[]) => void
    /** Called when a person cancels the drawing. */
    onDrawCancel?: () => void
    words?: Partial<PictureZonesWords>
    className?: string
}

/** Each tone's stroke and fill, as raw tokens. */
const TONE: Record<ZoneTone, string> = { primary: 'var(--primary)', warning: 'var(--warning)', critical: 'var(--critical)' }

/** How far an arrow key moves a corner or the drawing cursor, as a share of the picture; Shift moves five times as far. */
const NUDGE = 0.01

/** Where the drawing cursor starts: the middle of the picture. */
const MIDDLE: PicturePoint = [0.5, 0.5]

/** Points nearer than this, as a share of the picture, are one: a double press is two presses at one point. */
const SAME = 0.005

/** The arrow keys' moves, in steps across and down. */
const ARROWS: Record<string, PicturePoint> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }

/** The keys that move between the zones' names, by how far they go from the current one. */
const LIST_KEYS: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }

/**
 * The parts of a picture that a detector watches, drawn over the picture. Regions are tinted shapes
 * and tripwires are lines. Each is in its tone, with its name at its first point. Inside the
 * `picture` of a `VideoPlayer`, they move with the view.
 *
 * With `onSelect`, a press selects a zone. The names of the zones are then a list with one tab
 * stop. The arrow keys move through it, and Enter selects. With `onZonesChange`, the corners of the
 * selected zone are handles that a person drags, or moves with the arrow keys.
 *
 * With `draw`, each press adds a point of a new zone. From the keyboard, the arrow keys move a
 * cursor, and Enter adds a point at it. A double press or Enter at the last point gives the points
 * to `onDrawn`.
 */
export function PictureZones({
    zones,
    selected,
    onSelect,
    onZonesChange,
    draw,
    onDrawn,
    onDrawCancel,
    words: given,
    className,
}: PictureZonesProps) {
    const words = useWords(PICTURE_ZONES_PART, given)
    const layer = useRef<HTMLDivElement>(null)
    const [drawn, setDrawn] = useState<PicturePoint[]>([])
    const [cursor, setCursor] = useState<PicturePoint>(MIDDLE)
    const [said, setSaid] = useState('')
    // A new drawing starts afresh, its cursor in the middle.
    const [drawing, setDrawing] = useState(draw)
    if (drawing !== draw) {
        setDrawing(draw)
        setDrawn([])
        setCursor(MIDDLE)
    }
    const dragging = useRef<{ zone: string; index: number } | null>(null)

    // The zones' names are a list with one tab stop, on the zone the arrows last reached, else the picked one.
    const listed = onSelect !== undefined && draw === undefined
    const [focused, setFocused] = useState<string | undefined>()
    const current = zones.find((zone) => zone.id === focused) ?? zones.find((zone) => zone.id === selected) ?? zones[0]
    const list = useRef<HTMLDivElement>(null)
    const pending = useRef<string | null>(null)
    useEffect(() => {
        const id = pending.current
        if (id === null) return
        pending.current = null
        list.current?.querySelector<HTMLElement>(`[data-zone-id="${CSS.escape(id)}"]`)?.focus()
    })
    const pick = (zone: PictureZone) => onSelect?.(zone.id === selected ? undefined : zone.id)
    const onListKey = (event: KeyboardEvent<HTMLDivElement>) => {
        if (current === undefined) return
        const at = zones.indexOf(current)
        const by = LIST_KEYS[event.key] as number | undefined
        const to =
            by !== undefined
                ? Math.min(zones.length - 1, Math.max(0, at + by))
                : event.key === 'Home'
                  ? 0
                  : event.key === 'End'
                    ? zones.length - 1
                    : undefined
        if (to !== undefined) {
            setFocused(zones[to].id)
            pending.current = zones[to].id
        } else if (event.key === 'Enter' || event.key === ' ') pick(current)
        else return
        event.preventDefault()
    }

    const pointAt = (event: { clientX: number; clientY: number }): PicturePoint => {
        const box = layer.current?.getBoundingClientRect()
        if (box === undefined || box.width === 0 || box.height === 0) return [0, 0]
        return [clamp((event.clientX - box.left) / box.width), clamp((event.clientY - box.top) / box.height)]
    }
    const moved = (zone: string, index: number, to: PicturePoint) =>
        zones.map((one) => (one.id === zone ? { ...one, points: one.points.map((point, at) => (at === index ? to : point)) } : one))
    const finish = () => {
        // A double press is two presses too; points on top of the one before them are dropped.
        const kept = drawn.filter((point, at) => at === 0 || !same(point, drawn[at - 1]))
        if (draw !== undefined && kept.length >= (draw === 'region' ? 3 : 2)) onDrawn?.(kept)
        setDrawn([])
    }

    const onHandleKey = (event: KeyboardEvent<HTMLButtonElement>, zone: PictureZone, index: number) => {
        const move = ARROWS[event.key] as PicturePoint | undefined
        if (move === undefined || onZonesChange === undefined) return
        event.preventDefault()
        onZonesChange(moved(zone.id, index, nudged(zone.points[index], move, event.shiftKey)))
    }
    const onDrawKey = (event: KeyboardEvent<HTMLDivElement>) => {
        const move = ARROWS[event.key] as PicturePoint | undefined
        if (move !== undefined) {
            const next = nudged(cursor, move, event.shiftKey)
            setCursor(next)
            setSaid(words.cursor(Math.round(next[0] * 100), Math.round(next[1] * 100)))
        } else if (event.key === 'Enter') {
            // Enter where the last point stands finishes, as a double press does; elsewhere it places a point.
            const last = drawn.at(-1)
            if (last !== undefined && same(last, cursor)) finish()
            else {
                setDrawn([...drawn, cursor])
                setSaid(words.placed(drawn.length + 1))
            }
        } else if (event.key === 'Escape') {
            setDrawn([])
            onDrawCancel?.()
        } else return
        event.preventDefault()
    }

    return (
        <div
            ref={layer}
            role="group"
            aria-label={words.zones}
            data-slot="picture-zones"
            className={cn('pointer-events-none absolute inset-0', className)}
        >
            <svg aria-hidden viewBox="0 0 1 1" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
                {zones.map((zone) => {
                    const color = TONE[zone.tone ?? 'primary']
                    const points = zone.points.map(([x, y]) => `${String(x)},${String(y)}`).join(' ')
                    const isSelected = zone.id === selected
                    const shared = {
                        points,
                        stroke: color,
                        strokeWidth: isSelected ? 3 : 2,
                        strokeLinejoin: 'round' as const,
                        strokeLinecap: 'round' as const,
                        vectorEffect: 'non-scaling-stroke' as const,
                        className: cn(onSelect !== undefined && draw === undefined && 'pointer-events-auto cursor-pointer'),
                        onClick:
                            onSelect === undefined || draw !== undefined ? undefined : () => onSelect(isSelected ? undefined : zone.id),
                    }
                    return zone.kind === 'region' ? (
                        <polygon key={zone.id} data-zone={zone.id} {...shared} fill={color} fillOpacity={isSelected ? 0.25 : 0.12} />
                    ) : (
                        <polyline
                            key={zone.id}
                            data-zone={zone.id}
                            {...shared}
                            fill="none"
                            strokeDasharray={isSelected ? undefined : '6 4'}
                        />
                    )
                })}
                {drawn.length > 0 && draw !== undefined && (
                    <polyline
                        points={drawn.map(([x, y]) => `${String(x)},${String(y)}`).join(' ')}
                        fill="none"
                        stroke={TONE.primary}
                        strokeWidth={2}
                        strokeDasharray="4 3"
                        vectorEffect="non-scaling-stroke"
                    />
                )}
            </svg>

            <div
                ref={list}
                role={listed ? 'listbox' : undefined}
                aria-label={listed ? words.zones : undefined}
                onKeyDown={listed ? onListKey : undefined}
                className="absolute inset-0"
            >
                {zones.map((zone) => {
                    const [x, y] = zone.points[0] ?? [0, 0]
                    return (
                        <span
                            key={zone.id}
                            data-slot="zone-name"
                            data-zone-id={zone.id}
                            {...(listed
                                ? {
                                      role: 'option',
                                      'aria-selected': zone.id === selected,
                                      tabIndex: zone === current ? 0 : -1,
                                      onClick: () => pick(zone),
                                      onFocus: () => setFocused(zone.id),
                                  }
                                : {})}
                            className={cn(
                                'absolute -translate-y-full rounded-mini bg-terminal/80 px-1 text-2xs font-medium whitespace-nowrap text-terminal-foreground outline-none',
                                listed && 'pointer-events-auto cursor-pointer focus-visible:ring-focus focus-visible:ring-ring',
                            )}
                            style={{ left: `${String(x * 100)}%`, top: `calc(${String(y * 100)}% - 0.25rem)` }}
                        >
                            {zone.name}
                        </span>
                    )
                })}
            </div>

            {onZonesChange !== undefined &&
                draw === undefined &&
                zones
                    .filter((zone) => zone.id === selected)
                    .flatMap((zone) =>
                        zone.points.map(([x, y], index) => (
                            <button
                                key={`${zone.id}-${String(index)}`}
                                type="button"
                                data-slot="zone-handle"
                                aria-label={words.point(zone.name, index + 1)}
                                onKeyDown={(event) => onHandleKey(event, zone, index)}
                                onPointerDown={(event) => {
                                    event.stopPropagation()
                                    event.currentTarget.setPointerCapture(event.pointerId)
                                    dragging.current = { zone: zone.id, index }
                                }}
                                onPointerMove={(event: PointerEvent<HTMLButtonElement>) => {
                                    const held = dragging.current
                                    if (held !== null && held.zone === zone.id && held.index === index)
                                        onZonesChange(moved(zone.id, index, pointAt(event)))
                                }}
                                onPointerUp={(event) => {
                                    event.stopPropagation()
                                    dragging.current = null
                                }}
                                onClick={(event) => event.stopPropagation()}
                                className={cn(
                                    'pointer-events-auto absolute size-3 -translate-1/2 cursor-move touch-none rounded-full border-2 border-terminal bg-terminal-foreground outline-none focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid',
                                    FINGER_AREA,
                                )}
                                style={{ left: `${String(x * 100)}%`, top: `${String(y * 100)}%` }}
                            />
                        )),
                    )}

            {draw !== undefined && (
                <div
                    role="application"
                    aria-label={words.drawing}
                    tabIndex={0}
                    data-slot="zone-draw"
                    aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown Shift+ArrowLeft Shift+ArrowRight Shift+ArrowUp Shift+ArrowDown Enter Escape"
                    onPointerUp={(event) => {
                        event.stopPropagation()
                        const point = pointAt(event)
                        setDrawn((points) => [...points, point])
                        setCursor(point)
                    }}
                    onDoubleClick={(event) => {
                        event.stopPropagation()
                        finish()
                    }}
                    onKeyDown={onDrawKey}
                    className="pointer-events-auto absolute inset-0 cursor-crosshair outline-none focus-visible:outline-focus focus-visible:outline-offset-focus-inset focus-visible:outline-ring focus-visible:outline-solid"
                >
                    <span className="absolute start-2 bottom-2 rounded-mini bg-terminal/80 px-1.5 py-0.5 text-2xs text-terminal-foreground">
                        {words.drawing}
                    </span>
                    {drawn.map(([x, y], index) => (
                        <span
                            key={index}
                            aria-hidden
                            className="absolute size-2 -translate-1/2 rounded-full bg-primary"
                            style={{ left: `${String(x * 100)}%`, top: `${String(y * 100)}%` }}
                        />
                    ))}
                    <span
                        aria-hidden
                        data-slot="zone-cursor"
                        className="absolute size-4 -translate-1/2 rounded-full border-2 border-primary ring-2 ring-terminal"
                        style={{ left: `${String(cursor[0] * 100)}%`, top: `${String(cursor[1] * 100)}%` }}
                    />
                    <span aria-live="polite" className="sr-only">
                        {said}
                    </span>
                </div>
            )}
        </div>
    )
}

/** A point moved a step that way, five with Shift, held inside the picture. */
function nudged([x, y]: PicturePoint, [across, down]: PicturePoint, far: boolean): PicturePoint {
    const step = far ? NUDGE * 5 : NUDGE
    return [clamp(x + across * step), clamp(y + down * step)]
}

/** Whether two points are one, as a double press puts two. */
function same(a: PicturePoint, b: PicturePoint): boolean {
    return Math.hypot(a[0] - b[0], a[1] - b[1]) <= SAME
}

function clamp(value: number): number {
    return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0
}

'use client'

import { useState, useSyncExternalStore, type KeyboardEvent } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { useWords } from '@winterop-com/sokkel-ui/lib/words'

import { AXIS_GIZMO_PART, VIEW_DIRECTIONS, gizmoEnds, lookOrientation, type Orientation, type SceneView } from './AxisGizmo.shared'
import { useScene } from './context'

export {
    AXIS_GIZMO_PART,
    AXIS_GIZMO_WORDS,
    AXIS_VIEWS,
    SCENE_VIEWS,
    VIEW_DIRECTIONS,
    gizmoEnds,
    lookOrientation,
    viewOf,
} from './AxisGizmo.shared'
export type { GizmoEnd, Orientation, SceneView } from './AxisGizmo.shared'

export interface AxisGizmoWords {
    label: string
    persp: string
    top: string
    bottom: string
    front: string
    back: string
    right: string
    left: string
}

/** The face's radius in its own units, and how far out the ends stand. */
const FACE = 35
const REACH = 26

const INK: Record<'x' | 'y' | 'z', { fill: string; stroke: string }> = {
    x: { fill: 'fill-axis-x', stroke: 'stroke-axis-x' },
    y: { fill: 'fill-axis-y', stroke: 'stroke-axis-y' },
    z: { fill: 'fill-axis-z', stroke: 'stroke-axis-z' },
}

const noSource = () => () => {}

export interface AxisGizmoProps {
    /** The view with its name below the gizmo. In a `SceneCanvas`, the default is the view of the canvas. */
    view?: SceneView
    defaultView?: SceneView
    /** Called with the view of an axis on a press. */
    onViewChange?: (view: SceneView) => void
    /**
     * The turn of the camera, `[x, y, z, w]`, which turns the axes. In a `SceneCanvas`, the default is that
     * of the camera of the canvas. In other places, it is the turn of `view`.
     */
    orientation?: Orientation
    /** Hides the name of the view below the gizmo. */
    hideLabel?: boolean
    size?: 'sm' | 'md'
    className?: string
    words?: Partial<AxisGizmoWords>
}

/**
 * The axes of a 3D viewport, turned as its camera. X, Y and Z are in their axis colors with their letters, on
 * a round face. The opposite ends are faint, and the nearer ends cover the farther ends.
 *
 * A press on an end, or Enter or Space on it, turns the view to that axis (Right, Left, Top, Bottom, Front,
 * Back). The name of the view is below the gizmo, and is Perspective while the camera is not on an axis.
 *
 * In a `SceneCanvas`, the gizmo follows the camera of the canvas and turns it. In other places, it controls
 * the view itself and starts with `defaultView` (persp), or follows `view`.
 */
export function AxisGizmo({
    view,
    defaultView = 'persp',
    onViewChange,
    orientation,
    hideLabel = false,
    size = 'md',
    className,
    words: given,
}: AxisGizmoProps) {
    const words = useWords(AXIS_GIZMO_PART, given)
    const scene = useScene()
    const [own, setOwn] = useState(defaultView)
    const shown = view ?? (scene === null ? own : scene.view)
    const camera = useSyncExternalStore(
        scene?.orientation.subscribe ?? noSource,
        () => scene?.orientation.get(),
        () => undefined,
    )
    const turn = orientation ?? camera ?? lookOrientation(VIEW_DIRECTIONS[shown])
    const ends = gizmoEnds(turn, REACH)
    const look = (next: SceneView) => {
        if (view === undefined) {
            if (scene === null) setOwn(next)
            else scene.setView(next)
        }
        onViewChange?.(next)
    }
    const onKey = (event: KeyboardEvent, next: SceneView) => {
        if (event.key !== 'Enter' && event.key !== ' ') return
        event.preventDefault()
        look(next)
    }
    return (
        <div className={cn('flex flex-col items-center gap-1', className)}>
            <svg
                role="group"
                aria-label={words.label}
                viewBox={`${-FACE - 2} ${-FACE - 2} ${(FACE + 2) * 2} ${(FACE + 2) * 2}`}
                className={cn('shrink-0 overflow-visible', size === 'sm' ? 'size-14' : 'size-18')}
            >
                <circle r={FACE} className="fill-popover/70 stroke-border" />
                {ends.map((end) => {
                    const ink = INK[end.axis]
                    const name = words[end.view]
                    const press = {
                        role: 'button',
                        tabIndex: 0,
                        'aria-label': name,
                        'data-view': end.view,
                        className:
                            'cursor-pointer outline-none focus-visible:outline-focus focus-visible:outline-ring focus-visible:outline-solid',
                        onClick: () => look(end.view),
                        onKeyDown: (event: KeyboardEvent) => onKey(event, end.view),
                    }
                    if (end.sign === -1)
                        return (
                            <g key={end.view} {...press}>
                                <circle cx={end.x} cy={end.y} r={5} className={cn(ink.fill, 'opacity-40 hover:opacity-70')} />
                            </g>
                        )
                    return (
                        <g key={end.view}>
                            <line x1={0} y1={0} x2={end.x * 0.72} y2={end.y * 0.72} strokeWidth={2} className={ink.stroke} />
                            <g {...press}>
                                <circle
                                    cx={end.x}
                                    cy={end.y}
                                    r={7.5}
                                    className={cn(ink.fill, 'stroke-popover hover:brightness-110')}
                                    strokeWidth={1}
                                />
                                <text
                                    x={end.x}
                                    y={end.y}
                                    dy="0.35em"
                                    textAnchor="middle"
                                    className="pointer-events-none fill-on-fill text-2xs font-semibold select-none"
                                >
                                    {end.axis.toUpperCase()}
                                </text>
                            </g>
                        </g>
                    )
                })}
            </svg>
            {!hideLabel && (
                <span
                    className="rounded-mini border border-border bg-popover/90 px-1.5 text-2xs leading-4 whitespace-nowrap text-muted-foreground"
                    aria-live="polite"
                >
                    {words[shown]}
                </span>
            )}
        </div>
    )
}

'use client'

import { useEffect, useImperativeHandle, useRef, useState, type KeyboardEvent, type ReactNode, type Ref } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { useWords } from '@winterop-com/sokkel-ui/lib/words'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { Spinner } from '@winterop-com/sokkel-ui/primitives/spinner'

import type { Orientation, SceneView } from './AxisGizmo.shared'
import { SceneContext, useHeld, type OrientationSource, type SceneState } from './context'
import type { SceneEngine } from './engine'
import { SCENE_CANVAS_PART, cycleObject, cycleStep, loadEngine, webglAvailable, type Engine } from './SceneCanvas.shared'
import type { TransformSpaceValue } from './TransformSpace.shared'
import { toolOfKey, type SceneTool } from './TransformTools.shared'

export {
    CLICK_SLOP,
    SCENE_CANVAS_PART,
    SCENE_CANVAS_WORDS,
    SNAP_STEPS,
    cycleObject,
    cycleStep,
    loadSceneEngine,
    sameTransform,
} from './SceneCanvas.shared'
export type { SceneView } from './AxisGizmo.shared'
export type { TransformSpaceValue } from './TransformSpace.shared'
export type { SceneTool } from './TransformTools.shared'

export interface SceneCanvasWords {
    label: string
    loading: string
    unavailable: string
    failed: string
    retry: string
}

export type Vector3Tuple = readonly [number, number, number]

/** What a shape is: a primitive at unit size, a mesh the app gives, or a group of shapes. */
export type SceneShapeKind = 'box' | 'sphere' | 'cylinder' | 'cone' | 'plane' | 'torus' | 'mesh' | 'group'

/** A mesh's triangles: its corners' positions three numbers each, and the corners of each triangle by index, or in order without. */
export interface SceneMesh {
    positions: readonly number[]
    indices?: readonly number[]
}

/** One shape: its kind, where it stands in its parent, and its color. */
export interface SceneShape {
    /**
     * A primitive at unit size (a box of 1, a sphere, a cylinder and a cone half a unit round and one
     * high, a plane of 1 lying flat, a torus), which `scale` sizes; `mesh`, drawn from `mesh`; or
     * `group`, drawn from `children`.
     */
    kind: SceneShapeKind
    /** Where it stands; at the origin by default. */
    position?: Vector3Tuple
    /** How it is turned about X, Y and Z, in that order, in degrees. */
    rotation?: Vector3Tuple
    /** How large it is along each axis; 1 by default. */
    scale?: Vector3Tuple
    /** Any CSS color, a token's `var()` included; the muted foreground by default. */
    color?: string
    /** The triangles of a `mesh`. */
    mesh?: SceneMesh
    /** The shapes of a `group`, standing in it. */
    children?: readonly SceneShape[]
}

/** One object of the app's scene: a shape with an id, which picking, selecting and the handles name it by. */
export interface SceneObject extends SceneShape {
    id: string
    name: string
}

/** Where an object stands, how it is turned (degrees) and how large it is. */
export interface SceneTransform {
    position: Vector3Tuple
    rotation: Vector3Tuple
    scale: Vector3Tuple
}

/** Where the camera starts: its position, the point it looks at and its vertical field of view in degrees. */
export interface SceneCamera {
    position: Vector3Tuple
    target: Vector3Tuple
    fov?: number
}

/** The steps the handles snap to: units for move, degrees for rotate and a share for scale. */
export interface SceneSnap {
    move?: number
    rotate?: number
    scale?: number
}

/** What an app can ask of a canvas. */
export interface SceneCanvasHandle {
    /** Brings the selected object, or the whole scene, into view: what F does. */
    frame: () => void
}

export interface SceneCanvasProps {
    /** The scene, as the app holds it. The canvas keeps its own drawing in step with it by id. */
    objects: readonly SceneObject[]
    /** The id of the selected object, or null. */
    selected?: string | null
    defaultSelected?: string | null
    /** Hears a click or an arrow key pick an object (its id), a click on nothing (null), and Esc drop the selection. */
    onSelectedChange?: (selected: string | null) => void
    /**
     * Hears Enter on the selected object, with its id: where an app hands it to its inspector, moving
     * focus to the fields that edit its transform, since the viewport's handles take no keys.
     */
    onInspect?: (id: string) => void
    /** What a press does: select, or move, rotate or scale with handles; rect draws no handles. */
    tool?: SceneTool
    defaultTool?: SceneTool
    /** Hears Q, W, E or R pick a tool, and a `TransformTools` inside pick one. */
    onToolChange?: (tool: SceneTool) => void
    /** The axes the handles use: the world's or the object's own. */
    space?: TransformSpaceValue
    defaultSpace?: TransformSpaceValue
    onSpaceChange?: (space: TransformSpaceValue) => void
    /** The view: persp, or down an axis. Setting an axis's view turns the camera to it. */
    view?: SceneView
    defaultView?: SceneView
    /** Hears an `AxisGizmo` inside look down an axis, and a person turning the camera off it (persp). */
    onViewChange?: (view: SceneView) => void
    /** Where the camera starts, read when the canvas starts. */
    defaultCamera?: SceneCamera
    /** Snaps the handles to `snapSteps`. */
    snap?: boolean
    snapSteps?: SceneSnap
    /** Hears an object moved by a handle, on every frame of the drag. */
    onTransformChange?: (id: string, transform: SceneTransform) => void
    /** Hears a drag end that changed its object, once: where undo and saving attach. */
    onTransformCommit?: (id: string, transform: SceneTransform) => void
    /** Draws every frame, calling `onFrame` before each, rather than only when something changed. */
    playing?: boolean
    /** Hears each frame while playing, with the seconds since the one before. */
    onFrame?: (seconds: number) => void
    /** Draws the ground grid and the X and Z axes on it; on by default. */
    grid?: boolean
    ref?: Ref<SceneCanvasHandle>
    /** The bars over the viewport, each a `ViewportOverlay`. */
    children?: ReactNode
    className?: string
    words?: Partial<SceneCanvasWords>
}

function orientationSource(): OrientationSource & { set: (orientation: Orientation) => void } {
    let current: Orientation | undefined
    const listeners = new Set<() => void>()
    return {
        get: () => current,
        set: (orientation) => {
            current = orientation
            for (const listener of listeners) listener()
        },
        subscribe: (listener) => {
            listeners.add(listener)
            return () => listeners.delete(listener)
        },
    }
}

/**
 * A 3D viewport drawn by three.js: the app's `objects` on a ground grid, in the theme's colors (the
 * canvas ground, the grid in the strong border, the X and Z axes and the handles in the axis colors,
 * the selection's box in primary), which follow a change of theme or scheme.
 *
 * A click picks the object under the pointer and a click on nothing clears the selection
 * (`selected`); a press on a handle goes to the handle. With the move, rotate or scale `tool` the
 * selected object wears three.js's handles, in world or local `space`, snapping with `snap`; a drag
 * calls `onTransformChange` on every frame and `onTransformCommit` once at its end. Dragging the
 * ground turns the camera, a right drag pans and the wheel zooms; the camera holds still while a
 * handle is dragged. With focus, Q, W, E and R pick the tool, F frames the selection and Esc drops it.
 *
 * From the keyboard, Tab reaches the viewport and the arrows pick the objects in turn, in the order
 * of `objects` (the hierarchy's), wrapping at the ends, each picked object's name said politely;
 * Enter hands the selected object to `onInspect`, where an app's inspector edits its transform in
 * fields that take keys. The handles stay pointer only.
 *
 * It draws only when something changes, and every frame while `playing`. three.js loads the first
 * time a canvas is drawn (`loadSceneEngine` fetches it ahead), so a page without a scene never fetches
 * it. Where the browser has no WebGL the canvas says so in place of the scene, and never throws.
 * Bars inside it (`ViewportOverlay` with `TransformTools`, `TransformSpace` or `AxisGizmo`) follow
 * its tool, space, view and camera when given no value of their own.
 */
export function SceneCanvas({
    objects,
    selected: selectedProp,
    defaultSelected = null,
    onSelectedChange,
    onInspect,
    tool: toolProp,
    defaultTool = 'move',
    onToolChange,
    space: spaceProp,
    defaultSpace = 'world',
    onSpaceChange,
    view: viewProp,
    defaultView = 'persp',
    onViewChange,
    defaultCamera,
    snap = false,
    snapSteps,
    onTransformChange,
    onTransformCommit,
    playing = false,
    onFrame,
    grid = true,
    ref,
    children,
    className,
    words: given,
}: SceneCanvasProps) {
    const words = useWords(SCENE_CANVAS_PART, given)
    const host = useRef<HTMLDivElement>(null)
    const canvas = useRef<HTMLCanvasElement>(null)
    const [supported] = useState(webglAvailable)
    const [engine, setEngine] = useState<Engine | 'failed' | undefined>(undefined)
    const [scene, setScene] = useState<SceneEngine | null>(null)
    const [broken, setBroken] = useState(false)
    const [orientation] = useState(orientationSource)

    const [selected, setSelected] = useHeld(selectedProp, defaultSelected, onSelectedChange)
    const [tool, setTool] = useHeld(toolProp, defaultTool, onToolChange)
    const [space, setSpace] = useHeld(spaceProp, defaultSpace, onSpaceChange)
    const [view, setView] = useHeld(viewProp, defaultView, onViewChange)

    // The engine is made once and calls the latest handlers through here.
    const heard = useRef({ setSelected, setView, onTransformChange, onTransformCommit, onFrame })
    useEffect(() => {
        heard.current = { setSelected, setView, onTransformChange, onTransformCommit, onFrame }
    })
    const camera = useRef(defaultCamera)

    useEffect(() => {
        if (!supported || engine !== undefined) return
        let live = true
        loadEngine().then(
            (module) => {
                if (live) setEngine(module)
            },
            (reason: unknown) => {
                console.error('The 3D engine could not be loaded.', reason)
                if (live) setEngine('failed')
            },
        )
        return () => {
            live = false
        }
    }, [supported, engine])

    useEffect(() => {
        if (engine === undefined || engine === 'failed' || host.current === null || canvas.current === null) return
        let made: SceneEngine
        try {
            made = engine.createScene(
                canvas.current,
                host.current,
                {
                    select: (id) => heard.current.setSelected(id),
                    transform: (id, transform) => heard.current.onTransformChange?.(id, transform),
                    commit: (id, transform) => heard.current.onTransformCommit?.(id, transform),
                    view: (next) => heard.current.setView(next),
                    orientation: (next) => orientation.set(next),
                    frame: (seconds) => heard.current.onFrame?.(seconds),
                },
                camera.current,
            )
        } catch (reason) {
            console.error('The 3D view could not start.', reason)
            setBroken(true)
            return
        }
        setScene(made)
        return () => {
            made.dispose()
            setScene(null)
        }
    }, [engine, orientation])

    useEffect(() => scene?.setObjects(objects), [scene, objects])
    useEffect(() => scene?.setSelected(selected), [scene, selected])
    useEffect(() => scene?.setTool(tool), [scene, tool])
    useEffect(() => scene?.setSpace(space), [scene, space])
    useEffect(() => scene?.setSnap(snap, snapSteps), [scene, snap, snapSteps])
    useEffect(() => scene?.setGrid(grid), [scene, grid])
    useEffect(() => scene?.setView(view), [scene, view])
    useEffect(() => scene?.setPlaying(playing), [scene, playing])

    useImperativeHandle(ref, () => ({ frame: () => scene?.frame() }), [scene])

    const [said, setSaid] = useState('')
    const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        if (event.target !== event.currentTarget || event.metaKey || event.ctrlKey || event.altKey) return
        const step = cycleStep(event.key)
        const picked = toolOfKey(event.key)
        if (picked !== undefined) setTool(picked)
        else if (step !== 0) {
            const next = cycleObject(objects, selected, step)
            if (next === undefined) return
            setSelected(next.id)
            setSaid(next.name)
        } else if (event.key === 'Enter') {
            if (selected === null || onInspect === undefined || !objects.some((object) => object.id === selected)) return
            onInspect(selected)
        } else if (event.key === 'f' || event.key === 'F') scene?.frame()
        else if (event.key === 'Escape') setSelected(null)
        else return
        event.preventDefault()
    }

    const state: SceneState = { tool, setTool, space, setSpace, view, setView, orientation }
    const failed = !supported || engine === 'failed' || broken
    const loading = supported && !failed && scene === null

    return (
        <SceneContext.Provider value={state}>
            <div
                ref={host}
                role="application"
                aria-label={words.label}
                tabIndex={0}
                onKeyDown={onKeyDown}
                onPointerDown={() => host.current?.focus({ preventScroll: true })}
                className={cn(
                    // The focus ring is drawn on a layer over the canvas, inside the box: the canvas covers an outline of
                    // the box's own, and one outside it is cut by any container that clips the viewport.
                    'relative isolate h-full min-h-0 w-full min-w-0 overflow-hidden bg-canvas outline-none after:pointer-events-none after:absolute after:inset-0 after:z-10 focus-visible:after:outline-focus focus-visible:after:outline-offset-focus-inset focus-visible:after:outline-ring focus-visible:after:outline-solid',
                    className,
                )}
            >
                <canvas ref={canvas} className={cn('absolute inset-0 block size-full touch-none', failed && 'hidden')} />
                {loading && <Spinner aria-label={words.loading} className="absolute inset-0 m-auto text-muted-foreground" />}
                {failed && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-sm text-muted-foreground">
                        <p>{!supported || broken ? words.unavailable : words.failed}</p>
                        {supported && !broken && (
                            <Button variant="outline" size="sm" onClick={() => setEngine(undefined)}>
                                {words.retry}
                            </Button>
                        )}
                    </div>
                )}
                {!failed && <div className="pointer-events-none absolute inset-0">{children}</div>}
                <span aria-live="polite" className="sr-only">
                    {said}
                </span>
            </div>
        </SceneContext.Provider>
    )
}

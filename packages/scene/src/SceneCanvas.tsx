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

/** The kind of a shape: a primitive with unit size, a mesh from the app, or a group of shapes. */
export type SceneShapeKind = 'box' | 'sphere' | 'cylinder' | 'cone' | 'plane' | 'torus' | 'mesh' | 'group'

/**
 * The triangles of a mesh. `positions` has three numbers for each corner. `indices` has the corners of each
 * triangle. Without it, the corners are in the order of the triangles.
 */
export interface SceneMesh {
    positions: readonly number[]
    indices?: readonly number[]
}

/** One shape: its kind, its position in its parent, and its color. */
export interface SceneShape {
    /**
     * A primitive with unit size, which `scale` changes. The primitives are a box of 1, a sphere, a cylinder,
     * a cone, a flat plane of 1, and a torus. The sphere, the cylinder and the cone have a radius of half a
     * unit, and the cylinder and the cone have a height of one.
     *
     * `mesh` draws the triangles in `mesh`, and `group` draws the shapes in `children`.
     */
    kind: SceneShapeKind
    /** The position. The default is the origin. */
    position?: Vector3Tuple
    /** The rotation about X, Y and Z, in that order, in degrees. */
    rotation?: Vector3Tuple
    /** The size along each axis. The default is 1. */
    scale?: Vector3Tuple
    /** Any CSS color, which can be the `var()` of a token. The default is the muted foreground. */
    color?: string
    /** The triangles of a `mesh`. */
    mesh?: SceneMesh
    /** The shapes of a `group`. Their positions are relative to the group. */
    children?: readonly SceneShape[]
}

/** One object in the scene of the app: a shape with an id. The selection and the handles use the id. */
export interface SceneObject extends SceneShape {
    id: string
    name: string
}

/** The position, the rotation (in degrees) and the size of an object. */
export interface SceneTransform {
    position: Vector3Tuple
    rotation: Vector3Tuple
    scale: Vector3Tuple
}

/** The camera at the start: its position, the point that it looks at, and its vertical field of view in degrees. */
export interface SceneCamera {
    position: Vector3Tuple
    target: Vector3Tuple
    fov?: number
}

/** The steps of the handles: units for move, degrees for rotate, and a share for scale. */
export interface SceneSnap {
    move?: number
    rotate?: number
    scale?: number
}

/** The functions of a canvas for the app. */
export interface SceneCanvasHandle {
    /** Moves the camera so that the selected object, or the full scene, is in view. The F key does the same. */
    frame: () => void
}

export interface SceneCanvasProps {
    /** The scene from the app. The canvas updates its own drawing to match it, by id. */
    objects: readonly SceneObject[]
    /** The id of the selected object, or null. */
    selected?: string | null
    defaultSelected?: string | null
    /**
     * Called with the id of an object when a click or an arrow key selects it. Called with null on a click on
     * nothing, and when Esc clears the selection.
     */
    onSelectedChange?: (selected: string | null) => void
    /**
     * Called with the id of the selected object on Enter. The handles of the viewport do not react to keys.
     * Thus the app can move the focus to the fields of its inspector that edit the transform.
     */
    onInspect?: (id: string) => void
    /** The action of a press: select, or move, rotate or scale with handles. `rect` draws no handles. */
    tool?: SceneTool
    defaultTool?: SceneTool
    /** Called when the Q, W, E or R key, or a `TransformTools` in the canvas, chooses a tool. */
    onToolChange?: (tool: SceneTool) => void
    /** The axes of the handles: those of the world or those of the object. */
    space?: TransformSpaceValue
    defaultSpace?: TransformSpaceValue
    onSpaceChange?: (space: TransformSpaceValue) => void
    /** The view: perspective, or along an axis. A new axis view turns the camera to it. */
    view?: SceneView
    defaultView?: SceneView
    /**
     * Called when an `AxisGizmo` in the canvas turns the view to an axis, and with persp when the user turns
     * the camera away from it.
     */
    onViewChange?: (view: SceneView) => void
    /** The camera at the start. The canvas reads it only when it starts. */
    defaultCamera?: SceneCamera
    /** Makes the handles move in the steps of `snapSteps`. */
    snap?: boolean
    snapSteps?: SceneSnap
    /** Called on every frame of a drag when a handle moves an object. */
    onTransformChange?: (id: string, transform: SceneTransform) => void
    /** Called one time at the end of a drag that changed its object. Use it for undo and to save. */
    onTransformCommit?: (id: string, transform: SceneTransform) => void
    /** Draws every frame, and calls `onFrame` before each. By default, the canvas draws only when something changes. */
    playing?: boolean
    /** Called for each frame while `playing`, with the seconds since the frame before. */
    onFrame?: (seconds: number) => void
    /** Shows the ground grid with the X and Z axes. The default is on. */
    grid?: boolean
    ref?: Ref<SceneCanvasHandle>
    /** The bars on top of the viewport, each in a `ViewportOverlay`. */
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
 * A 3D viewport that three.js draws, with the app's `objects` on a ground grid. The colors come from the
 * theme, and follow a change of theme or color scheme. The background is that of a canvas, and the grid is in
 * the strong border color. The X and Z axes and the handles are in the axis colors, and the box of the
 * selection is in primary.
 *
 * **Pointer.** A click selects the object below the pointer, and a click on nothing clears the selection
 * (`selected`). A press on a handle uses the handle. A drag of the background turns the camera, a drag with
 * the right button pans, and the wheel zooms. The camera does not move during a drag of a handle.
 *
 * **Handles.** With the move, rotate or scale `tool`, the selected object has the handles of three.js, in
 * world or local `space`. With `snap`, they move in steps. A drag calls `onTransformChange` on every frame,
 * and `onTransformCommit` one time at its end. The handles work only with the pointer.
 *
 * **Keyboard.** Tab moves the focus to the viewport. The arrow keys select the objects one by one, in the
 * order of `objects`, and continue at the other end of the list. A screen reader announces the name of each
 * selected object. Enter calls `onInspect` with the selected object, so that the app's inspector can edit its
 * transform in fields. Q, W, E and R choose the tool, F frames the selection, and Esc clears it.
 *
 * **Load.** The canvas draws only when something changes, and on every frame while `playing`. The three.js
 * library loads with the first canvas, so a page without a scene never loads it. `loadSceneEngine` loads it
 * earlier. In a browser without WebGL, the canvas shows a message in place of the scene, and never throws.
 *
 * **Bars.** A `ViewportOverlay` in the canvas can contain `TransformTools`, `TransformSpace` or `AxisGizmo`.
 * Without a value of their own, these follow the tool, space, view and camera of the canvas.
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

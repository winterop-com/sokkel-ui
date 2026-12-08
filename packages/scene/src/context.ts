'use client'

import { createContext, useCallback, useContext, useRef, useState } from 'react'

import type { Orientation, SceneView } from './AxisGizmo.shared'
import type { TransformSpaceValue } from './TransformSpace.shared'
import type { SceneTool } from './TransformTools.shared'

/** The camera's turn as it moves, read by the gizmo without drawing the canvas's React tree again; undefined until the scene has drawn. */
export interface OrientationSource {
    get: () => Orientation | undefined
    subscribe: (listener: () => void) => () => void
}

/** What a `SceneCanvas` shares with the bars over it, so a bar left without a value follows the canvas. */
export interface SceneState {
    tool: SceneTool
    setTool: (tool: SceneTool) => void
    space: TransformSpaceValue
    setSpace: (space: TransformSpaceValue) => void
    view: SceneView
    setView: (view: SceneView) => void
    orientation: OrientationSource
}

export const SceneContext = createContext<SceneState | null>(null)

/** The canvas a bar stands over, or null outside one. */
export function useScene(): SceneState | null {
    return useContext(SceneContext)
}

/**
 * A state a part holds itself from `initial`, or follows from `value` when that is given, with
 * `onChange` hearing every change, whoever made it.
 */
export function useHeld<T>(value: T | undefined, initial: T, onChange: ((next: T) => void) | undefined): [T, (next: T) => void] {
    const [own, setOwn] = useState(initial)
    const held = value === undefined ? own : value
    const latest = useRef({ held, onChange })
    latest.current = { held, onChange }
    const set = useCallback((next: T) => {
        if (Object.is(next, latest.current.held)) return
        setOwn(next)
        latest.current.onChange?.(next)
    }, [])
    return [held, set]
}

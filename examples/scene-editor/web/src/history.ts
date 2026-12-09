/**
 * Undo and redo over the scene's objects: each change keeps the objects before it, and changes
 * made in quick turn under one `merge` key (a field typed into, a value scrubbed) are one step.
 */

import { useCallback, useRef, useState } from 'react'

import type { Thing } from './model'

/** How many steps back undo reaches. */
const DEPTH = 200

/** How long after a change another under the same key joins it, in milliseconds. */
const JOIN = 1200

interface History {
    past: Thing[][]
    present: Thing[]
    future: Thing[][]
}

export interface SceneHistory {
    things: Thing[]
    /** Makes a change: the next objects, or what a function makes of the present ones (undefined for no change). */
    apply: (change: Thing[] | ((things: Thing[]) => Thing[] | undefined), merge?: string) => void
    undo: () => void
    redo: () => void
    canUndo: boolean
    canRedo: boolean
}

export function useSceneHistory(initial: Thing[]): SceneHistory {
    const [history, setHistory] = useState<History>({ past: [], present: initial, future: [] })
    const last = useRef<{ key: string; at: number } | undefined>(undefined)

    const apply = useCallback((change: Thing[] | ((things: Thing[]) => Thing[] | undefined), merge?: string) => {
        const now = Date.now()
        const joins = merge !== undefined && last.current?.key === merge && now - last.current.at < JOIN
        last.current = merge === undefined ? undefined : { key: merge, at: now }
        setHistory((current) => {
            const next = typeof change === 'function' ? change(current.present) : change
            if (next === undefined || next === current.present) return current
            if (joins) return { ...current, present: next, future: [] }
            return { past: [...current.past, current.present].slice(-DEPTH), present: next, future: [] }
        })
    }, [])

    const undo = useCallback(() => {
        last.current = undefined
        setHistory((current) => {
            const previous = current.past.at(-1)
            if (previous === undefined) return current
            return { past: current.past.slice(0, -1), present: previous, future: [current.present, ...current.future] }
        })
    }, [])

    const redo = useCallback(() => {
        last.current = undefined
        setHistory((current) => {
            const [next, ...rest] = current.future
            if (next === undefined) return current
            return { past: [...current.past, current.present], present: next, future: rest }
        })
    }, [])

    return {
        things: history.present,
        apply,
        undo,
        redo,
        canUndo: history.past.length > 0,
        canRedo: history.future.length > 0,
    }
}

/** The objects with the one under `id` changed by `patch`. */
export const patchThing = (things: Thing[], id: string, patch: Partial<Thing>): Thing[] =>
    things.map((thing) => (thing.id === id ? { ...thing, ...patch } : thing))

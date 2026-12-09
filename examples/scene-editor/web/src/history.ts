/**
 * Undo and redo over the scene's objects and its scripts' sources, in one history: each change keeps
 * what was there before it, and changes made in quick turn under one `merge` key (a field typed into,
 * a value scrubbed, a script typed in) are one step.
 */

import { useCallback, useRef, useState } from 'react'

import type { Thing } from './model'

/** How many steps back undo reaches. */
const DEPTH = 200

/** How long after a change another under the same key joins it, in milliseconds. */
const JOIN = 1200

/**
 * One step: the objects, and the source of each script changed so far by id. A script missing from
 * a step was not changed up to it, so it still had the source the first change found.
 */
export interface Snapshot {
    things: Thing[]
    sources: Readonly<Record<string, string>>
}

export interface History {
    past: Snapshot[]
    present: Snapshot
    future: Snapshot[]
}

/** The scripts whose source differs between two steps, with the source `to` gives them. */
export function changedSources(from: Snapshot, to: Snapshot): [string, string][] {
    return Object.entries(to.sources).filter(([id, source]) => from.sources[id] !== source)
}

/** A history with `next` as its present, joined to the step before when `joins`. */
function moveTo(current: History, next: Snapshot, joins: boolean): History {
    if (joins) return { ...current, present: next, future: [] }
    return { past: [...current.past, current.present].slice(-DEPTH), present: next, future: [] }
}

/** The history with a script's source changed from `before` to `after`, `before` kept for undo. */
export function withSource(current: History, id: string, before: string, after: string, joins: boolean): History {
    if ((current.present.sources[id] ?? before) === after) return current
    // The step before the first change to a script learns the source it had, so undo can put it back.
    const known = id in current.present.sources ? current : { ...current, present: withScript(current.present, id, before) }
    return moveTo(known, withScript(known.present, id, after), joins)
}

const withScript = (snapshot: Snapshot, id: string, source: string): Snapshot => ({
    ...snapshot,
    sources: { ...snapshot.sources, [id]: source },
})

export interface SceneHistory {
    things: Thing[]
    /** The source of each script a step has changed, newer than the kept script until it is saved. */
    sources: Readonly<Record<string, string>>
    /** Makes a change: the next objects, or what a function makes of the present ones (undefined for no change). */
    apply: (change: Thing[] | ((things: Thing[]) => Thing[] | undefined), merge?: string) => void
    /** Changes a script's source from `before` (what it holds now) to `after`, as one step of undo. */
    applySource: (id: string, before: string, after: string, merge?: string) => void
    undo: () => void
    redo: () => void
    canUndo: boolean
    canRedo: boolean
}

/**
 * The editor's history. `onSources` hears the scripts a step changes, from a change, an undo or a
 * redo, so the app saves them where the scripts are kept.
 */
export function useSceneHistory(initial: Thing[], onSources: (changed: [string, string][]) => void): SceneHistory {
    const state = useRef<History>({ past: [], present: { things: initial, sources: {} }, future: [] })
    const [history, setHistory] = useState(state.current)
    const last = useRef<{ key: string; at: number } | undefined>(undefined)
    const heard = useRef(onSources)
    heard.current = onSources

    const commit = useCallback((next: History) => {
        const before = state.current
        if (next === before) return
        state.current = next
        setHistory(next)
        const changed = changedSources(before.present, next.present)
        if (changed.length > 0) heard.current(changed)
    }, [])

    const joining = (merge: string | undefined) => {
        const now = Date.now()
        const joins = merge !== undefined && last.current?.key === merge && now - last.current.at < JOIN
        last.current = merge === undefined ? undefined : { key: merge, at: now }
        return joins
    }

    const apply = useCallback(
        (change: Thing[] | ((things: Thing[]) => Thing[] | undefined), merge?: string) => {
            const joins = joining(merge)
            const current = state.current
            const next = typeof change === 'function' ? change(current.present.things) : change
            if (next === undefined || next === current.present.things) return
            commit(moveTo(current, { ...current.present, things: next }, joins))
        },
        [commit],
    )

    const applySource = useCallback(
        (id: string, before: string, after: string, merge?: string) => {
            const joins = joining(merge)
            commit(withSource(state.current, id, before, after, joins))
        },
        [commit],
    )

    const undo = useCallback(() => {
        last.current = undefined
        const current = state.current
        const previous = current.past.at(-1)
        if (previous === undefined) return
        commit({ past: current.past.slice(0, -1), present: previous, future: [current.present, ...current.future] })
    }, [commit])

    const redo = useCallback(() => {
        last.current = undefined
        const current = state.current
        const [next, ...rest] = current.future
        if (next === undefined) return
        commit({ past: [...current.past, current.present], present: next, future: rest })
    }, [commit])

    return {
        things: history.present.things,
        sources: history.present.sources,
        apply,
        applySource,
        undo,
        redo,
        canUndo: history.past.length > 0,
        canRedo: history.future.length > 0,
    }
}

/** The objects with the one under `id` changed by `patch`. */
export const patchThing = (things: Thing[], id: string, patch: Partial<Thing>): Thing[] =>
    things.map((thing) => (thing.id === id ? { ...thing, ...patch } : thing))

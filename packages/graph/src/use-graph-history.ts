'use client'

import { useCallback, useEffect, useReducer, useRef, type RefObject } from 'react'
import { historyKey, historyStep } from './use-graph-history.shared'

export { historyKey, historyStep } from './use-graph-history.shared'

/** A value with its earlier values and the values that an undo removed. */
export interface HistoryState<T> {
    past: readonly T[]
    present: T
    future: readonly T[]
    /** The group of the last change. A change in the same group becomes part of it and adds no step. */
    group: string | null
    /**
     * The number of undos, redos and resets. Code that has a copy of the value can use it to know when to
     * read the value again.
     */
    revision: number
}

export type HistoryAction<T> =
    | { type: 'set'; update: T | ((current: T) => T); group: string; limit: number }
    | { type: 'undo' }
    | { type: 'redo' }
    | { type: 'reset'; value: T }

/** The result of `useGraphHistory`. */
export interface GraphHistory<T> {
    value: T
    /**
     * Changes the value as one step to undo. All changes in the same task, such as when the user removes some
     * chosen nodes, are one step. Changes in sequence with the same `merge` key, such as the keystrokes in
     * one field, are also one step.
     */
    set: (update: T | ((current: T) => T), options?: { merge?: string }) => void
    undo: () => void
    redo: () => void
    canUndo: boolean
    canRedo: boolean
    /** Starts again from `value`, with nothing to undo. */
    reset: (value: T) => void
    /** Changes on every undo, redo and reset. A form with this as its key shows the value that they restored. */
    revision: number
}

/** Whether a key press belongs to a field that keeps its own undo. */
function typing(target: EventTarget | null): boolean {
    return target instanceof HTMLElement && target.closest('input, textarea, select, [contenteditable="true"]') !== null
}

/** The keys of a press, as in a keyboard event. */
export interface HistoryKeyPress {
    key: string
    metaKey: boolean
    ctrlKey: boolean
    shiftKey: boolean
    altKey: boolean
}

/**
 * The undo and redo keys for a history that the app stores elsewhere, such as the text of a graph. Cmd or
 * Ctrl with Z calls `undo`. Cmd or Ctrl with Shift and Z, or Ctrl with Y, calls `redo`.
 *
 * The keys work on the full page, but not in a field, which has its own undo. With `scope`, they work only in
 * that element. Thus two editors on one page each undo their own changes. The keys are off while `enabled` is
 * false.
 */
export function useHistoryKeys(
    undo: () => void,
    redo: () => void,
    { enabled = true, scope }: { enabled?: boolean; scope?: RefObject<HTMLElement | null> } = {},
): void {
    const calls = useRef({ undo, redo })
    useEffect(() => {
        calls.current = { undo, redo }
    })
    useEffect(() => {
        if (!enabled) return
        const onKey = (event: KeyboardEvent) => {
            const which = historyKey(event)
            if (which === null || event.defaultPrevented || typing(event.target)) return
            if (scope !== undefined && !(event.target instanceof Node && scope.current?.contains(event.target) === true)) return
            event.preventDefault()
            calls.current[which]()
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [enabled, scope])
}

/**
 * The value of an editor, with undo and redo. Cmd or Ctrl with Z is undo. Cmd or Ctrl with Shift and Z, or
 * Ctrl with Y, is redo. The keys are off when `keys` is false. They do not work in a field, which has its own
 * undo. With `scope`, they work only in that element.
 */
export function useGraphHistory<T>(
    initial: T,
    {
        past = [],
        limit = 100,
        keys = true,
        scope,
    }: {
        /** Earlier values at the start, with the oldest first, for example when a document opens again with its history. */
        past?: readonly T[]
        /** The maximum number of steps to undo. */
        limit?: number
        keys?: boolean
        /** The element in which the undo keys work, such as the box of the editor. The default is the full page. */
        scope?: RefObject<HTMLElement | null>
    } = {},
): GraphHistory<T> {
    const [state, dispatch] = useReducer(historyStep<T>, null, () => ({
        past,
        present: initial,
        future: [],
        group: null,
        revision: 0,
    }))
    const tick = useRef({ count: 0, open: false })

    const set = useCallback(
        (update: T | ((current: T) => T), options?: { merge?: string }) => {
            const now = tick.current
            if (!now.open) {
                now.count += 1
                now.open = true
                queueMicrotask(() => {
                    now.open = false
                })
            }
            dispatch({ type: 'set', update, group: options?.merge ?? `tick:${String(now.count)}`, limit })
        },
        [limit],
    )
    const undo = useCallback(() => dispatch({ type: 'undo' }), [])
    const redo = useCallback(() => dispatch({ type: 'redo' }), [])
    const reset = useCallback((value: T) => dispatch({ type: 'reset', value }), [])

    useHistoryKeys(undo, redo, { enabled: keys, scope })

    return {
        value: state.present,
        set,
        undo,
        redo,
        canUndo: state.past.length > 0,
        canRedo: state.future.length > 0,
        reset,
        revision: state.revision,
    }
}

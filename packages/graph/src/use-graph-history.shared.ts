import type { HistoryState, HistoryAction, HistoryKeyPress } from './use-graph-history'

/** One change to a history. A change that gives the same value adds nothing. */
export function historyStep<T>(state: HistoryState<T>, action: HistoryAction<T>): HistoryState<T> {
    switch (action.type) {
        case 'set': {
            const next = typeof action.update === 'function' ? (action.update as (current: T) => T)(state.present) : action.update
            if (Object.is(next, state.present)) return state
            if (action.group === state.group) return { ...state, present: next, future: [] }
            return {
                ...state,
                past: [...state.past, state.present].slice(-action.limit),
                present: next,
                future: [],
                group: action.group,
            }
        }
        case 'undo': {
            const previous = state.past[state.past.length - 1]
            if (state.past.length === 0) return state
            return {
                past: state.past.slice(0, -1),
                present: previous as T,
                future: [state.present, ...state.future],
                group: null,
                revision: state.revision + 1,
            }
        }
        case 'redo': {
            if (state.future.length === 0) return state
            const [next, ...rest] = state.future
            return {
                past: [...state.past, state.present],
                present: next as T,
                future: rest,
                group: null,
                revision: state.revision + 1,
            }
        }
        case 'reset':
            return { past: [], present: action.value, future: [], group: null, revision: state.revision + 1 }
    }
}

/**
 * The action of a key press on a history. Cmd or Ctrl with Z is undo. Cmd or Ctrl with Shift and Z, or Ctrl
 * with Y, is redo. The result is null for all other keys.
 */
export function historyKey(press: HistoryKeyPress): 'undo' | 'redo' | null {
    if (!(press.metaKey || press.ctrlKey) || press.altKey) return null
    const key = press.key.toLowerCase()
    if (key === 'z') return press.shiftKey ? 'redo' : 'undo'
    if (key === 'y' && press.ctrlKey && !press.shiftKey) return 'redo'
    return null
}

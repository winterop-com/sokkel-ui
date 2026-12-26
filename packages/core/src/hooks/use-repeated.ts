'use client'

import { useState } from 'react'

import { moveItem } from '../lib/reorder'

/** One row of a repeated group: its value, and a key that stays the same when the app adds, removes or moves rows. */
export interface RepeatedRow<T> {
    key: string
    value: T
}

/** The rows of a repeated group, and the functions that change them. */
export interface Repeated<T> {
    rows: readonly RepeatedRow<T>[]
    /** The values only, in order, for the save. */
    values: readonly T[]
    /** Adds a row at the end, with the given value or the result of `make`. */
    add: (value?: T) => void
    remove: (key: string) => void
    /** Moves the row at `from` to `to`, with the same arguments as `onMove` of `RepeatedGroup`. */
    move: (from: number, to: number) => void
    set: (key: string, value: T) => void
}

/**
 * The rows of a repeated group in a form that the app composes itself. Examples are the steps of a
 * run or the people of a household. Each row keeps its key when rows are added, removed or moved.
 * Thus the state of a field, its issues and its focus stay with its row. `make` returns the value
 * of a new row. Draw the rows with `RepeatedGroup`.
 */
export function useRepeated<T>(initial: readonly T[], make: () => T): Repeated<T> {
    const [state, setState] = useState(() => ({
        count: initial.length,
        rows: initial.map((value, index) => ({ key: `row-${String(index + 1)}`, value })),
    }))
    return {
        rows: state.rows,
        values: state.rows.map((row) => row.value),
        add: (value) =>
            setState((current) => ({
                count: current.count + 1,
                rows: [...current.rows, { key: `row-${String(current.count + 1)}`, value: value ?? make() }],
            })),
        remove: (key) => setState((current) => ({ ...current, rows: current.rows.filter((row) => row.key !== key) })),
        move: (from, to) => setState((current) => ({ ...current, rows: moveItem(current.rows, from, to) })),
        set: (key, value) =>
            setState((current) => ({ ...current, rows: current.rows.map((row) => (row.key === key ? { ...row, value } : row)) })),
    }
}

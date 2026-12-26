import type { RowDropAt } from './table-reorder'

/**
 * The new place among `keys` for a row that leaves its own place, when a person drops it before or
 * after the row `over`. Undefined if it returns to its old place.
 */
export function rowLanding(keys: readonly string[], moved: string, at: RowDropAt): { from: number; to: number } | undefined {
    const from = keys.indexOf(moved)
    const others = keys.filter((key) => key !== moved)
    const over = others.indexOf(at.key)
    if (from === -1 || over === -1) return undefined
    const to = over + (at.part === 'after' ? 1 : 0)
    return to === from ? undefined : { from, to }
}

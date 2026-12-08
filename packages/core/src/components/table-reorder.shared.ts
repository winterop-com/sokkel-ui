import type { RowDropAt } from './table-reorder'

/**
 * The place among `keys` a row lands at once it is taken out of its own, dropped before or after
 * the row `over`; undefined where it lands where it was.
 */
export function rowLanding(keys: readonly string[], moved: string, at: RowDropAt): { from: number; to: number } | undefined {
    const from = keys.indexOf(moved)
    const others = keys.filter((key) => key !== moved)
    const over = others.indexOf(at.key)
    if (from === -1 || over === -1) return undefined
    const to = over + (at.part === 'after' ? 1 : 0)
    return to === from ? undefined : { from, to }
}

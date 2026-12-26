/**
 * The calculations that move things in an order, separate from any drag. Thus an app applies the
 * result of a sortable part without a load of the drag engine.
 */

/** Moves the item at `from` to `to` in a list. The list stays the same when one of the two is out of range. */
export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
    const next = [...list]
    if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return next
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    return next
}

/** Puts `item` in a list at `index`, inside the ends of the list. */
export function insertItem<T>(list: readonly T[], item: T, index: number): T[] {
    const next = [...list]
    next.splice(Math.max(0, Math.min(index, list.length)), 0, item)
    return next
}

/**
 * The new index after a move of `by` places from `index` in a list of `count` items. It is
 * undefined when the move goes out of the list.
 */
export function stepTo(index: number, by: number, count: number): number | undefined {
    const to = index + by
    return to < 0 || to >= count || by === 0 ? undefined : to
}

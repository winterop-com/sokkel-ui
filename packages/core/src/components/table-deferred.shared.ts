/**
 * Calls `check` when one of `cells` changes its size or content. It also calls it one time at the
 * start, so that an earlier change counts too. Returns the function that stops this.
 */
export function watchCells(cells: readonly Element[], check: () => void): () => void {
    const sizes = new ResizeObserver(check)
    // A cell that fills its track keeps its size when what it holds grows, such as a count loaded later.
    const changes = typeof MutationObserver === 'undefined' ? undefined : new MutationObserver(check)
    for (const cell of cells) {
        sizes.observe(cell)
        changes?.observe(cell, { childList: true, subtree: true, characterData: true })
    }
    return () => {
        sizes.disconnect()
        changes?.disconnect()
    }
}

/**
 * The path to the row with `key`: its top-level row and the keys of the rows above it, the top
 * first. It searches the children that `childRows` knows. Undefined when no known row has the key.
 */
export function rowPath<T>(
    rows: readonly T[],
    rowKey: (row: T) => string,
    childRows: ((row: T) => readonly T[] | undefined) | undefined,
    key: string,
): { top: T; above: string[] } | undefined {
    const find = (level: readonly T[], above: string[]): string[] | undefined => {
        for (const row of level) {
            const own = rowKey(row)
            if (own === key) return above
            const found = find(childRows?.(row) ?? [], [...above, own])
            if (found !== undefined) return found
        }
        return undefined
    }
    for (const top of rows) {
        const above = find([top], [])
        if (above !== undefined) return { top, above }
    }
    return undefined
}

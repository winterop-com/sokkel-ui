import type { MapRow } from './MapField'

let lastId = 0

/** A fresh id for a row. */
export function nextRowId(): number {
    lastId += 1
    return lastId
}

/** The rows of a map's value, one for each key in its order. */
export function rowsOf(value: unknown): MapRow[] {
    const entries = value !== null && typeof value === 'object' && !Array.isArray(value) ? Object.entries(value) : []
    return entries.map(([key, one]) => ({ id: nextRowId(), key, value: one }))
}

/** The ids of the rows whose key an earlier row already has. */
export function repeatedKeys(rows: readonly MapRow[]): Set<number> {
    const seen = new Set<string>()
    const out = new Set<number>()
    for (const row of rows) {
        if (row.key === '') continue
        if (seen.has(row.key)) out.add(row.id)
        seen.add(row.key)
    }
    return out
}

/**
 * The map's value from its rows. It leaves out a row without a key, or with a key that an earlier
 * row has. A row without a value gets `blank` (an empty string for a map of text). Without `blank`,
 * the row is left out.
 */
export function objectOf(rows: readonly MapRow[], blank?: unknown): Record<string, unknown> {
    const seen = new Set<string>()
    const entries: [string, unknown][] = []
    for (const row of rows) {
        const value = row.value ?? blank
        if (row.key === '' || seen.has(row.key) || value === undefined) continue
        seen.add(row.key)
        entries.push([row.key, value])
    }
    // Built from entries, so a key such as `constructor` or `__proto__` is a key of the map like any other.
    return Object.fromEntries(entries)
}

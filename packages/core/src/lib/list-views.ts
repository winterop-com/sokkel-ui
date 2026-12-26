import { sameFilters, type Filter } from './filters'
import { columnOrder } from './table'

export { columnOrder }

/** The sort of a table: the column and its direction, in the form that `DataTable` uses. */
export interface ViewSort {
    column: string
    direction: 'asc' | 'desc'
}

/**
 * The setup of a listing: its filters, its sort and its columns, in the form that `FilterBar` and
 * `DataTable` use. The columns have their hidden ids, their order and their dragged widths. `extra`
 * holds the other settings that an app keeps in a view, such as the grouping of the rows. The
 * library compares it as data.
 */
export interface ListViewState {
    filters: readonly Filter[]
    sort: ViewSort | null
    /** The ids of the hidden columns. */
    hidden: readonly string[]
    /**
     * The ids of the columns in order. A column that is not in the list comes after, in its own
     * order, and the first column stays first.
     */
    order: readonly string[]
    /** The widths in pixels by column id, for the columns that the user dragged to a width. */
    widths: Readonly<Record<string, number>>
    extra?: Readonly<Record<string, unknown>>
}

/** A listing without any setup: no filters, no sort, and every column as given. */
export const EMPTY_VIEW: ListViewState = { filters: [], sort: null, hidden: [], order: [], widths: {} }

/** The parts that can differ between a saved view and the listing now. */
export type ViewChange = 'filters' | 'sort' | 'columns' | 'extra'

/** Data written with its keys in one order, so two equal objects write alike. */
function stable(value: unknown): string {
    if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`
    if (value !== null && typeof value === 'object') {
        const entries = Object.entries(value as Record<string, unknown>).filter(([, one]) => one !== undefined)
        return `{${entries
            .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
            .map(([key, one]) => `${JSON.stringify(key)}:${stable(one)}`)
            .join(',')}}`
    }
    return JSON.stringify(value) ?? 'null'
}

/**
 * The differences between a saved view and the listing now:
 *
 * - its filters, which are the complete ones, in any order
 * - its sort
 * - its columns: the hidden ones in any order, the order, and the widths to the pixel
 * - its `extra`
 *
 * Give the column ids of the table to compare the order as the table draws it. Then a view without
 * an order is the same as a view that names the columns in their given order.
 */
export function viewChanges(saved: ListViewState, now: ListViewState, columns?: readonly string[]): ViewChange[] {
    const changes: ViewChange[] = []
    if (!sameFilters(saved.filters, now.filters)) changes.push('filters')
    const sortOf = (state: ListViewState) => (state.sort === null ? 'none' : `${state.sort.column}:${state.sort.direction}`)
    if (sortOf(saved) !== sortOf(now)) changes.push('sort')
    const hidden = (state: ListViewState) => [...new Set(state.hidden)].sort().join('\n')
    const order = (state: ListViewState) => (columns === undefined ? [...state.order] : columnOrder(state.order, columns)).join('\n')
    const widths = (state: ListViewState) =>
        stable(Object.fromEntries(Object.entries(state.widths).map(([id, width]) => [id, Math.round(width)])))
    if (hidden(saved) !== hidden(now) || order(saved) !== order(now) || widths(saved) !== widths(now)) changes.push('columns')
    if (stable(saved.extra ?? {}) !== stable(now.extra ?? {})) changes.push('extra')
    return changes
}

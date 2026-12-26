'use client'

import { createContext, useContext } from 'react'
import { NO_CELL } from './table-cell.shared'

export { NO_CELL } from './table-cell.shared'

/** What a cell can know about the table that contains it. */
export interface TableCell {
    /** The width of the table's own box, in pixels. It is 0 until the first measurement. */
    width: number
    /** Whether the rows show as cards. */
    stacked: boolean
    /**
     * The space for the cell's own content, in pixels. In a table row, it is the track of the
     * column inside the padding of the cell. On a card, it is the value's part of its line. It is 0
     * until the first measurement, and outside the cell of a column.
     */
    columnWidth: number
}
export const TableCellContext = createContext<TableCell>(NO_CELL)

/**
 * The table around a cell: the width of its box, whether its rows show as cards, and the space in
 * the cell's column. A cell can thus fit its content to that space, such as the number of chips
 * before a count of the others. The table measures the space one time for each column, and never
 * for each cell.
 */
export function useTableCell(): TableCell {
    return useContext(TableCellContext)
}

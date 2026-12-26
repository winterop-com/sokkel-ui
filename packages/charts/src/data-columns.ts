import { formatNumber, labelOf, numberOf, type Row } from './data'
import type { ChartKind } from './kinds'
import { fieldsOf, unitAt, type ChartSpec } from './kinds/spec'

/** One column of a chart's data view: a field of its rows, with the name that the chart uses. */
export interface DataViewColumn {
    field: string
    header: string
    /** Whether the field holds figures. Its column aligns to the end and sorts as numbers. */
    numeric: boolean
    /** The index of the `y` field that gives the unit of the figures. */
    unit: number
    /**
     * Whether the field is from `dataFields`, which the chart does not draw. The view shows its value as it is, without
     * the format and unit of the chart.
     */
    plain?: boolean
}

/** Kinds whose `x` is a number of its own rather than a category. */
const NUMERIC_X: readonly ChartKind[] = ['scatter', 'parallel', 'histogram']

/**
 * The columns of a chart's data view. They are the fields that the spec reads, each one time, with the name from
 * `fieldNames` as the head:
 *
 * - the outermost fields first: the facet of the grid, a nesting path, `x`, `series`
 * - then the figures: the `ohlc` fields of a candlestick, `y`, `value`, `history` and `points`
 * - then the `dataFields` of the spec
 *
 * The bands of a fan are around its `y` in the order of the quantiles. The low fields come first, from the outermost
 * in, then `y`, then the high fields from the innermost out. A spec that names no field shows every field of its rows.
 */
export function dataColumns(kind: ChartKind, spec: ChartSpec, facet?: string): DataViewColumn[] {
    const columns: DataViewColumn[] = []
    const add = (field: string | undefined, numeric: boolean, unit = 0, plain = false) => {
        if (field === undefined || columns.some((column) => column.field === field)) return
        columns.push({ field, header: spec.fieldNames?.[field] ?? field, numeric, unit, ...(plain && { plain }) })
    }
    const bands = spec.bands ?? []
    add(facet, false)
    for (const field of spec.path ?? []) add(field, false)
    add(spec.x, NUMERIC_X.includes(kind))
    add(spec.series, false)
    const ohlc = spec.ohlc
    if (ohlc !== undefined) for (const field of [ohlc.open, ohlc.high, ohlc.low, ohlc.close]) add(field, true)
    add(ohlc?.volume, true, 1)
    for (const band of bands) add(band.low, true)
    fieldsOf(spec).forEach((field, index) => add(field, true, index))
    for (const band of [...bands].reverse()) add(band.high, true)
    add(spec.value, true)
    add(spec.history, true)
    add(spec.points, true)
    if (columns.length === 0) {
        for (const row of spec.rows) for (const field of Object.keys(row)) add(field, typeof row[field] === 'number')
        return columns
    }
    const figures = (field: string) => spec.rows.some((row) => typeof row[field] === 'number')
    for (const field of spec.dataFields ?? []) add(field, figures(field), 0, true)
    return columns
}

/**
 * A cell of the data view, as the chart writes it. A figure has the format and unit of the spec, and a missing figure
 * is `—`. A label or a field of `dataFields` stays as it is.
 */
export function dataCell(column: DataViewColumn, row: Row, spec: ChartSpec): string {
    const value = row[column.field]
    if (!column.numeric) return labelOf(value)
    const figure = column.plain === true ? null : numberOf(value)
    if (figure === null) return value === null || value === undefined || value === '' ? '—' : labelOf(value)
    return `${spec.format === undefined ? formatNumber(figure, spec.locale) : spec.format(figure)}${unitAt(spec, column.unit)}`
}

/** The widest a column of labels grows to fit its longest label, in rem; a longer one is cut short. */
const WIDEST_LABEL = 14

/**
 * The track of a data view's column, as wide as its longest cell or head. It is wider when the frame has room.
 *
 * Each character counts as about 0.55rem in the type of the cells, and the smaller type of the head counts as 0.85 of
 * that. The padding of the cell is added. A column of labels, which includes the pinned first column, does not grow
 * above 14rem.
 *
 * The width is in rem, so the head and the rows share the track with any type size. It is one length, so the table
 * counts it in its minimum width, and the pinned column stays in place while the others scroll.
 */
export function dataTrack(column: DataViewColumn, spec: ChartSpec): string {
    let widest = Math.ceil(column.header.length * 0.85)
    for (const row of spec.rows) widest = Math.max(widest, dataCell(column, row, spec).length)
    const rem = widest * 0.55 + 1.5
    return `minmax(${(column.numeric ? rem : Math.min(rem, WIDEST_LABEL)).toFixed(2)}rem,1fr)`
}

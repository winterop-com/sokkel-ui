import type { Grid } from './GridLayer'

/** The value of the cell a position falls in, or null outside the grid or in a cell with no value. */
export function gridValueAt(grid: Grid, [lng, lat]: [number, number]): number | null {
    const [west, south, east, north] = grid.bounds
    if (lng < west || lng >= east || lat <= south || lat > north) return null
    const column = Math.floor(((lng - west) / (east - west)) * grid.columns)
    const row = Math.floor(((north - lat) / (north - south)) * grid.rows)
    return grid.values[row * grid.columns + column] ?? null
}

/** The furthest latitude Web Mercator draws. */
const MERCATOR_LIMIT = 85.051129

/** A latitude's height in Web Mercator, unscaled. */
const mercatorY = (lat: number) => {
    const clamped = (Math.max(-MERCATOR_LIMIT, Math.min(MERCATOR_LIMIT, lat)) * Math.PI) / 180
    return Math.log(Math.tan(Math.PI / 4 + clamped / 2))
}

/** How many pixel rows the image of a grid of this many rows is drawn in, so each row's edges land near where they are. */
export const imageRows = (rows: number) => Math.max(rows, Math.min(rows * 4, 4096))

/** The width and height in pixels of a grid's image: one clear pixel for a grid with no cells, as a canvas cannot hold an image of none. */
export function gridImageSize(grid: Pick<Grid, 'columns' | 'rows'>): [width: number, height: number] {
    return grid.columns < 1 || grid.rows < 1 ? [1, 1] : [grid.columns, imageRows(grid.rows)]
}

/**
 * Which of a grid's rows each pixel row of its image shows, northernmost first. The map stretches
 * the image evenly in Web Mercator between the grid's north and south, while the rows are even in
 * latitude, so the pixel rows are spaced evenly in Mercator and each takes the row its latitude
 * falls in.
 */
export function mercatorRows(grid: Pick<Grid, 'bounds' | 'rows'>, height: number): number[] {
    const [, south, , north] = grid.bounds
    const top = mercatorY(north)
    const bottom = mercatorY(south)
    return Array.from({ length: height }, (_, pixel) => {
        const y = top - ((pixel + 0.5) / height) * (top - bottom)
        const lat = (Math.atan(Math.sinh(y)) * 180) / Math.PI
        return Math.min(grid.rows - 1, Math.max(0, Math.floor(((north - lat) / (north - south)) * grid.rows)))
    })
}

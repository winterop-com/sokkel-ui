import type { Grid } from './GridLayer'

/** The value of the cell that contains a position. It is null outside the grid, or in a cell without a value. */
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

/**
 * The number of pixel rows in the image of a grid with this many rows. It is sufficient to put the edges of
 * each row near their true position.
 */
export const imageRows = (rows: number) => Math.max(rows, Math.min(rows * 4, 4096))

/**
 * The width and height of a grid's image, in pixels. A grid without cells has one transparent pixel, because
 * a canvas cannot contain an empty image.
 */
export function gridImageSize(grid: Pick<Grid, 'columns' | 'rows'>): [width: number, height: number] {
    return grid.columns < 1 || grid.rows < 1 ? [1, 1] : [grid.columns, imageRows(grid.rows)]
}

/**
 * The row of the grid for each pixel row of its image, with the northernmost first. The map stretches the
 * image evenly in Web Mercator from north to south, but the rows of the grid are even in latitude. Thus the
 * pixel rows have equal distances in Mercator, and each shows the row that contains its latitude.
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

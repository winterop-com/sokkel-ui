import type { WordsPart } from '../lib/words'
import type { WallStatus, StatusWallWords } from './StatusWall'

export const WALL_STATUSES: readonly WallStatus[] = ['up', 'degraded', 'down', 'unknown']

export const STATUS_WALL_WORDS: StatusWallWords = { up: 'Up', degraded: 'Degraded', down: 'Down', unknown: 'Unknown' }

/** Where a catalog holds a status wall's words. */
export const STATUS_WALL_PART: WordsPart<StatusWallWords> = { id: 'statusWall', words: STATUS_WALL_WORDS }

/** The color of each status as a CSS color. It is the token for the dot, edge, glow and series. */
export const WALL_STATUS_CSS: Readonly<Record<WallStatus, string>> = {
    up: 'var(--good)',
    degraded: 'var(--warning)',
    down: 'var(--critical)',
    unknown: 'var(--faint)',
}

/** The width and height of the box in which the series is drawn. It stretches to the width of the tile. */
export const SERIES_WIDTH = 100

export const SERIES_HEIGHT = 32

/**
 * A series as the line along the foot of a tile. The space between the values is equal across the
 * width. The lowest value is at the foot, and the highest is one line width below the top. A series
 * with one value, or with equal values, is a level line through the middle.
 */
export function wallSeriesPath(values: readonly number[], width: number = SERIES_WIDTH, height: number = SERIES_HEIGHT): string {
    if (values.length === 0) return ''
    const min = Math.min(...values)
    const max = Math.max(...values)
    const span = max - min
    const step = values.length > 1 ? width / (values.length - 1) : 0
    const y = (value: number) => (span === 0 ? height / 2 : 1 + (height - 2) * (1 - (value - min) / span))
    if (values.length === 1) return `M0 ${y(values[0]).toFixed(1)} L${width.toFixed(1)} ${y(values[0]).toFixed(1)}`
    return values.map((value, index) => `${index === 0 ? 'M' : 'L'}${(index * step).toFixed(1)} ${y(value).toFixed(1)}`).join(' ')
}

/**
 * The grid columns of a status wall: as many as fit at `narrowest`. With `columns`, there are at most
 * that many, and each one has at least its share of the row without the gaps of 0.75rem. The row keeps
 * empty places at its end unless `fill`.
 */
export function statusWallColumns(narrowest: string, fill: boolean, columns?: number): string {
    const repeat = fill ? 'auto-fit' : 'auto-fill'
    const tile = `min(${narrowest}, 100%)`
    if (columns === undefined || !(columns >= 1)) return `repeat(${repeat}, minmax(${tile}, 1fr))`
    const count = Math.floor(columns)
    const share = `calc((100% - ${String(count - 1)} * var(--spacing) * 3) / ${String(count)})`
    return `repeat(${repeat}, minmax(max(${tile}, ${share}), 1fr))`
}

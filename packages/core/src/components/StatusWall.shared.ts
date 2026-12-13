import type { WordsPart } from '../lib/words'
import type { WallStatus, StatusWallWords } from './StatusWall'

export const WALL_STATUSES: readonly WallStatus[] = ['up', 'degraded', 'down', 'unknown']

export const STATUS_WALL_WORDS: StatusWallWords = { up: 'Up', degraded: 'Degraded', down: 'Down', unknown: 'Unknown' }

/** Where a catalog holds a status wall's words. */
export const STATUS_WALL_PART: WordsPart<StatusWallWords> = { id: 'statusWall', words: STATUS_WALL_WORDS }

/** Each status's color as a CSS color, the token its dot, edge, glow and series are drawn in. */
export const WALL_STATUS_CSS: Readonly<Record<WallStatus, string>> = {
    up: 'var(--good)',
    degraded: 'var(--warning)',
    down: 'var(--critical)',
    unknown: 'var(--faint)',
}

/** The series drawn on a box this wide and tall, stretched to the tile's width. */
export const SERIES_WIDTH = 100

export const SERIES_HEIGHT = 32

/**
 * A series as the line along a tile's foot: values spaced evenly across the width, the lowest at
 * the foot and the highest a stroke below the top; a series of one value, or of equal values, is a
 * level line through the middle.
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
 * A status wall's grid columns: as many as fit at `narrowest`, at most `columns` (each then at least
 * its share of the row less the gaps, 0.75rem each), keeping empty places at a row's end unless `fill`.
 */
export function statusWallColumns(narrowest: string, fill: boolean, columns?: number): string {
    const repeat = fill ? 'auto-fit' : 'auto-fill'
    const tile = `min(${narrowest}, 100%)`
    if (columns === undefined || !(columns >= 1)) return `repeat(${repeat}, minmax(${tile}, 1fr))`
    const count = Math.floor(columns)
    const share = `calc((100% - ${String(count - 1)} * var(--spacing) * 3) / ${String(count)})`
    return `repeat(${repeat}, minmax(max(${tile}, ${share}), 1fr))`
}

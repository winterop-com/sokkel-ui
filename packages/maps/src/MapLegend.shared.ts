import { CLASS_WORDS, CLASS_PART } from './scale'
import type { WordsPart } from '@winterop-com/sokkel-ui/lib/words'
import type { MapLegendEntry, MapLegendShape, MapLegendWords } from './MapLegend'

export const MAP_LEGEND_WORDS: MapLegendWords = { ...CLASS_WORDS, legend: 'Legend', hide: 'Hide the legend', noData: 'No data' }

/** Where a catalog holds a map legend's words; its classes' are the scale's own. */
export const MAP_LEGEND_PART: WordsPart<MapLegendWords> = { id: 'mapLegend', words: MAP_LEGEND_WORDS, from: [CLASS_PART] }

/**
 * The width in pixels below which a map is narrow for a legend. It is approximately the width of a phone,
 * where an open legend would cover much of the map.
 */
export const LEGEND_COLLAPSE_BELOW = 480

/**
 * Whether a legend is open. On a map that is at least `collapseBelow` wide, it is always open. On a narrower
 * map, it is open only after the user opens it.
 */
export function legendOpen(width: number | null, collapseBelow: number | false, opened: boolean): boolean {
    return !legendNarrow(width, collapseBelow) || opened
}

/**
 * Whether the map of a legend is narrower than `collapseBelow`, so that the legend collapses. It is always
 * false before the map is measured.
 */
export function legendNarrow(width: number | null, collapseBelow: number | false): boolean {
    return collapseBelow !== false && width !== null && width < collapseBelow
}

/**
 * The fill and the edge of an entry's swatch. They are its color and edge as given. With `fill`, the swatch
 * has the light tint that a layer draws on the card. Its edge is then `edge`, or the full color when there is
 * no `edge`. A line is a stroke of the full color.
 */
export function legendSwatch(entry: MapLegendEntry, shape: MapLegendShape): { background: string; edge?: string } {
    if (entry.fill === undefined || shape === 'line') return { background: entry.color, edge: entry.edge }
    const share = Math.round(Math.min(1, Math.max(0, entry.fill)) * 100)
    return { background: `color-mix(in oklab, ${entry.color} ${share}%, var(--card))`, edge: entry.edge ?? entry.color }
}

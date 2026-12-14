import { CLASS_WORDS, CLASS_PART } from './scale'
import type { WordsPart } from '@winterop-com/sokkel-ui/lib/words'
import type { MapLegendEntry, MapLegendShape, MapLegendWords } from './MapLegend'

export const MAP_LEGEND_WORDS: MapLegendWords = { ...CLASS_WORDS, legend: 'Legend', hide: 'Hide the legend', noData: 'No data' }

/** Where a catalog holds a map legend's words; its classes' are the scale's own. */
export const MAP_LEGEND_PART: WordsPart<MapLegendWords> = { id: 'mapLegend', words: MAP_LEGEND_WORDS, from: [CLASS_PART] }

/** The width a legend's map is narrow below: about a phone's, where a legend open at first would cover much of it. */
export const LEGEND_COLLAPSE_BELOW = 480

/**
 * Whether a legend is drawn open: always on a map at least `collapseBelow` wide, and on a narrower
 * one only once it is opened, so a narrow map starts with its legend collapsed.
 */
export function legendOpen(width: number | null, collapseBelow: number | false, opened: boolean): boolean {
    return !legendNarrow(width, collapseBelow) || opened
}

/** Whether a legend's map is narrower than `collapseBelow`, so the legend collapses; never before the map is measured. */
export function legendNarrow(width: number | null, collapseBelow: number | false): boolean {
    return collapseBelow !== false && width !== null && width < collapseBelow
}

/**
 * What an entry's swatch is filled and edged with: its color and edge as given, or with `fill` the
 * wash of its color a layer draws over the card, inside an edge of the color. A line is a stroke of
 * the full color.
 */
export function legendSwatch(entry: MapLegendEntry, shape: MapLegendShape): { background: string; edge?: string } {
    if (entry.fill === undefined || shape === 'line') return { background: entry.color, edge: entry.edge }
    const share = Math.round(Math.min(1, Math.max(0, entry.fill)) * 100)
    return { background: `color-mix(in oklab, ${entry.color} ${share}%, var(--card))`, edge: entry.edge ?? entry.color }
}

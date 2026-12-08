import { CLASS_WORDS, CLASS_PART } from './scale'
import type { WordsPart } from '@winterop-com/sokkel-ui/lib/words'
import type { MapLegendWords } from './MapLegend'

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

import type { WordsPart } from '@winterop-com/sokkel-ui/lib/words'
import { extent } from './data'
import type { LegendWords, LegendStat } from './ChartLegend'

export const CHART_LEGEND_WORDS: LegendWords = { series: 'Series', min: 'Min', max: 'Max', avg: 'Avg', current: 'Current' }

/** Where a catalog holds a chart legend's words. */
export const CHART_LEGEND_PART: WordsPart<LegendWords> = { id: 'chartLegend', words: CHART_LEGEND_WORDS }

/** The min, max, mean and last of a series' values, leaving out gaps. */
export function legendStats(values: readonly (number | null | undefined)[]): Record<LegendStat, number | null> {
    const numbers = values.filter((value): value is number => typeof value === 'number' && Number.isFinite(value))
    const span = extent(numbers)
    if (span === null) return { min: null, max: null, avg: null, current: null }
    return {
        min: span[0],
        max: span[1],
        avg: numbers.reduce((sum, value) => sum + value, 0) / numbers.length,
        current: numbers[numbers.length - 1],
    }
}

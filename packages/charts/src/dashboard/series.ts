'use client'

import { useMemo } from 'react'
import { useWords } from '@winterop-com/sokkel-ui/lib/words'
import { CATEGORY, FIGURE, PANEL_PART, SERIES } from './series.shared'

export {
    CATEGORY,
    FIGURE,
    PANEL_CHART_PART,
    PANEL_CHART_WORDS,
    PANEL_PART,
    PANEL_WORDS,
    SERIES,
    heatmapRows,
    legendItems,
    panelFormat,
    seriesSpec,
    seriesToken,
    valueWriter,
} from './series.shared'

/** One series of a dashboard chart panel. `name` is its name in the legend, the tooltip and `hidden`. */
export interface PanelSeries {
    name: string
    values: readonly (number | null)[]
    /** The name of a color token. Without it, the series take the colors for categories in order. */
    color?: string
    /** Series with the same stack are on top of each other. */
    stack?: string
    /** A dashed line, for a reference such as a target or the previous period. */
    dashed?: boolean
}

/** The column heads of a panel's data view: the categories, the series and the figures. */
export interface PanelWords {
    category: string
    series: string
    value: string
}

/** The name of a panel's chart for a screen reader when the title is not plain text, for each type of panel. */
export interface PanelChartWords {
    chart: string
    bar: string
    combo: string
    gauge: string
    heatmap: string
    radar: string
    timeSeries: string
}

/**
 * The names for the fields of a panel's spec. The given words come first, then the words of the
 * catalog, then the English defaults.
 */
export function usePanelFields(given?: Partial<PanelWords>): Record<string, string> {
    const { category, series, value } = useWords(PANEL_PART, given)
    return useMemo(() => ({ [CATEGORY]: category, [SERIES]: series, [FIGURE]: value }), [category, series, value])
}

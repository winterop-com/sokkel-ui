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

/** One series of a dashboard chart panel. `name` names it in the legend, the tooltip and `hidden`. */
export interface PanelSeries {
    name: string
    values: readonly (number | null)[]
    /** A color token's name; series take the categorical order when omitted. */
    color?: string
    /** Series with the same stack are drawn on top of each other. */
    stack?: string
    /** A dashed line, for a reference such as a target or the previous period. */
    dashed?: boolean
}

/** What a panel's data view heads its columns: the categories, the series and the figures. */
export interface PanelWords {
    category: string
    series: string
    value: string
}

/** What a panel's chart is called to a screen reader where its title is not plain text, by the kind of panel. */
export interface PanelChartWords {
    chart: string
    bar: string
    combo: string
    gauge: string
    heatmap: string
    radar: string
    timeSeries: string
}

/** The names a panel's spec gives its fields, from its words over the catalog's over the English defaults. */
export function usePanelFields(given?: Partial<PanelWords>): Record<string, string> {
    const { category, series, value } = useWords(PANEL_PART, given)
    return useMemo(() => ({ [CATEGORY]: category, [SERIES]: series, [FIGURE]: value }), [category, series, value])
}

/** The words a chart writes itself, apart from the builders, so a chart asks for them before any builder loads. */
import type { WordsPart } from '@winterop-com/sokkel-ui/lib/words'

/** The words that a chart itself writes, in addition to the names from its rows. */
export interface ChartWords {
    count: string
    total: string
    rise: string
    fall: string
    change: string
    low: string
    lower: string
    median: string
    upper: string
    high: string
    outlier: string
    ofFirst: string
    target: string
    observed: string
    /** The one group of a scatter or a parallel chart without `series`. */
    all: string
    /** The word between the ends of a range in a tooltip, as in `10 to 90`. */
    to: string
    /** The opening figure of a category in a candlestick chart. */
    open: string
    /** The closing figure of a category in a candlestick chart. */
    close: string
    /** The name of a moving average, before the number of its categories: `Average 5`. */
    average: string
}

export const CHART_WORDS: ChartWords = {
    count: 'Count',
    total: 'Total',
    rise: 'Rise',
    fall: 'Fall',
    change: 'Change',
    low: 'Low',
    lower: 'Lower quartile',
    median: 'Median',
    upper: 'Upper quartile',
    high: 'High',
    outlier: 'Outlier',
    ofFirst: 'of first',
    target: 'Target',
    observed: 'Observed',
    all: 'All',
    to: 'to',
    open: 'Open',
    close: 'Close',
    average: 'Average',
}

/** Where a catalog holds the words that a chart itself writes. */
export const CHART_PART: WordsPart<ChartWords> = { id: 'chart', words: CHART_WORDS }

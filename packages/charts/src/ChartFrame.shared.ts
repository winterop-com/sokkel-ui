import { WINDOWED_PANE_WORDS, WINDOWED_PANE_PART } from '@winterop-com/sokkel-ui/WindowedPane.shared'
import { PANEL_STATE_WORDS, PANEL_STATE_PART } from '@winterop-com/sokkel-ui/dashboard/DashboardGrid.shared'
import type { WordsPart } from '@winterop-com/sokkel-ui/lib/words'
import type { ChartFrameWords } from './ChartFrame'

export const CHART_FRAME_WORDS: ChartFrameWords = {
    info: 'About this panel',
    export: 'Export',
    svg: 'Export as SVG',
    png: 'Export as PNG',
    ...WINDOWED_PANE_WORDS,
    menu: 'Panel actions',
    empty: 'No data for this range.',
    loading: 'Loading',
    data: 'Data',
    chart: 'Chart',
    ...PANEL_STATE_WORDS,
}

/**
 * Where a catalog holds a chart frame's words. The words of its window and of its panel state are
 * in the catalog entries of those parts.
 */
export const CHART_FRAME_PART: WordsPart<ChartFrameWords> = {
    id: 'chartFrame',
    words: CHART_FRAME_WORDS,
    from: [WINDOWED_PANE_PART, PANEL_STATE_PART],
}

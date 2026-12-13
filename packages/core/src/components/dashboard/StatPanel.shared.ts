import { type PanelStateWords } from './DashboardGrid'
import { PANEL_STATE_WORDS, PANEL_STATE_PART } from './DashboardGrid.shared'
import type { WordsPart } from '../../lib/words'
import type { StatWords } from './StatPanel'

export const STAT_PANEL_WORDS: StatWords & PanelStateWords = {
    noData: 'No data',
    info: 'About this panel',
    menu: 'Panel actions',
    loading: 'Loading',
    target: 'Target',
    ...PANEL_STATE_WORDS,
}

/** Where a catalog holds a stat panel's words. */
export const STAT_PANEL_PART: WordsPart<StatWords & PanelStateWords> = {
    id: 'statPanel',
    words: STAT_PANEL_WORDS,
    from: [PANEL_STATE_PART],
}

export { deltaDirection } from '../Stat'

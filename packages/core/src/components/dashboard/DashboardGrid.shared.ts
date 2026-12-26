import type { WordsPart } from '../../lib/words'
import type { PanelSpan, PanelStateWords, PanelWords } from './DashboardGrid'

/** The grid classes for the span of a panel. */
export const SPAN: Record<PanelSpan, string> = {
    sixth: 'col-span-6 @2xl/dashboard:col-span-4 @4xl/dashboard:col-span-2',
    quarter: 'col-span-6 @4xl/dashboard:col-span-3',
    third: 'col-span-12 @4xl/dashboard:col-span-4',
    half: 'col-span-12 @4xl/dashboard:col-span-6',
    'two-thirds': 'col-span-12 @4xl/dashboard:col-span-8',
    full: 'col-span-full',
}

export const PANEL_STATE_WORDS: PanelStateWords = { failed: 'This panel could not load.', retry: 'Retry', stale: 'Not up to date' }

/** Where a catalog holds the words of a failed or stale panel. */
export const PANEL_STATE_PART: WordsPart<PanelStateWords> = { id: 'panelState', words: PANEL_STATE_WORDS }

export const DASHBOARD_PANEL_WORDS: PanelWords = {
    expand: 'Expand',
    menu: 'Panel actions',
    empty: 'No data for this range.',
    ...PANEL_STATE_WORDS,
}

/** Where a catalog holds a dashboard panel's words. */
export const DASHBOARD_PANEL_PART: WordsPart<PanelWords> = { id: 'dashboardPanel', words: DASHBOARD_PANEL_WORDS, from: [PANEL_STATE_PART] }

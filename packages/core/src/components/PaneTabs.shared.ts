import type { WordMessages, WordsPart } from '../lib/words'
import type { PaneTabsWords } from './PaneTabs'

export const PANE_TABS_WORDS: PaneTabsWords = {
    add: 'Add a tab',
    menu: 'More actions',
    close: (label) => `Close ${label}`,
}

/** Where a catalog holds the words of a pane's tabs, and the arguments its phrases name. */
export const PANE_TABS_PART: WordsPart<PaneTabsWords> = { id: 'paneTabs', words: PANE_TABS_WORDS, args: { close: 'label' } }

/** A pane's tabs' phrases as ICU messages in English, for the catalog. */
export const PANE_TABS_MESSAGES: WordMessages<PaneTabsWords> = {
    close: 'Close {label}',
}

/**
 * The id of the tab `id` among the tabs that control the panel `panelId`. Use it for a panel that
 * the app draws, which the shown tab must label.
 */
export const paneTabId = (panelId: string, id: string) => `${panelId}-tab-${id}`

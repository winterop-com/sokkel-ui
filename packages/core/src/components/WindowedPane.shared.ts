import type { WordsPart } from '../lib/words'
import type { WindowedPaneWords } from './WindowedPane'

export const WINDOWED_PANE_WORDS: WindowedPaneWords = {
    expand: 'Expand',
    close: 'Close',
    away: 'Shown in a window.',
}

/** Where a catalog holds a windowed pane's words. */
export const WINDOWED_PANE_PART: WordsPart<WindowedPaneWords> = { id: 'windowedPane', words: WINDOWED_PANE_WORDS }

import type { WordsPart } from '../lib/words'
import type { SidePanelWords } from './SidePanel'

export const SIDE_PANEL_WORDS: SidePanelWords = { resize: 'Resize the side panel' }

/** Where a catalog holds a side panel's words. */
export const SIDE_PANEL_PART: WordsPart<SidePanelWords> = { id: 'sidePanel', words: SIDE_PANEL_WORDS }

import { writeCount } from '../../lib/numbers'
import type { WordsPart, WordMessages } from '../../lib/words'
import type { BoardChecklistWords, BoardItemPanelWords } from './BoardItemPanel'

export const BOARD_CHECKLIST_WORDS: BoardChecklistWords = {
    title: (done, total) => `Checklist ${writeCount(done)}/${writeCount(total)}`,
    progress: 'Checklist done',
}

/** Where a catalog holds a board item's checklist's words, and the arguments its phrases name. */
export const BOARD_CHECKLIST_PART: WordsPart<BoardChecklistWords> = {
    id: 'boardChecklist',
    words: BOARD_CHECKLIST_WORDS,
    args: { title: 'done total' },
}

/** A board item's checklist's phrases as ICU messages in English, for the catalog. */
export const BOARD_CHECKLIST_MESSAGES: WordMessages<BoardChecklistWords> = { title: 'Checklist {done}/{total}' }

export const BOARD_ITEM_PANEL_WORDS: Omit<BoardItemPanelWords, 'checklist'> = {
    description: 'Description',
    fields: 'Fields',
    activity: 'Activity',
}

/** Where a catalog holds a board item panel's words. */
export const BOARD_ITEM_PANEL_PART: WordsPart<Omit<BoardItemPanelWords, 'checklist'>> = {
    id: 'boardItemPanel',
    words: BOARD_ITEM_PANEL_WORDS,
}

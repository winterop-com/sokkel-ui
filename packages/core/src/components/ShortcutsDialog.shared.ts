import type { WordsPart } from '../lib/words'
import type { ShortcutsDialogWords } from './ShortcutsDialog'

export { applePlatform } from '../lib/keys'

export const SHORTCUTS_DIALOG_WORDS: ShortcutsDialogWords = {
    title: 'Keyboard shortcuts',
    general: 'General',
    sequence: 'then',
}

/** Where a catalog holds a shortcuts dialog's words. */
export const SHORTCUTS_DIALOG_PART: WordsPart<ShortcutsDialogWords> = { id: 'shortcutsDialog', words: SHORTCUTS_DIALOG_WORDS }

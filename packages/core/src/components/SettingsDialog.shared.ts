import { SETTINGS_WORDS, SETTINGS_PART } from './settings-parts.shared'
import type { WordsPart } from '../lib/words'
import type { SettingsDialogWords } from './SettingsDialog'

export { filterSettings } from './settings-parts.shared'

/** A settings dialog's own words in English; a dialog with words of its own starts from these. */
export const SETTINGS_DIALOG_WORDS: SettingsDialogWords = { ...SETTINGS_WORDS, close: 'Close', back: 'Back' }

/** Where a catalog holds a settings dialog's words. */
export const SETTINGS_DIALOG_PART: WordsPart<SettingsDialogWords> = {
    id: 'settingsDialog',
    words: SETTINGS_DIALOG_WORDS,
    from: [SETTINGS_PART],
}

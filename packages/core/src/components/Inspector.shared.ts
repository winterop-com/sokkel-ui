import type { WordsPart } from '../lib/words'
import type { InspectorWords } from './Inspector'

export const INSPECTOR_WORDS: InspectorWords = {
    menu: 'More actions',
    close: 'Close',
    resize: 'Resize the panel',
    copy: 'Copy',
    copied: 'Copied',
}

/** Where a catalog holds an inspector's words. */
export const INSPECTOR_PART: WordsPart<InspectorWords> = { id: 'inspector', words: INSPECTOR_WORDS }

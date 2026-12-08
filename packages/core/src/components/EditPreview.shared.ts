import type { WordsPart } from '../lib/words'
import type { EditPreviewWords } from './EditPreview'

export const EDIT_PREVIEW_WORDS: EditPreviewWords = {
    edit: 'Edit',
    preview: 'Preview',
    switch: 'Show',
    resize: 'Resize the editor and its preview',
}

/** Where a catalog holds an editor and preview's words. */
export const EDIT_PREVIEW_PART: WordsPart<EditPreviewWords> = { id: 'editPreview', words: EDIT_PREVIEW_WORDS }

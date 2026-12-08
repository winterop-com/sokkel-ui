import type { WordsPart } from '../lib/words'
import type { PromptDialogWords } from './PromptDialog'

export const PROMPT_DIALOG_WORDS: PromptDialogWords = {
    submit: 'Submit',
    submitting: 'Submitting',
    cancel: 'Cancel',
    empty: 'Fill in the field first.',
    failed: 'Could not submit. Try again.',
}

/** Where a catalog holds a prompt dialog's words. */
export const PROMPT_DIALOG_PART: WordsPart<PromptDialogWords> = { id: 'promptDialog', words: PROMPT_DIALOG_WORDS }

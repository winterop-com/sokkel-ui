import type { WordsPart, WordMessages } from '../lib/words'
import type { TypedConfirmWords } from './TypedConfirmDialog'

export const TYPED_CONFIRM_WORDS: TypedConfirmWords = {
    prompt: (code) => <>Type {code} to confirm.</>,
    why: 'Type the code to confirm.',
    cancel: 'Cancel',
}

/** Where a catalog holds a typed confirm dialog's words. */
export const TYPED_CONFIRM_PART: WordsPart<TypedConfirmWords> = {
    id: 'typedConfirm',
    words: TYPED_CONFIRM_WORDS,
    args: { prompt: 'code' },
}

/** A typed confirm dialog's phrases as ICU messages in English, for the catalog. */
export const TYPED_CONFIRM_MESSAGES: WordMessages<TypedConfirmWords> = { prompt: 'Type {code} to confirm.' }

import { FIELD_WORDS, FIELD_PART } from './Field.shared'
import type { WordsPart, WordMessages } from '../lib/words'
import type { SecretFieldWords } from './SecretField'

export const SECRET_FIELD_WORDS: SecretFieldWords = {
    ...FIELD_WORDS,
    set: 'Set',
    setWhen: (when) => <>Set {when}</>,
    replace: 'Replace',
    replaceLabel: (label) => `Replace ${label}`,
    cancel: 'Cancel',
    show: 'Show',
    hide: 'Hide',
}

/** Where a catalog holds a secret field's words. */
export const SECRET_FIELD_PART: WordsPart<SecretFieldWords> = {
    id: 'secretField',
    words: SECRET_FIELD_WORDS,
    from: [FIELD_PART],
    args: { setWhen: 'when', replaceLabel: 'label' },
}

/** A secret field's phrases as ICU messages in English, for the catalog. */
export const SECRET_FIELD_MESSAGES: WordMessages<SecretFieldWords> = { setWhen: 'Set {when}', replaceLabel: 'Replace {label}' }

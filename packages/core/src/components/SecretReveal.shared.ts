import type { WordsPart } from '../lib/words'
import type { SecretRevealWords } from './SecretReveal'

export const SECRET_REVEAL_WORDS: SecretRevealWords = {
    secret: 'Secret',
    warning: 'Copy it now. It will not be shown again.',
    copy: 'Copy',
    copied: 'Copied',
}

/** Where a catalog holds a secret reveal's words. */
export const SECRET_REVEAL_PART: WordsPart<SecretRevealWords> = { id: 'secretReveal', words: SECRET_REVEAL_WORDS }

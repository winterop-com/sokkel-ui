import type { WordMessages, WordsPart } from '../lib/words'
import type { PhoneNumberWords } from './PhoneNumber'

export const PHONE_NUMBER_WORDS: PhoneNumberWords = {
    call: (phone) => `Call ${phone}`,
}

/** Where a catalog holds a phone number's words, and the arguments its phrases name. */
export const PHONE_NUMBER_PART: WordsPart<PhoneNumberWords> = {
    id: 'phoneNumber',
    words: PHONE_NUMBER_WORDS,
    args: { call: 'phone' },
}

/** A phone number's phrases as ICU messages in English, for the catalog. */
export const PHONE_NUMBER_MESSAGES: WordMessages<PhoneNumberWords> = {
    call: 'Call {phone}',
}

/**
 * The `tel:` address of a number written for a reader: its leading plus, its digits, and the
 * pause and tone marks a dialer reads (`*`, `#`, `,` and `;`), the spaces, dashes, dots and
 * parentheses between them taken out.
 */
export function telHref(number: string): string {
    const trimmed = number.trim()
    const plus = trimmed.startsWith('+') ? '+' : ''
    return `tel:${plus}${trimmed.replace(/[^\d*#,;]/g, '')}`
}

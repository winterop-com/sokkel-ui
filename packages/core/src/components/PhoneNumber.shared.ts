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
 * The `tel:` address of a number in the form that people read. It keeps the plus at the start, the
 * digits, and the pause and tone marks that a dialer reads (`*`, `#`, `,` and `;`). It removes the
 * spaces, dashes, dots and parentheses.
 */
export function telHref(number: string): string {
    const trimmed = number.trim()
    const plus = trimmed.startsWith('+') ? '+' : ''
    return `tel:${plus}${trimmed.replace(/[^\d*#,;]/g, '')}`
}

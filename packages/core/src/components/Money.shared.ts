import type { WordsPart, WordMessages } from '../lib/words'
import type { MoneyWords } from './Money'

export const MONEY_WORDS: MoneyWords = {
    was: (was, now) => `Was ${was}, now ${now}`,
}

/** Where a catalog holds a sum's words, and the arguments its phrases name. */
export const MONEY_PART: WordsPart<MoneyWords> = {
    id: 'money',
    words: MONEY_WORDS,
    args: { was: 'was now' },
}

/** A sum's phrases as ICU messages in English, for the catalog. */
export const MONEY_MESSAGES: WordMessages<MoneyWords> = {
    was: 'Was {was}, now {now}',
}

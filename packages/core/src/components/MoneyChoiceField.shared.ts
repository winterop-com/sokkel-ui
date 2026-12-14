import type { WordsPart } from '../lib/words'
import type { MoneyChoiceFieldWords } from './MoneyChoiceField'

export const MONEY_CHOICE_FIELD_WORDS: MoneyChoiceFieldWords = {
    other: 'Other',
    amount: 'Other amount',
}

/** Where a catalog holds a money choice field's words. */
export const MONEY_CHOICE_FIELD_PART: WordsPart<MoneyChoiceFieldWords> = {
    id: 'moneyChoiceField',
    words: MONEY_CHOICE_FIELD_WORDS,
}

import { PERIOD_ISSUE_WORDS, PERIOD_LABEL_WORDS, PERIOD_ISSUE_PART, PERIOD_LABEL_PART } from '../lib/periods'
import { ISSUE_WORDS, ISSUE_PART } from './IssueMark.shared'
import type { WordsPart } from '../lib/words'
import type { PeriodPickerWords } from './PeriodPicker'

export const PERIOD_PICKER_WORDS: PeriodPickerWords = {
    ...PERIOD_ISSUE_WORDS,
    ...PERIOD_LABEL_WORDS,
    ...ISSUE_WORDS,
    other: 'Other period',
    typed: 'Period id',
    placeholder: 'Choose a period',
}

/** Where a catalog holds a period picker's words. */
export const PERIOD_PICKER_PART: WordsPart<PeriodPickerWords> = {
    id: 'periodPicker',
    words: PERIOD_PICKER_WORDS,
    from: [PERIOD_ISSUE_PART, PERIOD_LABEL_PART, ISSUE_PART],
}

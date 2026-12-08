import { writeCount } from '../lib/numbers'
import { FIELD_WORDS, FIELD_PART } from './Field.shared'
import type { WordsPart, WordMessages } from '../lib/words'
import type { CronFieldWords } from './CronField'

export const CRON_FIELD_WORDS: CronFieldWords = {
    label: 'Schedule',
    invalid: 'Not a cron expression',
    invalidDetail: 'Five fields: minute, hour, day of the month, month, weekday. As in 0 2 * * 1-5.',
    next: (count) => `Next ${writeCount(count)} runs`,
    zone: 'UTC',
    never: 'Never runs',
    checking: 'Checking',
    paused: 'Paused, so no runs are coming',
    missing: 'Enter a schedule',
    ...FIELD_WORDS,
}

/** Where a catalog holds a cron field's words, and the arguments its phrases name. */
export const CRON_FIELD_PART: WordsPart<CronFieldWords> = {
    id: 'cronField',
    words: CRON_FIELD_WORDS,
    args: { next: 'count' },
    from: [FIELD_PART],
}

/** A cron field's phrases as ICU messages in English, for the catalog. */
export const CRON_FIELD_MESSAGES: WordMessages<CronFieldWords> = { next: 'Next {count} runs' }

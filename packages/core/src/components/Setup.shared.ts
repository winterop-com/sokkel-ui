import type { WordsPart } from '../lib/words'
import type { SetupWords } from './Setup'

export const SETUP_WORDS: SetupWords = {
    title: 'Set up',
    fields: 'This installation',
    account: 'Your account',
    submit: 'Finish setup',
    busy: 'Setting up',
}

/** Where a catalog holds a setup screen's words; the fields' own words are `SignUp`'s. */
export const SETUP_PART: WordsPart<SetupWords> = { id: 'setup', words: SETUP_WORDS }

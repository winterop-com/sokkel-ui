import type { WordsPart } from '../lib/words'
import type { Scheme } from '../lib/appearance'
import type { SchemeChoiceWords } from './SchemeChoice'

export const SCHEME_CHOICE_WORDS: SchemeChoiceWords = { scheme: 'Scheme', system: 'System', light: 'Light', dark: 'Dark' }

/** Where a catalog holds a scheme choice's words. */
export const SCHEME_CHOICE_PART: WordsPart<SchemeChoiceWords> = { id: 'schemeChoice', words: SCHEME_CHOICE_WORDS }

/** The schemes in the order offered when not given: the default, following the device, first. */
export const SCHEMES_OFFERED: readonly Scheme[] = ['system', 'light', 'dark']

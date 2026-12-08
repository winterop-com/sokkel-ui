import type { WordsPart } from '../lib/words'
import type { ThemeCardsWords } from './ThemeCards'

export const THEME_CARDS_WORDS: ThemeCardsWords = { theme: 'Theme' }

/** Where a catalog holds theme cards' words. */
export const THEME_CARDS_PART: WordsPart<ThemeCardsWords> = { id: 'themeCards', words: THEME_CARDS_WORDS }

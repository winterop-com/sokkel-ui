import type { WordsPart } from '../lib/words'
import type { TopBarWords } from './TopBar'

/** The top bar's own words in English; a bar with words of its own starts from these. */
export const TOP_BAR_WORDS: TopBarWords = { search: 'Search', palette: 'Open the command palette', trail: 'Where you are' }

/** Where a catalog holds a top bar's words. */
export const TOP_BAR_PART: WordsPart<TopBarWords> = { id: 'topBar', words: TOP_BAR_WORDS }

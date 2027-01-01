import type { WordsPart } from '../lib/words'
import type { TopBarWords } from './TopBar'

/** The English words of the top bar. A bar with its own words starts from these. */
export const TOP_BAR_WORDS: TopBarWords = {
    search: 'Search',
    palette: 'Open the command palette',
    trail: 'Where you are',
    hideSidebar: 'Hide the sidebar',
    showSidebar: 'Show the sidebar',
}

/** Where a catalog holds a top bar's words. */
export const TOP_BAR_PART: WordsPart<TopBarWords> = { id: 'topBar', words: TOP_BAR_WORDS }

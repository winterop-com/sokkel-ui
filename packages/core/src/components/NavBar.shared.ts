import type { WordsPart } from '../lib/words'
import type { NavBarWords } from './NavBar'

export const NAV_BAR_WORDS: NavBarWords = {
    menu: 'Open the navigation',
    navigation: 'Main',
}

/** Where a catalog holds a navigation bar's words. */
export const NAV_BAR_PART: WordsPart<NavBarWords> = { id: 'navBar', words: NAV_BAR_WORDS }

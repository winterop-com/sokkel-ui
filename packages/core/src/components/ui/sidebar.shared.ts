import type { WordsPart } from '../../lib/words'
import type { SidebarWords } from './sidebar'

export const SIDEBAR_WORDS: SidebarWords = { toggle: 'Toggle sidebar', title: 'Sidebar', description: 'Displays the mobile sidebar.' }

/** Where a catalog holds a sidebar's words. */
export const SIDEBAR_PART: WordsPart<SidebarWords> = { id: 'sidebar', words: SIDEBAR_WORDS }

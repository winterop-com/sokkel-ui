import type { WordsPart, WordMessages } from '../lib/words'
import type { PaletteSearchWords, CommandPaletteWords } from './CommandPalette'

/** The English words of the search in the palette. A search with its own words starts from these. */
export const PALETTE_SEARCH_WORDS: PaletteSearchWords = {
    searching: 'Searching',
    failed: () => 'The search did not answer.',
    retry: 'Retry',
    seeAll: (query) => `See all results for “${query}”`,
}

/** Where a catalog holds the words of the search in a command palette, and the arguments its phrases name. */
export const PALETTE_SEARCH_PART: WordsPart<PaletteSearchWords> = {
    id: 'paletteSearch',
    words: PALETTE_SEARCH_WORDS,
    args: { failed: '', seeAll: 'query' },
}

/** The phrases of the search in a command palette as ICU messages in English, for the catalog. */
export const PALETTE_SEARCH_MESSAGES: WordMessages<PaletteSearchWords> = {
    failed: 'The search did not answer.',
    seeAll: 'See all results for “{query}”',
}

/** The English words of the palette. A palette with its own words starts from these. */
export const COMMAND_PALETTE_WORDS: CommandPaletteWords = {
    placeholder: 'Search or run a command',
    empty: 'No command matches.',
    title: 'Command palette',
    close: 'Close',
    open: 'Open',
    palette: 'Command palette',
    sequence: 'then',
    running: 'Running',
    refused: 'The command did not run.',
    stopWaiting: 'Stop waiting',
}

/** Where a catalog holds a command palette's words. */
export const COMMAND_PALETTE_PART: WordsPart<CommandPaletteWords> = { id: 'commandPalette', words: COMMAND_PALETTE_WORDS }

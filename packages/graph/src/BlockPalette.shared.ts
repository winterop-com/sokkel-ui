import type { WordsPart } from '@winterop-com/sokkel-ui/lib/words'
import type { BlockPaletteWords } from './BlockPalette'

export const BLOCK_PALETTE_WORDS: BlockPaletteWords = {
    label: 'Blocks',
    search: 'Search blocks',
    none: 'No block matches',
    hint: 'Drag a block onto the canvas, or click it to add it after the chosen step.',
    clear: 'Clear the search',
}

/** Where a catalog holds a block palette's words. */
export const BLOCK_PALETTE_PART: WordsPart<BlockPaletteWords> = { id: 'blockPalette', words: BLOCK_PALETTE_WORDS }

import type { WordsPart } from '@winterop-com/sokkel-ui/lib/words'
import type { BlockPickerWords } from './BlockPicker'

export const BLOCK_PICKER_WORDS: BlockPickerWords = {
    search: 'Find a block',
    list: 'Blocks',
    none: 'No block matches',
    nothing: 'No block fits here',
    loading: 'Reading the blocks',
}

/** Where a catalog holds a block picker's words. */
export const BLOCK_PICKER_PART: WordsPart<BlockPickerWords> = { id: 'blockPicker', words: BLOCK_PICKER_WORDS }

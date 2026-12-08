import type { WordsPart } from '../../lib/words'
import type { IOCardWords } from './IOCard'

export const IO_CARD_WORDS: IOCardWords = {
    input: 'Input',
    output: 'Output',
    schema: 'Schema',
    example: 'Example',
    menu: 'More actions',
    none: 'Nothing.',
}

/** Where a catalog holds an input and output card's words. */
export const IO_CARD_PART: WordsPart<IOCardWords> = { id: 'ioCard', words: IO_CARD_WORDS }

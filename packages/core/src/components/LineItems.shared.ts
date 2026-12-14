import type { WordsPart } from '../lib/words'
import type { LineItemsWords } from './LineItems'

export const LINE_ITEMS_WORDS: LineItemsWords = {
    total: 'Total',
}

/** Where a catalog holds line items' words. */
export const LINE_ITEMS_PART: WordsPart<LineItemsWords> = {
    id: 'lineItems',
    words: LINE_ITEMS_WORDS,
}

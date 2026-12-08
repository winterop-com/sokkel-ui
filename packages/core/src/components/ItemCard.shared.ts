import type { WordsPart } from '../lib/words'
import type { ItemCardWords } from './ItemCard'

export const ITEM_CARD_WORDS: ItemCardWords = {
    menu: 'More actions',
}

/** Where a catalog holds an item card's words. */
export const ITEM_CARD_PART: WordsPart<ItemCardWords> = { id: 'itemCard', words: ITEM_CARD_WORDS }

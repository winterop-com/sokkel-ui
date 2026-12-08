import type { WordsPart } from '../lib/words'
import type { TextLinkWords } from './TextLink'

export const TEXT_LINK_WORDS: TextLinkWords = {
    newTab: 'opens in a new tab',
}

/** Where a catalog holds a text link's words. */
export const TEXT_LINK_PART: WordsPart<TextLinkWords> = { id: 'textLink', words: TEXT_LINK_WORDS }

import type { WordsPart } from '../lib/words'
import type { ApiLinkWords } from './ApiLink'

export const API_LINK_WORDS: ApiLinkWords = { copy: 'Copy the request', copied: 'Copied', opens: 'opens in a new tab' }

/** Where a catalog holds an API link's words. */
export const API_LINK_PART: WordsPart<ApiLinkWords> = { id: 'apiLink', words: API_LINK_WORDS }

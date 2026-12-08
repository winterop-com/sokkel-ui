import type { WordsPart } from '../lib/words'
import type { BannerWords } from './Banner'

export const BANNER_WORDS: BannerWords = {
    dismiss: 'Dismiss',
}

/** Where a catalog holds a banner's words. */
export const BANNER_PART: WordsPart<BannerWords> = { id: 'banner', words: BANNER_WORDS }

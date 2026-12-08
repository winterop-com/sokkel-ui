import type { WordsPart } from '../../lib/words'
import type { CarouselWords } from './carousel'

export const CAROUSEL_WORDS: CarouselWords = { carousel: 'carousel', slide: 'slide', previous: 'Previous slide', next: 'Next slide' }

/** Where a catalog holds a carousel's words. */
export const CAROUSEL_PART: WordsPart<CarouselWords> = { id: 'carousel', words: CAROUSEL_WORDS }

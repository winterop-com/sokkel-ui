import type { WordsPart } from '@winterop-com/sokkel-ui/lib/words'
import type { ComparisonSlideWords } from './ComparisonSlide'

export const COMPARISON_SLIDE_WORDS: ComparisonSlideWords = {
    before: 'Before',
    after: 'After',
}

/** Where a catalog holds a comparison slide's words. */
export const COMPARISON_SLIDE_PART: WordsPart<ComparisonSlideWords> = { id: 'comparisonSlide', words: COMPARISON_SLIDE_WORDS }

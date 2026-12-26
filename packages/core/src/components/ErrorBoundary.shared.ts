import type { WordsPart } from '../lib/words'
import type { ErrorBoundaryWords } from './ErrorBoundary'

/** The words of a caught failure in English. */
export const ERROR_BOUNDARY_WORDS: ErrorBoundaryWords = {
    heading: 'This page could not be drawn',
    retry: 'Try again',
}

/** Where a catalog holds a caught failure's words. */
export const ERROR_BOUNDARY_PART: WordsPart<ErrorBoundaryWords> = { id: 'errorBoundary', words: ERROR_BOUNDARY_WORDS }

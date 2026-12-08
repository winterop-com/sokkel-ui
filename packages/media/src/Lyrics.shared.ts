import type { WordsPart } from '@winterop-com/sokkel-ui/lib/words'
import type { LyricsWords } from './Lyrics'

export const LYRICS_WORDS: LyricsWords = { label: 'Lyrics', none: 'No lyrics' }

/** Where a catalog holds the lyrics' words. */
export const LYRICS_PART: WordsPart<LyricsWords> = { id: 'lyrics', words: LYRICS_WORDS }

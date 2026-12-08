import { writeCount } from '@winterop-com/sokkel-ui/lib/numbers'
import type { WordsPart, WordMessages } from '@winterop-com/sokkel-ui/lib/words'
import type { UpNextWords } from './UpNext'

export const UP_NEXT_WORDS: UpNextWords = {
    heading: 'Up next',
    playNow: 'Play now',
    cancel: 'Cancel',
    playingIn: (seconds) => `Playing in ${writeCount(seconds)} s`,
}

/** Where a catalog holds an up-next card's words, and the arguments its phrases name. */
export const UP_NEXT_PART: WordsPart<UpNextWords> = { id: 'upNext', words: UP_NEXT_WORDS, args: { playingIn: 'seconds' } }

/** An up-next card's phrases as ICU messages in English, for the catalog. */
export const UP_NEXT_MESSAGES: WordMessages<UpNextWords> = { playingIn: 'Playing in {seconds} s' }

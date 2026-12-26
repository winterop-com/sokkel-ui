import type { WordsPart, WordMessages } from '@winterop-com/sokkel-ui/lib/words'
import type { TranscriptWords, TranscriptLine } from './Transcript'

export const TRANSCRIPT_WORDS: TranscriptWords = {
    label: 'Transcript',
    none: 'No transcript',
    seek: (time, text) => `Play from ${time}: ${text}`,
}

/** Where a catalog holds a transcript's words, and the arguments its phrases name. */
export const TRANSCRIPT_PART: WordsPart<TranscriptWords> = { id: 'transcript', words: TRANSCRIPT_WORDS, args: { seek: 'time text' } }

/** A transcript's phrases as ICU messages in English, for the catalog. */
export const TRANSCRIPT_MESSAGES: WordMessages<TranscriptWords> = { seek: 'Play from {time}: {text}' }

/** The index of the current line at `position`: the last line that has started, or -1 before the first. */
export function transcriptLineAt(lines: readonly TranscriptLine[], position: number): number {
    let found = -1
    for (let index = 0; index < lines.length; index += 1) {
        if (lines[index].start > position) break
        found = index
    }
    return found
}

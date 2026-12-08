import type { WordsPart } from '../../lib/words'
import type { AudioScrubberWords } from './waveform'

export const AUDIO_SCRUBBER_WORDS: AudioScrubberWords = { label: 'Seek' }

/** Where a catalog holds the words an audio scrubber says. */
export const AUDIO_SCRUBBER_PART: WordsPart<AudioScrubberWords> = { id: 'audioScrubber', words: AUDIO_SCRUBBER_WORDS }

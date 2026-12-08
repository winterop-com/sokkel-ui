import type { WordsPart } from '../../lib/words'
import type { SpeakState, SpeakPress, SpeakButtonWords } from './SpeakButton'

/** What a press does in `state`, with the audio fetched before or not; after a failure it fetches again. */
export function speakPress(state: SpeakState, kept: boolean): SpeakPress {
    if (state === 'loading') return 'cancel'
    if (state === 'playing') return 'stop'
    return kept && state !== 'error' ? 'play' : 'load'
}

export const SPEAK_BUTTON_WORDS: SpeakButtonWords = {
    speak: 'Read aloud',
    loading: 'Loading the audio',
    stop: 'Stop',
    failed: 'The audio could not be played',
    retry: 'Try again',
}

/** Where a catalog holds a speak button's words. */
export const SPEAK_BUTTON_PART: WordsPart<SpeakButtonWords> = { id: 'speakButton', words: SPEAK_BUTTON_WORDS }

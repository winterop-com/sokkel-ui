import type { WordsPart } from '../../lib/words'
import type { SpeakState, SpeakPress, SpeakButtonWords } from './SpeakButton'

/** The effect of a press in `state`. `kept` tells whether the audio is already fetched. After a failure, a press fetches it again. */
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

import type { WordsPart } from '../../lib/words'
import type { AudioPlayerWords } from './AudioPlayer'

export const AUDIO_PLAYER_WORDS: AudioPlayerWords = {
    play: 'Play',
    pause: 'Pause',
    seek: 'Seek',
}

/** Where a catalog holds an audio player's words. */
export const AUDIO_PLAYER_PART: WordsPart<AudioPlayerWords> = { id: 'audioPlayer', words: AUDIO_PLAYER_WORDS }

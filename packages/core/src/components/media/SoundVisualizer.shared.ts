import type { WordsPart } from '../../lib/words'
import type { SoundVisualizerWords } from './SoundVisualizer'

export const SOUND_VISUALIZER_WORDS: SoundVisualizerWords = { label: 'Sound' }

/** Where a catalog holds the words a sound visualizer says. */
export const SOUND_VISUALIZER_PART: WordsPart<SoundVisualizerWords> = { id: 'soundVisualizer', words: SOUND_VISUALIZER_WORDS }

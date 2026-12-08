import type { WordsPart } from '../../lib/words'
import type { BarVisualizerWords } from './bar-visualizer'

export const BAR_VISUALIZER_WORDS: BarVisualizerWords = { label: 'Voice level' }

/** Where a catalog holds the words a voice level says. */
export const BAR_VISUALIZER_PART: WordsPart<BarVisualizerWords> = { id: 'barVisualizer', words: BAR_VISUALIZER_WORDS }

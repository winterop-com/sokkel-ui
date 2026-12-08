import type { WordsPart } from '@winterop-com/sokkel-ui/lib/words'
import type { PeriodSliderWords } from './PeriodSlider'

export const PERIOD_SLIDER_WORDS: PeriodSliderWords = { previous: 'Previous period', next: 'Next period', play: 'Play', pause: 'Pause' }

/** Where a catalog holds a period slider's words. */
export const PERIOD_SLIDER_PART: WordsPart<PeriodSliderWords> = { id: 'periodSlider', words: PERIOD_SLIDER_WORDS }

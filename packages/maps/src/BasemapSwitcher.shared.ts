import type { WordsPart } from '@winterop-com/sokkel-ui/lib/words'
import type { BasemapWords } from './BasemapSwitcher'

export const BASEMAP_WORDS: BasemapWords = { label: 'Basemap' }

/** Where a catalog holds a basemap choice's words. */
export const BASEMAP_PART: WordsPart<BasemapWords> = { id: 'basemap', words: BASEMAP_WORDS }

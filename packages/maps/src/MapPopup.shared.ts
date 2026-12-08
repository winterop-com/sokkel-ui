import type { WordsPart } from '@winterop-com/sokkel-ui/lib/words'
import type { MapPopupWords } from './MapPopup'

export const MAP_POPUP_WORDS: MapPopupWords = { close: 'Close' }

/** Where a catalog holds a map popup's words. */
export const MAP_POPUP_PART: WordsPart<MapPopupWords> = { id: 'mapPopup', words: MAP_POPUP_WORDS }

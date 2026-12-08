import type { WordsPart } from '@winterop-com/sokkel-ui/lib/words'
import type { MapGoToWords } from './MapGoTo'

export const MAP_GO_TO_WORDS: MapGoToWords = {
    label: 'Go to coordinates',
    placeholder: 'Lat, lon',
    go: 'Go',
    invalid: 'Write a position as latitude, longitude.',
}

/** Where a catalog holds a go-to field's words. */
export const MAP_GO_TO_PART: WordsPart<MapGoToWords> = { id: 'mapGoTo', words: MAP_GO_TO_WORDS }

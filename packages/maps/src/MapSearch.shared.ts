import type { WordsPart } from '@winterop-com/sokkel-ui/lib/words'
import type { SearchGroup } from '@winterop-com/sokkel-ui/Search'
import type { MapPlace, MapSearchWords } from './MapSearch'

export const MAP_SEARCH_WORDS: MapSearchWords = {
    placeholder: 'Search places',
    places: 'Places',
}

/** Where a catalog holds a place search's words. */
export const MAP_SEARCH_PART: WordsPart<MapSearchWords> = { id: 'mapSearch', words: MAP_SEARCH_WORDS }

/** The places from a search as one group of results, below its heading. */
export function placeGroups(places: readonly MapPlace[], title: string): SearchGroup[] {
    return [{ kind: 'places', title, results: places }]
}

import type { WordsPart } from '@winterop-com/sokkel-ui/lib/words'
import type { MapLayerListWords } from './MapLayerList'

export const MAP_LAYER_LIST_WORDS: MapLayerListWords = { show: 'Show layer', hide: 'Hide layer', opacity: 'Opacity', basemap: 'Basemap' }

/** Where a catalog holds a map layer list's words. */
export const MAP_LAYER_LIST_PART: WordsPart<MapLayerListWords> = { id: 'mapLayerList', words: MAP_LAYER_LIST_WORDS }

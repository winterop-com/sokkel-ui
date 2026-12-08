import type { WordsPart, WordMessages } from '@winterop-com/sokkel-ui/lib/words'
import type { MapCompassWords } from './MapCompass'

export const MAP_COMPASS_WORDS: MapCompassWords = {
    resetNorth: (bearing) => `Reset to north (bearing ${bearing})`,
}

/** Where a catalog holds a compass's words, and the arguments its phrases name. */
export const MAP_COMPASS_PART: WordsPart<MapCompassWords> = { id: 'mapCompass', words: MAP_COMPASS_WORDS, args: { resetNorth: 'bearing' } }

/** A compass's phrases as ICU messages in English, for the catalog. */
export const MAP_COMPASS_MESSAGES: WordMessages<MapCompassWords> = {
    resetNorth: 'Reset to north (bearing {bearing})',
}

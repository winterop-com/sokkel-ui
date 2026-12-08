import type { WordsPart, WordMessages } from '../lib/words'
import type { PictureZonesWords } from './PictureZones'

export const PICTURE_ZONES_WORDS: PictureZonesWords = {
    zones: 'Zones',
    point: (zone, place) => `Point ${place.toLocaleString('en-US')} of ${zone}`,
    drawing: 'Click to add points, then press Enter to finish',
}

/** Where a catalog holds a picture zones layer's words, and the arguments its phrases name. */
export const PICTURE_ZONES_PART: WordsPart<PictureZonesWords> = {
    id: 'pictureZones',
    words: PICTURE_ZONES_WORDS,
    args: { point: 'zone place' },
}

/** A picture zones layer's phrases as ICU messages in English, for the catalog. */
export const PICTURE_ZONES_MESSAGES: WordMessages<PictureZonesWords> = {
    point: 'Point {place, number} of {zone}',
}

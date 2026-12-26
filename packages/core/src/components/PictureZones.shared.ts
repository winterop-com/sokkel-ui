import type { WordsPart, WordMessages } from '../lib/words'
import type { PictureZonesWords } from './PictureZones'

export const PICTURE_ZONES_WORDS: PictureZonesWords = {
    zones: 'Zones',
    point: (zone, place) => `Point ${place.toLocaleString('en-US')} of ${zone}`,
    drawing: 'Click or press Enter to add points. Enter on the last point finishes',
    cursor: (across, down) => `Cursor at ${across.toLocaleString('en-US')}% across, ${down.toLocaleString('en-US')}% down`,
    placed: (place) => `Point ${place.toLocaleString('en-US')} placed`,
}

/** Where a catalog holds the words of a picture zones layer, and the arguments its phrases name. */
export const PICTURE_ZONES_PART: WordsPart<PictureZonesWords> = {
    id: 'pictureZones',
    words: PICTURE_ZONES_WORDS,
    args: { point: 'zone place', cursor: 'across down', placed: 'place' },
}

/** A picture zones layer's phrases as ICU messages in English, for the catalog. */
export const PICTURE_ZONES_MESSAGES: WordMessages<PictureZonesWords> = {
    point: 'Point {place, number} of {zone}',
    cursor: 'Cursor at {across, number}% across, {down, number}% down',
    placed: 'Point {place, number} placed',
}

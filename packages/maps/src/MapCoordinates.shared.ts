import type { WordsPart } from '@winterop-com/sokkel-ui/lib/words'
import { type DistanceUnit, roundScale, UNIT_SYMBOLS } from './geodesy'
import type { MapCoordinatesWords, ScaleBar } from './MapCoordinates'

export const MAP_COORDINATES_WORDS: MapCoordinatesWords = {
    label: 'Cursor position',
    offscreen: 'Offscreen',
    north: 'N',
    south: 'S',
    east: 'E',
    west: 'W',
}

/** Where a catalog holds a coordinate readout's words. */
export const MAP_COORDINATES_PART: WordsPart<MapCoordinatesWords> = { id: 'mapCoordinates', words: MAP_COORDINATES_WORDS }

/** The longest a scale bar is drawn, in pixels. */
const SCALE_WIDTH = 96

/**
 * The scale bar for a map on which `meters` are `pixels` wide across its middle. It is the longest round
 * length that fits in `maxWidth` pixels. The text is in the unit, or in meters below one kilometer.
 */
export function scaleBar(meters: number, pixels: number, unit: DistanceUnit, locale = 'en-US', maxWidth = SCALE_WIDTH): ScaleBar | null {
    if (!(meters > 0) || !(pixels > 0)) return null
    const perPixel = meters / pixels
    const round = roundScale(perPixel * maxWidth, unit)
    if (round.meters === 0) return null
    const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 3 }).format(round.value)
    return { width: Math.round(round.meters / perPixel), text: `${number} ${round.small ? 'm' : UNIT_SYMBOLS[unit]}` }
}

import type { WordsPart, WordMessages } from '../lib/words'
import { FIELD_WORDS, FIELD_PART } from './Field.shared'
import type { ColorPickerWords, ColorFieldWords } from './ColorField'

export const COLOR_PICKER_WORDS: ColorPickerWords = {
    area: 'Saturation and brightness',
    areaValue: (saturation, brightness) => `Saturation ${String(saturation)}%, brightness ${String(brightness)}%`,
    hue: 'Hue',
    alpha: 'Alpha',
    swatches: 'Swatches',
}

/** Where a catalog holds a color picker's words, and the arguments its phrases name. */
export const COLOR_PICKER_PART: WordsPart<ColorPickerWords> = {
    id: 'colorPicker',
    words: COLOR_PICKER_WORDS,
    args: { areaValue: 'saturation brightness' },
}

/** A color picker's phrases as ICU messages in English, for the catalog. */
export const COLOR_PICKER_MESSAGES: WordMessages<ColorPickerWords> = {
    areaValue: 'Saturation {saturation}%, brightness {brightness}%',
}

export const COLOR_FIELD_WORDS: ColorFieldWords = {
    ...FIELD_WORDS,
    ...COLOR_PICKER_WORDS,
    unreadable: 'Enter a color',
    example: 'Write six hex digits after #, or rgb(r, g, b).',
    pick: 'Choose a color',
    clear: 'Clear',
}

/** Where a catalog holds a color field's words. */
export const COLOR_FIELD_PART: WordsPart<ColorFieldWords> = {
    id: 'colorField',
    words: COLOR_FIELD_WORDS,
    args: { areaValue: 'saturation brightness' },
    from: [FIELD_PART, COLOR_PICKER_PART],
}

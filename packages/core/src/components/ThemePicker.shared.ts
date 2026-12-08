import type { WordsPart } from '../lib/words'
import type { ThemePickerWords } from './ThemePicker'

export const THEME_PICKER_WORDS: ThemePickerWords = {
    theme: 'Theme',
    scheme: 'Scheme',
    dark: 'Dark',
    light: 'Light',
    system: 'System',
    density: 'Density',
    regular: 'Regular',
    compact: 'Compact',
    textSize: 'Text size',
    small: 'Small',
    normal: 'Normal',
    large: 'Large',
    larger: 'Larger',
    corners: 'Corners',
    typeface: 'Typeface',
    motion: 'Motion',
    motionSystem: 'System',
    motionOn: 'On',
    motionOff: 'Off',
    themeHint: 'The colors of surfaces, lines, text and the accent.',
    schemeHint: 'Dark or light.',
    schemeSystemHint: 'Dark, light, or as the device is set.',
    densityHint: 'How much fits on a screen.',
    textSizeHint: 'How large the text is.',
    cornersHint: 'How round the corners are.',
    typefaceHint: 'The type the text is set in.',
    motionHint: 'Whether parts move as they open and change.',
}

/** Where a catalog holds a theme picker's words. */
export const THEME_PICKER_PART: WordsPart<ThemePickerWords> = { id: 'themePicker', words: THEME_PICKER_WORDS }

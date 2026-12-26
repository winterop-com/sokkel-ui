import type { TextFace, Measure } from './measure'

/** The classes for each face. A measurement reads its font from them. */
export const FACE_CLASS: Record<TextFace, string> = {
    title: 'font-sans text-graph-title font-semibold',
    'title-mono': 'font-mono text-graph-title font-semibold',
    'small-mono': 'font-mono text-graph-small',
    small: 'font-sans text-graph-small',
}

/** A width calculated from the number of characters, for use when it is not possible to measure a font. */
export const measureByCharacters: Measure = (text, face) =>
    text.length * (face === 'small-mono' || face === 'small' ? 11 : 12) * (face === 'title' || face === 'small' ? 0.62 : 0.6)

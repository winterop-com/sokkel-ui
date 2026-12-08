import type { TextFace, Measure } from './measure'

/** The classes each face is drawn with, which a measurement reads its font from. */
export const FACE_CLASS: Record<TextFace, string> = {
    title: 'font-sans text-graph-title font-semibold',
    'title-mono': 'font-mono text-graph-title font-semibold',
    'small-mono': 'font-mono text-graph-small',
    small: 'font-sans text-graph-small',
}

/** A width read off the characters, for where no font can be measured. */
export const measureByCharacters: Measure = (text, face) =>
    text.length * (face === 'small-mono' || face === 'small' ? 11 : 12) * (face === 'title' || face === 'small' ? 0.62 : 0.6)

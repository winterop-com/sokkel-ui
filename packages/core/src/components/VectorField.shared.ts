import type { WordsPart } from '../lib/words'
import type { VectorAxes, VectorAxis, VectorFieldWords } from './VectorField'

export const VECTOR_FIELD_WORDS: VectorFieldWords = {
    x: 'X',
    y: 'Y',
    z: 'Z',
    w: 'W',
}

/** Where a catalog holds a vector field's words. */
export const VECTOR_FIELD_PART: WordsPart<VectorFieldWords> = {
    id: 'vectorField',
    words: VECTOR_FIELD_WORDS,
}

/** Each axis tag's ground, in the axis colors 3D tools share: X red, Y green, Z blue, W violet. */
export const AXIS_TAG: Record<VectorAxis, string> = {
    x: 'bg-axis-x',
    y: 'bg-axis-y',
    z: 'bg-axis-z',
    w: 'bg-axis-w',
}

/** The columns the axes stand in: one row from the `md` breakpoint, and on a phone two axes side by side, three one under another and four two by two. */
export const VECTOR_COLUMNS: Record<VectorAxes, string> = {
    xy: 'grid-cols-2',
    xyz: 'grid-cols-1 md:grid-cols-3',
    xyzw: 'grid-cols-2 md:grid-cols-4',
}

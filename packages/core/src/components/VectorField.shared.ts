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

/** The background of each axis tag, in the axis colors that 3D tools share: X is red, Y is green, Z is blue and W is violet. */
export const AXIS_TAG: Record<VectorAxis, string> = {
    x: 'bg-axis-x',
    y: 'bg-axis-y',
    z: 'bg-axis-z',
    w: 'bg-axis-w',
}

/**
 * The columns of the axes. From the `md` breakpoint, they are in one row. On a phone, two axes are
 * side by side, three are one below the other, and four are in two rows of two.
 */
export const VECTOR_COLUMNS: Record<VectorAxes, string> = {
    xy: 'grid-cols-2',
    xyz: 'grid-cols-1 md:grid-cols-3',
    xyzw: 'grid-cols-2 md:grid-cols-4',
}

import type { WordsPart } from '../lib/words'
import type { VectorAxis, VectorFieldWords } from './VectorField'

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

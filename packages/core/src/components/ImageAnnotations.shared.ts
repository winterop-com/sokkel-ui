import type { WordsPart } from '../lib/words'
import type { ImageAnnotationsWords } from './ImageAnnotations'

export const IMAGE_ANNOTATIONS_WORDS: ImageAnnotationsWords = {
    draw: 'Drag on the picture to draw a box.',
}

/** Where a catalog holds the annotations' words. */
export const IMAGE_ANNOTATIONS_PART: WordsPart<ImageAnnotationsWords> = { id: 'imageAnnotations', words: IMAGE_ANNOTATIONS_WORDS }

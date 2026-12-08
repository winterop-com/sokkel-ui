import type { WordsPart, WordMessages } from '../lib/words'
import type { DetectionGalleryWords } from './DetectionGallery'

export const DETECTION_GALLERY_WORDS: DetectionGalleryWords = {
    open: (name, when) => `Go to ${name} at ${when}`,
}

/** Where a catalog holds a detection gallery's words, and the arguments its phrases name. */
export const DETECTION_GALLERY_PART: WordsPart<DetectionGalleryWords> = {
    id: 'detectionGallery',
    words: DETECTION_GALLERY_WORDS,
    args: { open: 'name when' },
}

/** A detection gallery's phrases as ICU messages in English, for the catalog. */
export const DETECTION_GALLERY_MESSAGES: WordMessages<DetectionGalleryWords> = {
    open: 'Go to {name} at {when}',
}

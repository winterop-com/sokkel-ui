import type { WordsPart } from '../lib/words'
import type { DetectionOverlayWords } from './DetectionOverlay'

export const DETECTION_OVERLAY_WORDS: DetectionOverlayWords = { detections: 'Detections', detection: 'Detection' }

/** Where a catalog holds a detection overlay's words. */
export const DETECTION_OVERLAY_PART: WordsPart<DetectionOverlayWords> = { id: 'detectionOverlay', words: DETECTION_OVERLAY_WORDS }

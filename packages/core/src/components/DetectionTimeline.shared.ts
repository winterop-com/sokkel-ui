import type { WordsPart, WordMessages } from '../lib/words'
import type { DetectionTimelineWords } from './DetectionTimeline'

export const DETECTION_TIMELINE_WORDS: DetectionTimelineWords = {
    timeline: 'Detections over time',
    alerts: 'Alerts',
    seek: (name, time) => `Go to ${name} at ${time}`,
    position: 'Time shown',
}

/** Where a catalog holds a detection timeline's words, and the arguments its phrases name. */
export const DETECTION_TIMELINE_PART: WordsPart<DetectionTimelineWords> = {
    id: 'detectionTimeline',
    words: DETECTION_TIMELINE_WORDS,
    args: { seek: 'name time' },
}

/** A detection timeline's phrases as ICU messages in English, for the catalog. */
export const DETECTION_TIMELINE_MESSAGES: WordMessages<DetectionTimelineWords> = {
    seek: 'Go to {name} at {time}',
}

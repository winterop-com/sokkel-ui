import type { WordsPart, WordMessages } from '../lib/words'
import type { CameraWallWords } from './CameraWall'

export const CAMERA_WALL_WORDS: CameraWallWords = {
    live: 'Live',
    recording: 'Recording',
    offline: 'Offline',
    connecting: 'Connecting',
    asleep: 'Asleep',
    wake: (name) => `View ${name} live`,
    detections: (count) => `${count.toLocaleString('en-US')} ${count === 1 ? 'detection' : 'detections'}`,
    enlarge: (name) => `Show ${name} large`,
}

/** Where a catalog holds a camera wall's words, and the arguments its phrases name. */
export const CAMERA_WALL_PART: WordsPart<CameraWallWords> = {
    id: 'cameraWall',
    words: CAMERA_WALL_WORDS,
    args: { detections: 'count', enlarge: 'name', wake: 'name' },
}

/** A camera wall's phrases as ICU messages in English, for the catalog. */
export const CAMERA_WALL_MESSAGES: WordMessages<CameraWallWords> = {
    detections: '{count, plural, one {# detection} other {# detections}}',
    enlarge: 'Show {name} large',
    wake: 'View {name} live',
}

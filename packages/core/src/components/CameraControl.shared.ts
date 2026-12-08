import type { WordsPart } from '../lib/words'
import type { CameraControlWords } from './CameraControl'

export const CAMERA_CONTROL_WORDS: CameraControlWords = {
    pad: 'Pan and tilt',
    up: 'Tilt up',
    down: 'Tilt down',
    left: 'Pan left',
    right: 'Pan right',
    upLeft: 'Up and left',
    upRight: 'Up and right',
    downLeft: 'Down and left',
    downRight: 'Down and right',
    home: 'Home',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    presets: 'Presets',
}

/** Where a catalog holds a camera control's words. */
export const CAMERA_CONTROL_PART: WordsPart<CameraControlWords> = { id: 'cameraControl', words: CAMERA_CONTROL_WORDS }

import type { WordsPart } from '../../lib/words'
import type { VideoPlayerWords } from './VideoPlayer'

export const VIDEO_PLAYER_WORDS: VideoPlayerWords = {
    play: 'Play',
    pause: 'Pause',
    mute: 'Mute',
    unmute: 'Unmute',
    volume: 'Volume',
    seek: 'Seek',
    speed: 'Playback speed',
    quality: 'Quality',
    soundTrack: 'Sound track',
    more: 'More',
    captions: 'Captions',
    captionsOff: 'Off',
    captionSize: 'Size',
    captionColor: 'Color',
    captionBackground: 'Background',
    captionEdge: 'Edge',
    captionColors: { white: 'White', yellow: 'Yellow', green: 'Green', cyan: 'Cyan', magenta: 'Magenta' },
    captionBackgrounds: { none: 'None', translucent: 'Translucent', solid: 'Solid' },
    captionEdges: { outline: 'Outline', shadow: 'Drop shadow', none: 'None' },
    pictureInPicture: 'Picture in picture',
    exitPictureInPicture: 'Exit picture in picture',
    fullscreen: 'Fullscreen',
    exitFullscreen: 'Exit fullscreen',
    back: 'Back 10 seconds',
    forward: 'Forward 10 seconds',
    previous: 'Previous',
    next: 'Next',
    retrying: 'Trying again',
    failed: 'The video could not be played',
    unsupported: 'This video cannot be played in this browser',
    retry: 'Retry',
    live: 'Live',
}

/** Where a catalog holds a video player's words. */
export const VIDEO_PLAYER_PART: WordsPart<VideoPlayerWords> = { id: 'videoPlayer', words: VIDEO_PLAYER_WORDS }

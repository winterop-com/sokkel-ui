import { writeCount } from '@winterop-com/sokkel-ui/lib/numbers'
import { formatRate } from '@winterop-com/sokkel-ui/media/MediaControls.shared'
import type { WordsPart, WordMessages } from '@winterop-com/sokkel-ui/lib/words'
import type { SoundVisualizerProps, SoundKind } from '@winterop-com/sokkel-ui/media/SoundVisualizer'
import { type ReactNode, cloneElement } from 'react'
import { isSoundVisualizer } from '@winterop-com/sokkel-ui/media/visualizer-mark'
import type { MediaBarWords } from './MediaBarParts'

export const MEDIA_BAR_WORDS: MediaBarWords = {
    play: 'Play',
    pause: 'Pause',
    previous: 'Previous',
    next: 'Next',
    previousChapter: 'Previous chapter',
    nextChapter: 'Next chapter',
    skipBack: (seconds) => `Back ${writeCount(seconds)} seconds`,
    skipForward: (seconds) => `Forward ${writeCount(seconds)} seconds`,
    speed: 'Playback speed',
    rate: formatRate,
    live: 'Live',
    shuffle: 'Shuffle',
    repeatOff: 'Repeat',
    repeatAll: 'Repeat all',
    repeatOne: 'Repeat one',
    mute: 'Mute',
    unmute: 'Unmute',
    volume: 'Volume',
    seek: 'Seek',
    resize: 'Resize the player',
    trackOf: (number, count) =>
        count === undefined ? `Track ${writeCount(number)}` : `Track ${writeCount(number)} of ${writeCount(count)}`,
    chapterOf: (number, count) =>
        count === undefined ? `Chapter ${writeCount(number)}` : `Chapter ${writeCount(number)} of ${writeCount(count)}`,
    fullscreen: 'Fullscreen',
    exitFullscreen: 'Exit fullscreen',
    nowPlaying: 'Now playing',
    lyrics: 'Lyrics',
    visualizerKind: 'Visualizer',
    spectrum: 'Spectrum',
    area: 'Area',
    wave: 'Wave',
    ring: 'Ring',
}

/** Where a catalog holds a media bar's words, and the arguments its phrases name. */
export const MEDIA_BAR_PART: WordsPart<MediaBarWords> = {
    id: 'mediaBar',
    words: MEDIA_BAR_WORDS,
    args: { skipBack: 'seconds', skipForward: 'seconds', rate: 'rate', trackOf: 'number count', chapterOf: 'number count' },
}

/** A media bar's phrases as ICU messages in English, for the catalog. */
export const MEDIA_BAR_MESSAGES: WordMessages<MediaBarWords> = {
    skipBack: 'Back {seconds} seconds',
    skipForward: 'Forward {seconds} seconds',
    rate: '{rate}x',
    trackOf: '{count, select, undefined {Track {number}} other {Track {number} of {count}}}',
    chapterOf: '{count, select, undefined {Chapter {number}} other {Chapter {number} of {count}}}',
}

type Look = Pick<SoundVisualizerProps, 'kind' | 'align' | 'middle'>

/** The kind of a `SoundVisualizer`. It is undefined for any other node, because the user cannot choose the kind of that node. */
export function kindOf(visualizer: ReactNode): SoundKind | undefined {
    return isSoundVisualizer(visualizer) ? (visualizer.props.kind ?? 'spectrum') : undefined
}

/** The visualizer with `look`. A `SoundVisualizer` gets the look, and any other node does not change. */
export function drawVisualizer(visualizer: ReactNode, look: Look): ReactNode {
    return isSoundVisualizer(visualizer) ? cloneElement(visualizer, look) : visualizer
}

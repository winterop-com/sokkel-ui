/**
 * The type of a video error. It is the network, decoding, media that this browser cannot play,
 * playback that stopped for data and did not start again, or another error.
 */
export type VideoErrorKind = 'network' | 'decode' | 'unsupported' | 'stalled' | 'other'

/** An error of a video. */
export interface VideoError {
    kind: VideoErrorKind
    /** The text from the browser or the engine, unchanged, for a log. */
    message: string
    /**
     * Whether the reporter of the error has stopped its tries. For a player, all its tries have
     * failed. For a source, it cannot recover and leaves the next try to the player.
     */
    fatal: boolean
}

/** How a source reports an error to the player. */
export type VideoSourceReport = (error: VideoError) => void

/** The options that the player gives to a source when it attaches it. */
export interface VideoSourceAttach {
    /**
     * Where playback continues, in seconds. It is `startAt`, or the position before a new try. If
     * an engine can, it starts to load there. It then first fetches the fragment that will play,
     * and not the first one of the media. Without it, playback starts at the media's own start, or
     * at the live edge of a live stream.
     */
    startAt?: number
}

/** The information of a source's engine about the playback, for a stats overlay. A value is absent when the engine does not know it. */
export interface VideoSourceStats {
    /** What plays the media: the name of an engine, or `native` when the browser plays it itself. */
    engine: string
    /** The engine's estimate of the link's bandwidth, in bits per second. */
    bandwidth?: number
    /** The current rendition, counted from 0, the number of renditions, and the values that the rendition declares. */
    level?: { index: number; count: number; bitrate?: number; width?: number; height?: number }
    /** The seconds in the buffer after the playhead, as the engine counts them. */
    bufferAhead?: number
    /** Whether the media is live, with no end yet. */
    live?: boolean
}

/**
 * A source of media for the element of a `VideoPlayer`, when a URL alone cannot play, such as a
 * stream that an engine plays. The player has no information about the engine. It gives the source
 * its element, and removes the media before each new try after a failure and on unmount. The source
 * reports its errors through `report`. After a fatal error, the player tries again and attaches the
 * source at the last position. An error that the source can recover from only goes to `onError`.
 */
export interface VideoSource {
    /**
     * The identity of the media, such as its URL. The player attaches the source again only when it
     * changes. Thus a source that is made again at each render is the same source. Without it, a
     * new object is a new source.
     */
    id?: string
    /** Gives the element its media, from the position in `options`, and returns the function that removes the media. */
    attach: (video: HTMLVideoElement, report: VideoSourceReport, options?: VideoSourceAttach) => () => void
    /** Whether this browser can play the media. If it cannot, the player shows that and attaches nothing. */
    canPlay?: (video: HTMLVideoElement) => boolean
    /** The current information of the engine that is attached to `video`, or null when there is none. */
    stats?: (video: HTMLVideoElement) => VideoSourceStats | null
}

/** `MediaError`'s codes, which a test without a DOM has no `MediaError` to read from. */
const MEDIA_ERR_ABORTED = 1
const MEDIA_ERR_NETWORK = 2
const MEDIA_ERR_DECODE = 3

/**
 * The error for the failure of a media element, without whether it is fatal, which the player
 * decides. It is null for a fetch that the user aborted, because that is not an error.
 */
export function mediaError(error: { code: number; message: string } | null): Omit<VideoError, 'fatal'> | null {
    if (error === null || error.code === MEDIA_ERR_ABORTED) return null
    const kind = error.code === MEDIA_ERR_NETWORK ? 'network' : error.code === MEDIA_ERR_DECODE ? 'decode' : 'unsupported'
    return { kind, message: error.message === '' ? `MediaError ${String(error.code)}` : error.message }
}

/** The wait of a player before its first try after a failure, in milliseconds. Each next wait is twice as long. */
export const RETRY_DELAY = 1000

/**
 * The step of a player after an error and `tries` tries. It waits `delay` milliseconds and tries
 * again, or stops when the result is null. For media that the browser cannot play, it stops
 * immediately.
 */
export function nextTry(kind: VideoErrorKind, tries: number, retries: number): { delay: number } | null {
    if (kind === 'unsupported' || tries >= retries) return null
    return { delay: RETRY_DELAY * 2 ** tries }
}

/** The position of the playhead, and the time since which it has that position, on a clock in milliseconds. */
export interface Progress {
    at: number
    since: number
}

/** How far the playhead must move to count as moving, in seconds. */
const MOVED = 0.01

/**
 * Follows the playhead while a video plays. When the playhead has moved, the count starts again.
 * When it has not moved, the reading keeps the time since the last move. A seek moves the playhead,
 * so it also starts the count again. A seek that never completes counts as no movement.
 */
export function trackProgress(previous: Progress | null, at: number, now: number): Progress {
    if (previous === null || Math.abs(at - previous.at) >= MOVED) return { at, since: now }
    return previous
}

/**
 * Whether playback has stalled. The playhead has then not moved for `after` milliseconds or more
 * during playback, because data does not arrive. Examples are a stream whose encoder is late or has
 * stopped, a buffer that an engine never fills, or a seek past the available data.
 */
export function isStalled(progress: Progress | null, now: number, after: number): boolean {
    return progress !== null && now - progress.since >= after
}

/**
 * Where a new try continues the media. It is the last position, or undefined for the live edge,
 * which is an engine's own start. The live edge applies to a live stream whose window has moved
 * past that position. It also applies to a live stream that had no range to seek in. A browser that
 * plays a live stream itself can start its timeline where it joined. `window` is the range that the
 * media could seek in before the try, or null when there was none.
 */
export function resumeAt(position: number, window: { start: number; end: number } | null, live: boolean): number | undefined {
    if (live && (window === null || position < window.start)) return undefined
    return position
}

/** `HTMLMediaElement.HAVE_CURRENT_DATA`: the element has the frame at its playhead to show. */
const HAVE_CURRENT_DATA = 2

/**
 * Whether a paused video that has its length but no picture must seek to its current position, so
 * that the engine fetches that frame. When `preload` is `metadata`, WebKit stops after the length
 * and shows an empty frame until the video plays. Chromium and Firefox fetch the first frame
 * themselves. It is not necessary with a poster, which replaces the frame, or with
 * `preload="none"`, which asks for no data.
 */
export function wantsFirstFrame(video: {
    paused: boolean
    readyState: number
    seeking: boolean
    poster: string
    preload: string
}): boolean {
    return video.paused && !video.seeking && video.poster === '' && video.preload !== 'none' && video.readyState < HAVE_CURRENT_DATA
}

/**
 * The distance before the target of a new try, in seconds, at which the playhead can stay. If it is
 * farther away, the player moves it to the target.
 */
export const RESUME_SLACK = 0.5

/**
 * Where to move a playhead when a new try started before its target, or null to leave it. The
 * browser's own HLS (Apple's) can move a seek during the load to the start of its segment. Then up
 * to one segment would play again. If the media cannot seek to the target yet, the result is null.
 */
export function resumeCorrection(at: number, target: number, window: { start: number; end: number } | null): number | null {
    if (at >= target - RESUME_SLACK) return null
    if (window === null || target < window.start || target > window.end) return null
    return target
}

/**
 * How far the playhead must move between two readings to count as playing on, in seconds: less is
 * a hair a browser moves it as it starts on a buffer that runs out at once; more than the most is a seek.
 */
const PLAYED_STEP = { least: 0.1, most: 1 }

/**
 * Whether the playhead continued between two readings. It must move forward by a step that playback
 * makes. No movement, or a jump as in a seek, does not count. A try is complete only when playback
 * continues, not when the media loads.
 */
export function playedOn(previous: number | null, at: number): boolean {
    return previous !== null && at - previous >= PLAYED_STEP.least && at - previous <= PLAYED_STEP.most
}

/** `HTMLMediaElement.HAVE_FUTURE_DATA`: from here the element can play on from where it is. */
const HAVE_FUTURE_DATA = 3

/**
 * The action of a player when its page shows again after it was hidden:
 * - Play again, if it played when the page was hidden and is paused now. A browser can pause a
 *   hidden page. This does not apply when the app paused the video.
 * - Move the playhead by a very small distance, if it plays but its buffer stalled while the page
 *   was hidden. A browser slows the media engine of a background tab, which can then stay stuck.
 * - Do nothing in all other cases.
 */
export function onReturn(wasPlaying: boolean, paused: boolean, readyState: number): 'play' | 'nudge' | null {
    if (!wasPlaying) return null
    if (paused) return 'play'
    return readyState < HAVE_FUTURE_DATA ? 'nudge' : null
}

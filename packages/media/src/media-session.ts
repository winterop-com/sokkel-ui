/**
 * What plays, told to the operating system through the Media Session API: the media keys, the
 * now-playing widget and the lock screen. Every function here is safe where the API is missing,
 * and `useMediaSession` (`use-media-session`) is built on them.
 */

/** The system's controls an app can answer, by the API's own names. */
export type MediaSessionActionName = 'play' | 'pause' | 'stop' | 'previoustrack' | 'nexttrack' | 'seekbackward' | 'seekforward' | 'seekto'

export const MEDIA_SESSION_ACTIONS: readonly MediaSessionActionName[] = [
    'play',
    'pause',
    'stop',
    'previoustrack',
    'nexttrack',
    'seekbackward',
    'seekforward',
    'seekto',
]

/** The actions of the system's controls. A control without a handler does not show. */
export interface MediaSessionHandlers {
    play?: () => void
    pause?: () => void
    stop?: () => void
    previoustrack?: () => void
    nexttrack?: () => void
    /** Moves back by the given number of seconds: the system's own offset, or the `skip` back of the session. */
    seekbackward?: (seconds: number) => void
    /** Moves forward by the given number of seconds: the system's own offset, or the `skip` forward of the session. */
    seekforward?: (seconds: number) => void
    /** Goes to the given second. */
    seekto?: (seconds: number) => void
}

/** A picture of the current item: its address and, if known, its size ("512x512") and type. */
export interface MediaSessionImage {
    src: string
    sizes?: string
    type?: string
}

/**
 * A picture that the app draws on a canvas, such as the drawn cover of a record (`coverArtwork` in
 * `Artwork`). The system gets it as the address of an image, at each size that it asks for.
 */
export interface MediaSessionDrawing {
    /** Identifies the picture, such as by the id of the record. A picture with the same key is not sent to the system again. */
    key: string
    /** Draws the picture on a square canvas that is `size` pixels wide. */
    draw: (context: CanvasRenderingContext2D, size: number) => void
    /** The sizes of the drawing, in pixels. The default is `MEDIA_ARTWORK_SIZES`. */
    sizes?: readonly number[]
}

/** The sizes a drawn picture is handed to the system at, in pixels across: the ones its widgets and lock screens ask for. */
export const MEDIA_ARTWORK_SIZES: readonly number[] = [96, 128, 192, 256, 384, 512]

/** The data about the current item for the system. */
export interface MediaSessionInfo {
    title: string
    artist?: string
    album?: string
    /** The address of a picture, a picture at more than one size, or a picture that is drawn on a canvas. */
    artwork?: string | readonly MediaSessionImage[] | MediaSessionDrawing
    /** The length in seconds. When it is zero, unknown or infinite, as for a live stream, the system gets no position. */
    duration?: number
    /** The number of seconds from the start. */
    position?: number
    /** The speed of the playback, as a multiple of the normal speed. The default is 1. */
    rate?: number
    playing: boolean
    handlers?: MediaSessionHandlers
    /**
     * The interval of `seekbackward` and `seekforward` in seconds, when the system gives no offset. The
     * default is 15. The two can be different.
     */
    skip?: MediaSkip
}

/** The interval of a skip, in seconds: one for both directions, or one for each, such as 15 back and 30 forward. */
export type MediaSkip = number | { readonly back: number; readonly forward: number }

/** The seconds a skip moves one way. */
export function skipBy(skip: MediaSkip, way: 'back' | 'forward'): number {
    return typeof skip === 'number' ? skip : skip[way]
}

/** How far the system's seek buttons move when it gives no offset, in seconds. */
export const MEDIA_SESSION_SKIP = 15

/** How far, in seconds, the position may stray from where the system has been running it on to before it is told again. */
export const POSITION_DRIFT = 1

/** The page's media session, or `undefined` where the browser has none. */
export function mediaSession(): MediaSession | undefined {
    const browser = (globalThis as { navigator?: { mediaSession?: MediaSession } }).navigator
    return browser?.mediaSession ?? undefined
}

/** Whether the artwork is a picture drawn on a canvas. */
export function isDrawing(artwork: MediaSessionInfo['artwork']): artwork is MediaSessionDrawing {
    return typeof artwork === 'object' && 'draw' in artwork
}

/** A square canvas a drawing is drawn on, as far as it is used: the page's own unless a test gives one. */
export interface ArtworkCanvas {
    getContext: (kind: '2d') => CanvasRenderingContext2D | null
    toDataURL: (type: string, quality?: number) => string
}

function pageCanvas(size: number): ArtworkCanvas | null {
    if (typeof document === 'undefined') return null
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    return canvas
}

/**
 * A drawing as pictures the system takes: drawn on a canvas at each of its sizes and handed over as
 * JPEG data addresses, a fraction of a PNG's weight for a cover with no see-through parts. Where there is no canvas (no page, or a browser that gives no 2D
 * context) there are none.
 */
export function drawArtwork(drawing: MediaSessionDrawing, canvasOf: (size: number) => ArtworkCanvas | null = pageCanvas): MediaImage[] {
    const images: MediaImage[] = []
    for (const size of drawing.sizes ?? MEDIA_ARTWORK_SIZES) {
        const canvas = canvasOf(size)
        const context = canvas?.getContext('2d') ?? null
        if (canvas === null || context === null) continue
        drawing.draw(context, size)
        images.push({ src: canvas.toDataURL('image/jpeg', 0.9), sizes: `${String(size)}x${String(size)}`, type: 'image/jpeg' })
    }
    return images
}

/** The artwork as the API takes it: a list of pictures. */
export function artworkOf(artwork: MediaSessionInfo['artwork']): MediaImage[] {
    if (artwork === undefined) return []
    if (typeof artwork === 'string') return artwork === '' ? [] : [{ src: artwork }]
    if (isDrawing(artwork)) return drawArtwork(artwork)
    return artwork.map((image) => ({ ...image }))
}

/** What tells one artwork from another, so the system is told again only when it changes. */
export function artworkKey(artwork: MediaSessionInfo['artwork']): string | undefined {
    if (artwork === undefined || typeof artwork === 'string') return artwork
    if (isDrawing(artwork)) return `drawn:${artwork.key}`
    return JSON.stringify(artwork)
}

/** Tells the system what plays, or that nothing does for `null`. Where the browser has no `MediaMetadata` it is not told. */
export function describeMedia(session: MediaSession, info: Pick<MediaSessionInfo, 'title' | 'artist' | 'album' | 'artwork'> | null) {
    if (info === null) {
        session.metadata = null
        return
    }
    const Metadata = (globalThis as { MediaMetadata?: typeof MediaMetadata }).MediaMetadata
    if (Metadata === undefined) return
    session.metadata = new Metadata({
        title: info.title,
        artist: info.artist ?? '',
        album: info.album ?? '',
        artwork: artworkOf(info.artwork),
    })
}

/** Tells the system whether it plays: `null` while nothing does. */
export function tellPlaying(session: MediaSession, playing: boolean | null) {
    session.playbackState = playing === null ? 'none' : playing ? 'playing' : 'paused'
}

/** The position as the API takes it, or `undefined` when there is no length to place it on. */
export function positionOf(info: Pick<MediaSessionInfo, 'duration' | 'position' | 'rate'>): MediaPositionState | undefined {
    const duration = info.duration ?? 0
    if (!Number.isFinite(duration) || duration <= 0) return undefined
    const position = info.position ?? 0
    const rate = info.rate ?? 1
    return {
        duration,
        position: Math.min(duration, Math.max(0, Number.isFinite(position) ? position : 0)),
        playbackRate: Number.isFinite(rate) && rate > 0 ? rate : 1,
    }
}

/** A position as last told, with whether it was playing and when, in milliseconds on any steady clock. */
export interface ToldPosition {
    state: MediaPositionState
    playing: boolean
    at: number
}

/**
 * Whether the system needs the position again. It runs a playing position on by itself, so it is
 * told when the length, the speed or playing changes, or when the position strays more than
 * `POSITION_DRIFT` seconds from where it has run it to: a seek, a skip, a chapter.
 */
export function needsPosition(told: ToldPosition | null, next: ToldPosition): boolean {
    if (told === null) return true
    const { state: last } = told
    if (told.playing !== next.playing || last.duration !== next.state.duration || last.playbackRate !== next.state.playbackRate) return true
    const ran = told.playing ? ((next.at - told.at) / 1000) * (last.playbackRate ?? 1) : 0
    return Math.abs((last.position ?? 0) + ran - (next.state.position ?? 0)) > POSITION_DRIFT
}

/** Tells the system the position, or clears it for `undefined`. A position the browser refuses is let go. */
export function tellPosition(session: MediaSession, state: MediaPositionState | undefined): boolean {
    if (typeof session.setPositionState !== 'function') return false
    try {
        if (state === undefined) session.setPositionState()
        else session.setPositionState(state)
        return true
    } catch {
        return false
    }
}

/** Runs the handler for `action` with what the system said, the seek buttons moving `skip` seconds when it gave no offset. */
export function runAction(
    handlers: MediaSessionHandlers | undefined,
    action: MediaSessionActionName,
    details: Pick<MediaSessionActionDetails, 'seekOffset' | 'seekTime'>,
    skip: MediaSkip = MEDIA_SESSION_SKIP,
) {
    if (handlers === undefined) return
    switch (action) {
        case 'seekbackward':
            handlers.seekbackward?.(details.seekOffset ?? skipBy(skip, 'back'))
            return
        case 'seekforward':
            handlers.seekforward?.(details.seekOffset ?? skipBy(skip, 'forward'))
            return
        case 'seekto':
            if (details.seekTime !== undefined) handlers.seekto?.(details.seekTime)
            return
        default:
            handlers[action]?.()
    }
}

/**
 * Answers `actions` through `run` until the returned function is called, which takes them away
 * again. An action the browser does not know is left out, and the rest still answer.
 */
export function bindActions(
    session: MediaSession,
    actions: readonly MediaSessionActionName[],
    run: (action: MediaSessionActionName, details: MediaSessionActionDetails) => void,
): () => void {
    const bound: MediaSessionActionName[] = []
    for (const action of actions) {
        try {
            session.setActionHandler(action, (details) => run(action, details))
            bound.push(action)
        } catch {
            // An action this browser does not know.
        }
    }
    return () => {
        for (const action of bound) {
            try {
                session.setActionHandler(action, null)
            } catch {
                // Already gone with the page.
            }
        }
    }
}

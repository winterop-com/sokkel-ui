'use client'

import {
    AudioLines,
    Ellipsis,
    Maximize,
    Minimize,
    PictureInPicture2,
    Play,
    RefreshCw,
    RotateCcw,
    RotateCw,
    SkipBack,
    SkipForward,
} from 'lucide-react'
import {
    useCallback,
    useContext,
    useEffect,
    useImperativeHandle,
    useMemo,
    useLayoutEffect,
    useRef,
    useState,
    useSyncExternalStore,
    type CSSProperties,
    type KeyboardEvent,
    type PointerEvent,
    type ReactNode,
    type Ref,
} from 'react'

import { useWords } from '../../lib/words'
import { useStored } from '../../hooks/use-stored'
import { cn } from '../../lib/cn'
import { enterFullscreen, exitFullscreen, fullscreenElement, subscribeFullscreen } from '../../lib/fullscreen.shared'
import type { Store } from '../../lib/stored'
import { Button } from '../ui/button'
import { VideoControlsContext } from './video-controls'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuLabel,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '../ui/dropdown-menu'
import { Spinner } from '../ui/spinner'
import {
    CAPTIONS_KEY,
    captionCss,
    captionSettings,
    captionTrackKey,
    chosenCaptionTrack,
    cueText,
    isCaptionChoice,
    type CaptionBackground,
    type CaptionColor,
    type CaptionEdge,
    type CaptionSettings,
    type CaptionStyle,
} from './captions'
import { CaptionsMenu } from './CaptionsMenu'
import { LiveMark, PlayButton, Position, RateMenu, TransportButton, VolumeControl } from './MediaControls'
import { formatRate, MEDIA_RATES } from './MediaControls.shared'
import { useOneSound } from './one-sound'
import { type MediaRange } from './time'
import {
    isStalled,
    mediaError,
    nextTry,
    onReturn,
    playedOn,
    resumeAt,
    resumeCorrection,
    RESUME_SLACK,
    trackProgress,
    wantsFirstFrame,
    type Progress,
    type VideoError,
    type VideoSource,
} from './video-source'
import { VideoPictureLayer, VideoPictureProvider, type PictureRegion, type VideoPictureValue } from './video-picture'
import { containedRect, viewTransform } from './video-picture.shared'
import { type VideoStats } from './video-stats'
import { readVideoStats } from './video-stats.shared'
import { VIDEO_PLAYER_PART } from './VideoPlayer.shared'

export { VIDEO_PLAYER_PART, VIDEO_PLAYER_WORDS } from './VideoPlayer.shared'

export type { VideoError, VideoErrorKind, VideoSource, VideoSourceAttach, VideoSourceReport, VideoSourceStats } from './video-source'
export type { VideoStats } from './video-stats'
export type { CaptionBackground, CaptionColor, CaptionEdge, CaptionSettings, CaptionStyle } from './captions'

/** One text track of the player. */
export interface VideoTrack {
    src: string
    label: string
    /** The track's language, as a BCP 47 tag. */
    lang?: string
    kind?: 'subtitles' | 'captions'
    /** Whether the track shows when the video loads. Set it on no more than one track. */
    default?: boolean
}

/** One rendition that the viewer can choose, such as Auto or 720p. */
export interface VideoQuality {
    value: string
    /** The text in the menu and on its button: `720p`, `Auto`. */
    label: string
    /** A second text in the menu, such as the rendition's bitrate or the current rendition of Auto. */
    detail?: string
}

/** One sound track that the viewer can choose, such as the original sound, a dub or a commentary. */
export interface VideoSoundTrack {
    value: string
    /** The text in the menu: `English`, `Norwegian`. */
    label: string
    /** A second text in the menu, such as the channels (`5.1`) or `Commentary`. */
    detail?: string
}

/** The words of the player, each with an English default. */
export interface VideoPlayerWords {
    play: string
    pause: string
    mute: string
    unmute: string
    volume: string
    seek: string
    speed: string
    /** The quality menu's name. */
    quality: string
    /** The name of the menu of sound tracks. */
    soundTrack: string
    /** The menu that has the speed, the quality and the sound track in a narrow player. */
    more: string
    captions: string
    captionsOff: string
    /** The settings in the captions menu, each with a submenu. */
    captionSize: string
    captionColor: string
    captionBackground: string
    captionEdge: string
    captionColors: Record<CaptionColor, string>
    captionBackgrounds: Record<CaptionBackground, string>
    captionEdges: Record<CaptionEdge, string>
    pictureInPicture: string
    exitPictureInPicture: string
    fullscreen: string
    exitFullscreen: string
    back: string
    forward: string
    /** The names of the buttons for the previous and the next video. */
    previous: string
    next: string
    /** The text over the picture while the player tries again after a stall or an error. */
    retrying: string
    /** The text over the picture after all the tries have failed. */
    failed: string
    /** The text over the picture when the browser cannot play the source. */
    unsupported: string
    retry: string
    /** The text in place of the position on a live feed. */
    live: string
}

/** The functions of a player that an app can call, such as from its own shortcuts and controls. */
export interface VideoPlayerHandle {
    /** Plays the video. If there is no media yet, for example while the app makes or fetches it, playback starts when the media arrives. */
    play: () => void
    pause: () => void
    /** Plays when the video is paused, and pauses when it plays. */
    toggle: () => void
    /** Whether the video plays. */
    playing: () => boolean
    /** The current position, in seconds. */
    time: () => number
    /** Moves to a second in the video, limited to its length. The player keeps the request until the media can seek. */
    seekTo: (seconds: number) => void
    /** Moves by a number of seconds. A negative number moves back. */
    seekBy: (seconds: number) => void
    /** The volume, from 0 to 1. */
    volume: () => number
    /** Sets the volume, from 0 to 1. A level above 0 also turns off mute. */
    setVolume: (level: number) => void
    toggleMute: () => void
    toggleFullscreen: () => void
    /** Loads the media again at the last position and plays it, as the Retry button does. */
    retry: () => void
    focus: () => void
    /**
     * The current stats of the playback, for a stats overlay. They are the picture's size, the
     * buffer after the playhead and the dropped frames. They also have the information of the
     * source's engine: the bandwidth, the rendition and its bitrate. `useVideoStats` reads them
     * once each second.
     */
    stats: () => VideoStats | null
}

/** How far the left and right arrows seek, in seconds, and how far up and down move the volume. */
const SEEK_STEP = 5
const VOLUME_STEP = 0.1
/** How far the back and forward buttons skip, in seconds. */
const SKIP = 10
/** `HTMLMediaElement.HAVE_METADATA`: from here a seek is taken rather than dropped. */
const HAVE_METADATA = 1
/** `HTMLMediaElement.HAVE_CURRENT_DATA`: the picture at the playhead is there. */
const HAVE_CURRENT_DATA = 2
/** How far past the point a try resumed at playback must get before the tries count from zero again, in seconds. */
const RECOVERED_AFTER = 5
/** How often the playhead is read while playing, to tell a stall, in milliseconds. */
const WATCH_EVERY = 1000
/** How far a nudge moves a playhead whose buffer stalled while the page was hidden, in seconds. */
const NUDGE = 0.01
/** How many times a try moves a playhead that picked up short of where it was to resume. */
const RESUME_MOVES = 3

/** A control drawn over the picture, light on dark in either scheme. */
const ON_PICTURE =
    'text-terminal-foreground hover:bg-terminal-foreground/15 hover:text-terminal-foreground dark:hover:bg-terminal-foreground/15 aria-expanded:bg-terminal-foreground/15 aria-expanded:text-terminal-foreground'

export interface VideoPlayerProps {
    /** The video's URL. For media from an engine, such as an HTTP live stream, use `source`. */
    src?: string
    /** The source of the media, in place of `src`, such as `hlsSource` from the media package. */
    source?: VideoSource
    /** The title of the video, at the left of the controls. */
    title?: ReactNode
    /** A picture that shows until the first frame is ready. */
    poster?: string
    tracks?: readonly VideoTrack[]
    /**
     * Fetches the media and its tracks with CORS, like the `crossorigin` of the `<video>` element.
     * Captions from another origin need it. The server of the captions and that of the media must
     * then permit it. `use-credentials` sends the viewer's cookies with each request.
     */
    crossOrigin?: 'anonymous' | 'use-credentials'
    /**
     * The look of captions until the viewer makes a choice in the captions menu. The default is
     * outlined words on the picture, with no box, at the usual size. For example, `{ size: 0.5 }`
     * makes them half as large.
     */
    captionDefaults?: Partial<CaptionStyle>
    /**
     * The store for the viewer's caption settings and chosen track. The app makes it with
     * `createStore`, or gives its own store for a settings file. Then every player and the app's
     * own settings share the values. The default is `localStorage` under `CAPTIONS_KEY` and the
     * app's prefix (`useStored`).
     */
    captionStore?: Store<Partial<CaptionSettings>>
    /** The playback speeds in the menu, as multiples of normal speed. The default is `MEDIA_RATES`. */
    rates?: readonly number[]
    /**
     * The speed at the start of each new media, as a multiple of normal speed, such as the viewer's
     * last choice that the app kept. The default is 1. A new value applies immediately.
     */
    defaultRate?: number
    /** Called when the viewer chooses a speed in the speed menu. Use it to keep the speed as the `defaultRate` of the next video. */
    onRateChange?: (rate: number) => void
    /**
     * The renditions that the viewer can choose from, such as Auto, 1080p and 720p. They are in a
     * menu after the speed, which closes after a choice, and its button shows the current choice.
     * The app plays the chosen rendition: it gives a new `source` or `src`, with `startAt` at the
     * last position.
     */
    qualities?: readonly VideoQuality[]
    /** The `value` of the chosen rendition. */
    quality?: string
    onQualityChange?: (quality: string) => void
    /**
     * The sound tracks that the viewer can choose from, such as the original sound and the dubs. They
     * are in a menu after the captions. The menu closes after a choice, and its button has the name of
     * the current track. One track or none has no menu. The app plays the chosen track, for example
     * through the engine of its `source`.
     */
    soundTracks?: readonly VideoSoundTrack[]
    /** The `value` of the chosen sound track. Without it, the first one is the current one. */
    soundTrack?: string
    onSoundTrackChange?: (soundTrack: string) => void
    /**
     * A live feed, such as that of a camera, which has no length to seek in. The controls show Live
     * in place of the position. They do not have the skips, the speed, pause and the seek of the
     * arrow keys. Only the app turns it on. A live stream without it keeps the usual controls,
     * which can pause it and seek in its window.
     */
    live?: boolean
    autoPlay?: boolean
    loop?: boolean
    /** Starts muted. */
    muted?: boolean
    preload?: 'none' | 'metadata' | 'auto'
    /**
     * The start position in seconds, for example to resume a video. The player uses it when the
     * media has its length, for each new `src` or `source`. To move the video after that, use
     * `seekTo` of the handle.
     */
    startAt?: number
    /** Called with the position in seconds during playback and after each seek. Use it to keep the viewer's place. */
    onTime?: (seconds: number) => void
    /**
     * Called when the video starts or stops playing, from any cause: its controls, the handle, the
     * start of another sound, or the end. For example, an app can stop a server's encoder on a
     * pause. It is called once for each change, but never on unmount, and not for a try that loads
     * the media again.
     */
    onPlayingChange?: (playing: boolean) => void
    /** Called when the video has played to the end. */
    onEnded?: () => void
    /**
     * Called with an error of the video. The error is `fatal` when the player has stopped its tries
     * and shows the failure over the picture. Otherwise, the player tries again.
     */
    onError?: (error: VideoError) => void
    onFullscreenChange?: (fullscreen: boolean) => void
    /**
     * Called on a press of previous, for the app to play the video before this one. With `onPrevious`
     * or `onNext`, both buttons are beside play, also in a narrow player and on a live feed. The one
     * without a handler is disabled, for example at the end of a list. A player narrower than 288
     * then has no skip buttons.
     */
    onPrevious?: () => void
    /** Called on a press of next, for the app to play the video after this one. */
    onNext?: () => void
    /**
     * The number of new tries after a stall or an error before the player shows a failure. The
     * player waits one second before the first try, and twice as long before each next one. It
     * loads the media again at the last position. For media that the browser cannot play, it shows
     * the failure immediately.
     */
    retries?: number
    /**
     * The time that the playhead can be at the same position during playback before it is a stall,
     * in milliseconds. The cause is a wait for data, or a seek that does not complete.
     */
    stallAfter?: number
    /**
     * The app's content over the picture, which stays there in full screen. Examples are
     * `VideoStatsOverlay` in its top corner, or `ChapterBadge` and `LowerThird` from the
     * presentation package, which go to the upper right and the lower left. A press on it does not
     * play or pause the video. It stays over a `cover`, and it scrolls when it is taller than the
     * picture.
     *
     * Content at the bottom stays above `--video-bottom-held`. The player's own content uses that
     * height: the controls while they show, and two lines of captions while a track is on.
     */
    overlay?: ReactNode
    /**
     * The app's content on the picture itself, such as `DetectionOverlay`. It is over the area of
     * the video, inside the bars that a picture of a different shape leaves. It is under the
     * controls, and it stays in full screen. Its content gets the video through `useVideoPicture`
     * and the time through `useVideoTime`, from `components/media/video-picture`. Only the parts
     * that the content makes pressable take the pointer, so that a press elsewhere on the picture
     * still plays or pauses.
     */
    picture?: ReactNode
    /**
     * The app's content over the full picture, such as `UpNext` from the media package after the
     * video has ended. It is centered over the dimmed picture and stays in full screen. While it
     * shows, the controls are hidden and disabled, and the player does not use its own keys. Thus
     * the viewer continues with the buttons of the cover.
     */
    cover?: ReactNode
    /**
     * The app's own buttons in the controls, before full screen, such as theater mode. Use
     * `TransportButton`s with `tone="overlay"` and `size="md"`, which look like the player's own.
     * Like the speed and the quality, they show when the controls have room, from a player of
     * medium width.
     */
    actions?: ReactNode
    /** Shows the controls before the video first plays. Without it, only the play button shows until then. */
    defaultControlsVisible?: boolean
    /** The time that the controls stay after the pointer stops during playback, in milliseconds. */
    hideAfter?: number
    /**
     * Whether its sound pauses the other sounds of the library, and the start of another sound
     * pauses this one. Only a video that a person can hear takes the sound. Thus a muted one, such
     * as a preview, never stops the music.
     */
    exclusive?: boolean
    /**
     * Whether the player uses keys itself while it has the focus. When it is off, the app's own
     * shortcuts control it through the handle on `ref`, and all keys go to them.
     */
    keys?: boolean
    words?: Partial<VideoPlayerWords>
    /** The handle for play, pause, seek, the volume and full screen, for an app's own shortcuts and controls. */
    ref?: Ref<VideoPlayerHandle>
    /** The `<video>` element, for other parts of the screen that need it. */
    videoRef?: Ref<HTMLVideoElement>
    className?: string
}

interface Playback {
    playing: boolean
    started: boolean
    time: number
    duration: number
    buffered: MediaRange[]
    volume: number
    muted: boolean
    rate: number
}

/** A stall or an error under way: a try waiting or loading, or the failure said once the tries are spent. */
type Trouble = { phase: 'retrying' } | { phase: 'failed'; unsupported: boolean } | null

/**
 * A seek held until the media has its length: `startAt`, or a second to go to (none for a live
 * stream's live edge).
 */
type Held = 'start' | { at?: number } | null

function rangesOf(video: HTMLVideoElement): MediaRange[] {
    const ranges: MediaRange[] = []
    for (let index = 0; index < video.buffered.length; index += 1) {
        ranges.push({ start: video.buffered.start(index), end: video.buffered.end(index) })
    }
    return ranges
}

/** The stretch a video can seek in, its last range, or null when it can seek nowhere yet. */
function seekableOf(video: HTMLVideoElement): MediaRange | null {
    const count = video.seekable.length
    return count === 0 ? null : { start: video.seekable.start(count - 1), end: video.seekable.end(count - 1) }
}

/** What the viewer chose so far, as kept: an object of the fields they set, or none. */
const chosenOf = (choice: unknown): Partial<CaptionSettings> => (isCaptionChoice(choice) ? choice : {})

/** The current one of the options that a menu offers, the first when none is chosen, or null when there is no choice to make. */
function chosenOption<Option extends VideoQuality | VideoSoundTrack>(options: readonly Option[], value: string | undefined): Option | null {
    if (options.length < 2) return null
    return options.find((one) => one.value === value) ?? options[0]
}

/** The renditions or the sound tracks in a menu, one of them on. */
function OptionGroup({
    options,
    chosen,
    onChoose,
}: {
    options: readonly (VideoQuality | VideoSoundTrack)[]
    chosen: VideoQuality | VideoSoundTrack
    onChoose?: (value: string) => void
}) {
    return (
        <DropdownMenuRadioGroup value={chosen.value} onValueChange={(value: string) => onChoose?.(value)}>
            {options.map((option) => (
                <DropdownMenuRadioItem key={option.value} value={option.value} closeOnClick>
                    <span className="flex-1">{option.label}</span>
                    {option.detail !== undefined && <span className="text-muted-foreground">{option.detail}</span>}
                </DropdownMenuRadioItem>
            ))}
        </DropdownMenuRadioGroup>
    )
}

const noStore = () => () => undefined
const nothing = () => undefined

/**
 * The viewer's caption choices and the way to change them: from the app's store when it hands one,
 * else kept with `useStored`.
 */
function useCaptionChoice(store: Store<Partial<CaptionSettings>> | undefined): [unknown, (next: Partial<CaptionSettings>) => void] {
    const [kept, keep] = useStored<Partial<CaptionSettings>>(CAPTIONS_KEY, {}, { check: isCaptionChoice })
    const held = useSyncExternalStore(store?.subscribe ?? noStore, store?.get ?? nothing, store?.get ?? nothing)
    return store === undefined ? [kept, keep] : [held, store.set]
}

/**
 * A video with the library's controls over it. The controls are play and pause, a seek bar with the
 * loaded ranges, the time, volume, playback speed, captions, picture in picture and fullscreen.
 *
 * The controls hide while the video plays and the pointer does not move. They show again when the
 * pointer moves or a part of the player gets the focus. A click on the picture plays or pauses, and
 * a double click toggles fullscreen. On a touch screen, the first tap shows the controls.
 *
 * When the player has the focus, it uses these keys:
 * - Space or K plays and pauses.
 * - The left and right arrow keys seek five seconds.
 * - The up and down arrow keys change the volume by a tenth.
 * - F toggles fullscreen, and M toggles mute.
 *
 * `keys={false}` leaves all keys to the app, whose shortcuts control the player through its handle.
 * Fullscreen uses `lib/fullscreen`. Thus in a desktop shell, the window's own full screen replaces
 * that of the browser when the app provides it (`desktop.setFullscreen` on `Shell`).
 *
 * Captions are outlined words on the picture, with no box, and their size depends on the player's
 * width. The captions menu selects the track and the text's size, ink, background (none,
 * translucent or solid) and edge (an outline, a drop shadow or none). The settings and the track
 * are kept for the next video, in the app's `captionStore` or in `localStorage`. The app's
 * `captionDefaults` apply until the viewer makes a choice.
 *
 * The player plays `src`, or media from an engine through `source`, from `startAt` when it is
 * given. It reports its position through `onTime`, and whether it plays through `onPlayingChange`.
 * A person can press Play before there is media, for example while the app makes or fetches the
 * clip. The video then plays when the media arrives, unless a pause cancels it.
 *
 * The player loads the media again after a network or decoding error, or when the playhead does not
 * move for longer than `stallAfter` during playback. It continues at the last position, or at the
 * live edge of a live stream whose window has moved past that position. The source's engine starts
 * to load there. The player makes `retries` tries, with a longer wait before each one. "Trying
 * again" shows over the picture until the playhead moves on, or for a paused video until the media
 * loads. A pause or a seek during a try stays in effect. A paused video stays paused after the try.
 *
 * After the last try, the player pauses. It shows over the picture that the video could not be
 * played, with a button to try again at the last position. When the video plays again, for example
 * because the viewer starts it, it no longer counts as failed.
 *
 * A try can start before the last position, because a browser's own HLS can start at the beginning
 * of a segment. The player then moves the video to that position, or keeps it paused there until
 * the stream is long enough. Thus nothing plays twice.
 *
 * When a page shows again after it was hidden, a video that played continues. If its buffer stalled
 * during that time, the player moves the playhead by a very small distance to start it again. A
 * pause through the handle while the page was hidden stays in effect.
 *
 * When a person can hear the video, it pauses all other sounds of the library, so that only one
 * sound plays at a time. `exclusive={false}` lets it play together with other sounds.
 */
export function VideoPlayer({
    src,
    source,
    title,
    poster,
    tracks = [],
    crossOrigin,
    captionDefaults,
    captionStore,
    rates: offered = MEDIA_RATES,
    live = false,
    defaultRate = 1,
    onRateChange,
    qualities = [],
    quality,
    onQualityChange,
    soundTracks = [],
    soundTrack,
    onSoundTrackChange,
    autoPlay = false,
    loop = false,
    muted: startMuted = false,
    preload = 'metadata',
    startAt,
    onTime,
    onPlayingChange,
    onEnded,
    onError,
    onFullscreenChange,
    onPrevious,
    onNext,
    retries = 3,
    stallAfter = 8000,
    overlay,
    picture,
    cover,
    actions,
    defaultControlsVisible = false,
    hideAfter = 2500,
    exclusive = true,
    keys = true,
    words: given,
    ref,
    videoRef,
    className,
}: VideoPlayerProps) {
    const words = useWords(VIDEO_PLAYER_PART, given)
    const root = useRef<HTMLDivElement | null>(null)
    const video = useRef<HTMLVideoElement | null>(null)
    const controls = useRef<HTMLDivElement | null>(null)
    const covered = cover !== undefined && cover !== null && cover !== false
    const stepping = onPrevious !== undefined || onNext !== undefined
    // Five buttons of a finger's size do not fit in a very narrow player. The position and the arrow keys still seek there.
    const skips = stepping ? 'hidden @2xs:inline-flex' : undefined
    const bare = !useContext(VideoControlsContext)
    const [state, setState] = useState<Playback>({
        playing: false,
        started: false,
        time: 0,
        duration: 0,
        buffered: [],
        volume: 1,
        muted: startMuted,
        rate: 1,
    })
    // A live feed plays at its own pace.
    const rates = live ? [] : offered
    const [scrub, setScrub] = useState<number | null>(null)
    const [choice, choose] = useCaptionChoice(captionStore)
    const captions = captionSettings(choice, captionDefaults)
    const caption = chosenCaptionTrack(tracks, captions.track)
    const [cue, setCue] = useState('')
    const [fullscreen, setFullscreen] = useState(false)
    const [pictureInPicture, setPictureInPicture] = useState(false)
    const [pipSupported, setPipSupported] = useState(false)
    const [active, setActive] = useState(defaultControlsVisible)
    const [held, setHeld] = useState(false)
    const [menuOpen, setMenuOpen] = useState(false)
    // How much taller a second line makes the controls, which the captions stay above.
    const [secondLine, setSecondLine] = useState(0)
    const line = useCallback((row: HTMLDivElement | null) => {
        if (row === null || typeof ResizeObserver === 'undefined') return
        const middle = (item: Element) => {
            const { top, bottom } = item.getBoundingClientRect()
            return (top + bottom) / 2
        }
        const observer = new ResizeObserver(() => {
            const items = [...row.children].filter((item) => item.clientHeight > 0)
            setSecondLine(items.length < 2 ? 0 : Math.max(0, Math.round(middle(items[items.length - 1]) - middle(items[0]))))
        })
        observer.observe(row)
        return () => {
            observer.disconnect()
        }
    }, [])
    const [trouble, setTrouble] = useState<Trouble>(null)
    const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    // Whether it was playing as the page was hidden, so it plays on when shown; a pause asked while hidden clears it.
    const away = useRef(false)
    // A play asked before there is media to play, which attaching the media would drop: it plays once the media comes.
    const playWaits = useRef(false)
    const pauseAsked = () => {
        if (document.visibilityState === 'hidden') away.current = false
        playWaits.current = false
        wanted.current = false
        const element = video.current
        element?.pause()
        if (element === null || !trying.current) return
        // During a try, the element is often paused already and sends no event.
        setState((previous) => (previous.playing ? { ...previous, playing: false } : previous))
        tell(false)
        tryPlays.current = false
        if (holdTimer.current === undefined && element.readyState >= HAVE_CURRENT_DATA) over()
    }
    useOneSound(pauseAsked, state.playing && !state.muted && state.volume > 0, exclusive)

    // What the element's listeners read, set after each render so a parent that renders again
    // never has them taken off and put back.
    const latest = useRef({
        source,
        startAt,
        onTime,
        onPlayingChange,
        onEnded,
        onError,
        onFullscreenChange,
        onRateChange,
        retries,
        stallAfter,
    })
    useEffect(() => {
        latest.current = {
            source,
            startAt,
            onTime,
            onPlayingChange,
            onEnded,
            onError,
            onFullscreenChange,
            onRateChange,
            retries,
            stallAfter,
        }
    })
    const seek = useRef<Held>(null)
    const tries = useRef(0)
    const resumedFrom = useRef(0)
    const failed = useRef(false)
    // Whether the viewer or the app wants it to play, which a try keeps: null until a first play or pause.
    // A pause that the player makes itself, on a failure or while a try is held, does not change it.
    const wanted = useRef<boolean | null>(null)
    const retryTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const watch = useRef<ReturnType<typeof setInterval> | undefined>(undefined)
    const progress = useRef<Progress | null>(null)
    // Whether a try is under way, from the stall or error it met until the media plays again or the tries are spent.
    const trying = useRef(false)
    // Whether a try has loaded the media again and waits for it to play, to note where it picked up.
    const resuming = useRef(false)
    // Whether the try under way plays once loaded: its "Trying again" stands until the playhead plays on, else until the media loads.
    const tryPlays = useRef(false)
    // The playhead at the last reading during a try, to tell when it plays on.
    const lastTick = useRef<number | null>(null)
    // Where the try under way resumes, until the playhead is there, and how many more times it may be moved there.
    const resumeTo = useRef<{ at: number; moves: number } | null>(null)
    // Reads a try held short of its point, until the media grows past it or it has waited a stall's length.
    const holdTimer = useRef<ReturnType<typeof setInterval> | undefined>(undefined)
    // What `onPlayingChange` last said, so each change is told once.
    const told = useRef<boolean | null>(null)
    const detach = useRef<(() => void) | null>(null)
    // The source attached now, which the stats are read from: not the newest prop, which may be a copy made on a later render.
    const attached = useRef<VideoSource | null>(null)
    const filled = useRef(false)
    const sourceKey = source === undefined ? undefined : (source.id ?? source)

    // The video as state, for the parts drawn over it; and the box that holds the picture and what is drawn on it, which a view scales.
    const [pictureVideo, setPictureVideo] = useState<HTMLVideoElement | null>(null)
    const viewBox = useRef<HTMLDivElement | null>(null)
    const pictureValue = useMemo<VideoPictureValue>(
        () => ({
            video: pictureVideo,
            setView: (region: PictureRegion | null) => {
                const box = viewBox.current
                if (box === null) return
                if (region === null || pictureVideo === null) {
                    box.style.transform = ''
                    return
                }
                const room = { width: pictureVideo.clientWidth, height: pictureVideo.clientHeight }
                const drawn = containedRect(room, { width: pictureVideo.videoWidth, height: pictureVideo.videoHeight })
                box.style.transform = viewTransform(room, drawn, region)
            },
        }),
        [pictureVideo],
    )

    const attach = useCallback(
        (element: HTMLVideoElement | null) => {
            video.current = element
            setPictureVideo(element)
            if (typeof videoRef === 'function') videoRef(element)
            else if (videoRef !== undefined && videoRef !== null) videoRef.current = element
        },
        [videoRef],
    )

    // The functions below touch only refs and state setters, so the copies the element's
    // listeners hold from the first render do the same as the newest.

    const stopWatch = () => {
        clearInterval(watch.current)
        watch.current = undefined
        progress.current = null
    }

    const stopHold = () => {
        clearInterval(holdTimer.current)
        holdTimer.current = undefined
    }

    /**
     * Holds a try that picked up short of where it was and cannot be moved there in place, as Apple's
     * own HLS lands a try at a live stream's edge at the start of its last segment and seeks nowhere
     * past the window it says it has: paused under "Trying again" rather than playing that segment
     * again, until the stream grows, when it loads again there, or until it has waited `stallAfter`,
     * a stall that is the next try.
     */
    const holdShort = (element: HTMLVideoElement, at: number) => {
        if (holdTimer.current !== undefined) return
        element.pause()
        const since = Date.now()
        const end = seekableOf(element)?.end ?? 0
        holdTimer.current = setInterval(() => {
            if ((seekableOf(element)?.end ?? 0) > end) {
                reload({ at })
                return
            }
            if (Date.now() - since < latest.current.stallAfter) return
            stopHold()
            meet({ kind: 'stalled', message: `The stream did not reach ${String(at)} s in ${String(latest.current.stallAfter)} ms` })
        }, WATCH_EVERY)
    }

    /** Reads the playhead once a second while playing, and meets a stall once it has stood `stallAfter`. */
    const startWatch = (element: HTMLVideoElement) => {
        if (watch.current !== undefined) return
        progress.current = null
        watch.current = setInterval(() => {
            if (element.paused || element.ended) {
                stopWatch()
                return
            }
            const now = Date.now()
            progress.current = trackProgress(progress.current, element.currentTime, now)
            const patience = latest.current.stallAfter
            if (isStalled(progress.current, now, patience)) {
                meet({ kind: 'stalled', message: `The playhead stood ${String(patience)} ms while playing` })
            }
        }, WATCH_EVERY)
    }

    /** Tells the app it started or stopped playing, once per change. */
    const tell = (playing: boolean) => {
        if (told.current === playing) return
        told.current = playing
        latest.current.onPlayingChange?.(playing)
    }

    /** Ends the try under way, unless another waits or the tries are spent. */
    const over = () => {
        if (retryTimer.current !== undefined || failed.current) return
        trying.current = false
        lastTick.current = null
        setTrouble(null)
    }

    const takeHeldSeek = (element: HTMLVideoElement) => {
        const next = seek.current
        seek.current = null
        if (next === null) return
        const at = next === 'start' ? latest.current.startAt : next.at
        if (at !== undefined && at > 0) {
            element.currentTime = Number.isFinite(element.duration) ? Math.min(element.duration, at) : at
        }
        if (next === 'start') return
        // The load lets `autoPlay` start the video again, which a pause stops.
        if (wanted.current === false) element.pause()
        else if (wanted.current === true) {
            // A try the browser will not let play is over once loaded, as one that was paused; a play cut short by a pause is not that.
            void element.play().catch((error: unknown) => {
                if (!(error instanceof DOMException) || error.name !== 'NotAllowedError') return
                tryPlays.current = false
                over()
            })
        }
    }

    const fail = (error: Omit<VideoError, 'fatal'>, unsupported: boolean) => {
        stopWatch()
        stopHold()
        clearTimeout(retryTimer.current)
        retryTimer.current = undefined
        failed.current = true
        trying.current = false
        // Held still where it stood, so media that comes back does not play on under the failure; Retry picks up there.
        video.current?.pause()
        setTrouble({ phase: 'failed', unsupported })
        tell(false)
        latest.current.onError?.({ ...error, fatal: true })
    }

    const connect = (element: HTMLVideoElement, feed: VideoSource, startAt?: number) => {
        detach.current?.()
        detach.current = null
        if (feed.canPlay?.(element) === false) {
            fail({ kind: 'unsupported', message: 'The source cannot be played in this browser' }, true)
            return
        }
        let live = true
        const off = feed.attach(
            element,
            (error) => {
                if (!live) return
                if (error.fatal) meet(error)
                else if (!failed.current) latest.current.onError?.(error)
            },
            { startAt: startAt !== undefined && startAt > 0 ? startAt : undefined },
        )
        attached.current = feed
        detach.current = () => {
            live = false
            attached.current = null
            off()
        }
    }

    /**
     * Where a try goes back to: a seek still held from before the media had its length, where the
     * try before was to resume and has not reached yet, or where it is, or a live stream's live edge
     * once its window has moved past where it is.
     */
    const resumePoint = (): Exclude<Held, null> => {
        if (seek.current !== null) return seek.current
        if (resumeTo.current !== null) return { at: resumeTo.current.at }
        const element = video.current
        if (element === null) return { at: 0 }
        const live = attached.current?.stats?.(element)?.live === true || element.duration === Number.POSITIVE_INFINITY
        return { at: resumeAt(element.currentTime, seekableOf(element), live) }
    }

    const reload = (point: Exclude<Held, null>) => {
        const element = video.current
        if (element === null) return
        stopWatch()
        stopHold()
        failed.current = false
        seek.current = point
        resuming.current = true
        const at = point === 'start' ? latest.current.startAt : point.at
        // Until it plays, the tries count from the point asked for; a live edge is known only once it plays there.
        resumedFrom.current = at ?? Number.POSITIVE_INFINITY
        tryPlays.current = point !== 'start' && wanted.current === true
        lastTick.current = null
        resumeTo.current =
            at !== undefined && at > 0 ? { at, moves: resumeTo.current?.at === at ? resumeTo.current.moves : RESUME_MOVES } : null
        const feed = latest.current.source
        if (feed !== undefined) connect(element, feed, at)
        else element.load()
    }

    const meet = (error: Omit<VideoError, 'fatal'>) => {
        if (retryTimer.current !== undefined || failed.current) return
        stopWatch()
        const point = resumePoint()
        const next = nextTry(error.kind, tries.current, latest.current.retries)
        if (next === null) {
            fail(error, false)
            return
        }
        tries.current += 1
        trying.current = true
        setTrouble({ phase: 'retrying' })
        latest.current.onError?.({ ...error, fatal: false })
        retryTimer.current = setTimeout(() => {
            retryTimer.current = undefined
            // A seek that the viewer asked for during the wait replaces the point.
            reload(seek.current ?? point)
        }, next.delay)
    }

    const retry = () => {
        const point = resumePoint()
        clearTimeout(retryTimer.current)
        retryTimer.current = undefined
        tries.current = 0
        setTrouble(null)
        wanted.current = true
        reload({ at: point === 'start' ? (latest.current.startAt ?? 0) : point.at })
    }

    useEffect(() => {
        const element = video.current
        if (element === null) return
        const read = () => {
            if (!element.paused) wanted.current = true
            setState((previous) => ({
                ...previous,
                playing: !element.paused && !element.ended,
                started: previous.started || !element.paused,
                time: element.currentTime,
                duration: Number.isFinite(element.duration) ? element.duration : 0,
                buffered: rangesOf(element),
                volume: element.volume,
                muted: element.muted,
                rate: element.playbackRate,
            }))
        }
        const events = [
            'play',
            'pause',
            'ended',
            'timeupdate',
            'durationchange',
            'loadedmetadata',
            'loadeddata',
            'progress',
            'seeked',
            'volumechange',
            'ratechange',
        ] as const
        for (const name of events) element.addEventListener(name, read)
        const enterPip = () => {
            setPictureInPicture(true)
        }
        const leavePip = () => {
            setPictureInPicture(false)
        }
        element.addEventListener('enterpictureinpicture', enterPip)
        element.addEventListener('leavepictureinpicture', leavePip)
        setPipSupported(document.pictureInPictureEnabled === true && !element.disablePictureInPicture)
        read()
        return () => {
            for (const name of events) element.removeEventListener(name, read)
            element.removeEventListener('enterpictureinpicture', enterPip)
            element.removeEventListener('leavepictureinpicture', leavePip)
        }
    }, [src, sourceKey])

    useEffect(() => {
        const element = video.current
        if (element === null) return
        const metadata = () => {
            takeHeldSeek(element)
            // A seek to where it stands makes WebKit fetch the frame there, which it leaves empty under
            // `preload="metadata"`. Media an engine feeds through `source` keeps its own position.
            if (latest.current.source === undefined && wantsFirstFrame(element)) {
                const at = element.currentTime
                element.currentTime = at
            }
        }
        /**
         * Moves a playhead that a try picked up short of where it was back there, as a browser's own
         * HLS lands the try's seek at the start of the segment it falls in, or holds it where it cannot
         * be moved, and lets the point go once the playhead has played past it.
         */
        const settle = () => {
            const target = resumeTo.current
            if (target === null || holdTimer.current !== undefined || element.seeking || element.readyState < HAVE_METADATA) return
            // Let go once played past the point; one standing at it may still be moved back, as the segment it lands in loads.
            if (element.currentTime > target.at + RESUME_SLACK || target.moves <= 0) {
                resumeTo.current = null
                return
            }
            if (element.currentTime >= target.at - RESUME_SLACK) return
            target.moves -= 1
            const to = resumeCorrection(element.currentTime, target.at, seekableOf(element))
            if (to === null) holdShort(element, target.at)
            else element.currentTime = to
        }
        const time = () => {
            if (tries.current > 0 && element.currentTime > resumedFrom.current + RECOVERED_AFTER) tries.current = 0
            settle()
            // A try that plays is over once the playhead plays on, not once the media loads, which may still wait for data.
            if (trying.current && tryPlays.current && !element.seeking) {
                if (playedOn(lastTick.current, element.currentTime)) over()
                lastTick.current = element.currentTime
            }
            latest.current.onTime?.(element.currentTime)
        }
        const played = () => {
            // Played while a try is held short of its point, as the viewer presses Play: it plays on from there.
            if (holdTimer.current !== undefined) {
                stopHold()
                resumeTo.current = null
            }
            startWatch(element)
            tell(true)
        }
        const paused = () => {
            stopWatch()
            // A pause from the browser's own controls or the app's own code stays in effect. A pause that the
            // player makes, or that the browser makes while the page is hidden, does not.
            const passing = trying.current || failed.current || holdTimer.current !== undefined || away.current
            if (element.isConnected && element.paused && element.error === null && !passing) wanted.current = false
            // A pause on the way out of the page, or while a try loads the media again, is not one to tell.
            if (element.isConnected && !trying.current) tell(false)
        }
        const ended = () => {
            stopWatch()
            wanted.current = false
            latest.current.onEnded?.()
        }
        const recovered = (event: Event) => {
            // Where a try picked up is where it first plays, which an engine starting at a live edge settles only then.
            if (resuming.current && event.type === 'playing') {
                resuming.current = false
                resumedFrom.current = Math.max(element.currentTime, resumeTo.current?.at ?? 0)
            }
            settle()
            // Media played again after a failure, as when the viewer presses Play, has not failed.
            if (failed.current && event.type === 'playing') {
                failed.current = false
                tries.current = 0
                resumedFrom.current = element.currentTime
                tryPlays.current = false
            }
            if (!element.paused) startWatch(element)
            if (!tryPlays.current) over()
        }
        const error = () => {
            // An element emptied on purpose, as a source does when it lets go, has nothing to fail.
            if (!element.hasAttribute('src') && element.srcObject === null) return
            const found = mediaError(element.error)
            if (found !== null) meet(found)
        }
        // A page shown again plays on where it was playing as it was hidden, or wakes a buffer that stalled while away.
        const shown = () => {
            if (document.visibilityState === 'hidden') {
                away.current = !element.paused && !element.ended
                return
            }
            const was = away.current
            away.current = false
            if (failed.current || retryTimer.current !== undefined) return
            const step = onReturn(was, element.paused, element.readyState)
            if (step === 'play') void element.play().catch(() => undefined)
            else if (step === 'nudge') element.currentTime += NUDGE
        }
        element.addEventListener('loadedmetadata', metadata)
        element.addEventListener('timeupdate', time)
        element.addEventListener('play', played)
        element.addEventListener('pause', paused)
        element.addEventListener('ended', ended)
        element.addEventListener('playing', recovered)
        element.addEventListener('loadeddata', recovered)
        element.addEventListener('canplay', recovered)
        element.addEventListener('emptied', stopWatch)
        element.addEventListener('error', error)
        document.addEventListener('visibilitychange', shown)
        return () => {
            element.removeEventListener('loadedmetadata', metadata)
            element.removeEventListener('timeupdate', time)
            element.removeEventListener('play', played)
            element.removeEventListener('pause', paused)
            element.removeEventListener('ended', ended)
            element.removeEventListener('playing', recovered)
            element.removeEventListener('loadeddata', recovered)
            element.removeEventListener('canplay', recovered)
            element.removeEventListener('emptied', stopWatch)
            element.removeEventListener('error', error)
            document.removeEventListener('visibilitychange', shown)
            stopWatch()
            stopHold()
            clearTimeout(retryTimer.current)
            retryTimer.current = undefined
        }
    }, [])

    // Each new media starts afresh: no tries spent, nothing failed, and `startAt` held for its length.
    useEffect(() => {
        const element = video.current
        if (element === null) return
        stopWatch()
        clearTimeout(retryTimer.current)
        retryTimer.current = undefined
        tries.current = 0
        failed.current = false
        trying.current = false
        wanted.current = null
        resuming.current = false
        tryPlays.current = false
        resumeTo.current = null
        stopHold()
        setTrouble(null)
        setState((previous) => (previous.started ? { ...previous, started: false } : previous))
        seek.current = 'start'
        const feed = latest.current.source
        if (feed === undefined) {
            if (src !== undefined && element.getAttribute('src') !== src) element.setAttribute('src', src)
            if (element.readyState >= HAVE_METADATA) takeHeldSeek(element)
        } else connect(element, feed, latest.current.startAt)
        // The media's load dropped a play pressed before it came, so it is asked again.
        if (playWaits.current && (feed !== undefined || src !== undefined)) {
            playWaits.current = false
            void element.play().catch(() => undefined)
        }
        if (feed === undefined) return
        return () => {
            detach.current?.()
            detach.current = null
        }
    }, [src, sourceKey])

    // Each new media starts at the app's speed, which the element keeps through a load as its default.
    useEffect(() => {
        const element = video.current
        if (element === null) return
        element.defaultPlaybackRate = defaultRate
        element.playbackRate = defaultRate
    }, [defaultRate, src, sourceKey])

    useEffect(() => {
        const element = root.current
        const change = () => {
            const next = element !== null && fullscreenElement() === element
            setFullscreen(next)
            if (filled.current === next) return
            filled.current = next
            latest.current.onFullscreenChange?.(next)
        }
        const stop = subscribeFullscreen(change)
        return () => {
            stop()
            if (element !== null) exitFullscreen(element)
        }
    }, [])

    useEffect(() => {
        const element = video.current
        if (element === null) return
        let watched: TextTrack | null = null
        const read = () => {
            const active = watched?.activeCues
            const lines: string[] = []
            if (active !== null && active !== undefined) {
                for (let index = 0; index < active.length; index += 1) {
                    const text = (active[index] as VTTCue).text
                    if (typeof text === 'string') lines.push(cueText(text))
                }
            }
            setCue(lines.join('\n'))
        }
        const apply = () => {
            for (let index = 0; index < element.textTracks.length; index += 1) {
                element.textTracks[index].mode = index === caption ? 'hidden' : 'disabled'
            }
            const next = caption >= 0 ? (element.textTracks[caption] ?? null) : null
            if (next !== watched) {
                watched?.removeEventListener('cuechange', read)
                watched = next
                watched?.addEventListener('cuechange', read)
            }
            read()
        }
        apply()
        element.textTracks.addEventListener('addtrack', apply)
        return () => {
            element.textTracks.removeEventListener('addtrack', apply)
            watched?.removeEventListener('cuechange', read)
        }
    }, [caption, tracks])

    useEffect(
        () => () => {
            clearTimeout(timer.current)
        },
        [],
    )

    // Controls going out of reach under a cover hand their focus to the player, so the keyboard stays in it.
    useLayoutEffect(() => {
        if (covered && controls.current?.contains(document.activeElement) === true) root.current?.focus()
    }, [covered])

    const reveal = useCallback(() => {
        setActive(true)
        clearTimeout(timer.current)
        timer.current = setTimeout(() => {
            setActive(false)
        }, hideAfter)
    }, [hideAfter])

    const playAsked = () => {
        const element = video.current
        if (element === null) return
        if (attached.current === null && !element.hasAttribute('src')) playWaits.current = true
        wanted.current = true
        void element.play().catch((error: unknown) => {
            // A play that the browser refused must not start later, when a try loads the media.
            if (error instanceof DOMException && error.name === 'NotAllowedError') wanted.current = false
        })
    }
    const toggle = () => {
        const element = video.current
        if (element === null) return
        // A try that loads the media leaves the element paused while the button still says Pause.
        const loads = state.playing && tryPlays.current && seek.current !== null
        if ((element.paused || element.ended) && !loads) playAsked()
        else pauseAsked()
    }
    const seekTo = (seconds: number) => {
        const element = video.current
        if (element === null) return
        const at = Math.max(0, seconds)
        // A seek the viewer asks for stands over where a try was to resume.
        resumeTo.current = null
        stopHold()
        // Held for a try that waits, which loads the media again from there.
        if (element.readyState < HAVE_METADATA || retryTimer.current !== undefined) seek.current = { at }
        if (element.readyState < HAVE_METADATA) return
        const end = Number.isFinite(element.duration) ? element.duration : at
        element.currentTime = Math.min(end, at)
    }
    const setVolume = (level: number) => {
        const element = video.current
        if (element === null) return
        element.volume = Math.min(1, Math.max(0, level))
        if (element.volume > 0) element.muted = false
    }
    const toggleMute = () => {
        const element = video.current
        if (element !== null) element.muted = !element.muted
    }
    const setRate = (rate: number) => {
        const element = video.current
        if (element !== null) element.playbackRate = rate
        latest.current.onRateChange?.(rate)
    }
    const toggleFullscreen = () => {
        const container = root.current
        const element = video.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null
        if (container === null) return
        if (fullscreenElement() === container) exitFullscreen(container)
        // A phone with no full screen for an element still plays the video full screen itself.
        else if (!enterFullscreen(container, { cover: element?.webkitEnterFullscreen === undefined })) element?.webkitEnterFullscreen?.()
    }
    const togglePictureInPicture = () => {
        const element = video.current
        if (element === null) return
        if (document.pictureInPictureElement === element) void document.exitPictureInPicture().catch(() => undefined)
        else void element.requestPictureInPicture().catch(() => undefined)
    }

    useImperativeHandle(ref, () => ({
        play: playAsked,
        pause: pauseAsked,
        toggle,
        playing: () => video.current !== null && !video.current.paused && !video.current.ended,
        time: () => video.current?.currentTime ?? 0,
        seekTo: (seconds) => {
            seekTo(seconds)
            reveal()
        },
        seekBy: (seconds) => {
            const pending = seek.current
            seekTo(((pending !== null && pending !== 'start' ? pending.at : undefined) ?? video.current?.currentTime ?? 0) + seconds)
            reveal()
        },
        volume: () => video.current?.volume ?? 1,
        setVolume: (level) => {
            setVolume(level)
            reveal()
        },
        toggleMute: () => {
            toggleMute()
            reveal()
        },
        toggleFullscreen,
        retry,
        focus: () => {
            root.current?.focus()
        },
        stats: () => {
            const element = video.current
            if (element === null) return null
            return readVideoStats(element, attached.current?.stats?.(element) ?? null)
        },
    }))

    const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        if (!keys || covered || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
        const target = event.target as HTMLElement
        if (target.closest('[role=menu]') !== null) return
        const onSlider = target.closest('[role=slider]') !== null || target.getAttribute('type') === 'range'
        const onButton = target.closest('button') !== null
        const element = video.current
        switch (event.key) {
            case ' ':
                if (onButton || onSlider || (live && state.started)) return
                toggle()
                break
            case 'k':
            case 'K':
                if (live && state.started) return
                toggle()
                break
            case 'ArrowLeft':
            case 'ArrowRight':
                if (onSlider || element === null || live) return
                seekTo(element.currentTime + (event.key === 'ArrowLeft' ? -SEEK_STEP : SEEK_STEP))
                break
            case 'ArrowUp':
            case 'ArrowDown':
                if (onSlider || element === null) return
                setVolume(element.volume + (event.key === 'ArrowDown' ? -VOLUME_STEP : VOLUME_STEP))
                break
            case 'f':
            case 'F':
                toggleFullscreen()
                break
            case 'm':
            case 'M':
                toggleMute()
                break
            default:
                return
        }
        event.preventDefault()
        reveal()
    }

    const onPicturePointerUp = (event: PointerEvent<HTMLDivElement>) => {
        if (event.button !== 0) return
        if (event.pointerType === 'touch' && state.playing && !active) {
            reveal()
            return
        }
        // A live feed, once it runs, is watched, not paused: a press on its picture only shows the controls.
        if (live && state.started) {
            reveal()
            return
        }
        toggle()
    }

    // A live feed keeps its controls up once it runs, as a camera's view keeps its name and Live in sight.
    const shown =
        !covered &&
        !bare &&
        (live
            ? state.started || active || held || menuOpen
            : state.playing
              ? active || held || menuOpen
              : state.started || active || held || menuOpen)
    const cueCss = captionCss(captions)
    const captionsBottom = !shown
        ? 'max(1rem, 2.5cqw)'
        : secondLine > 0
          ? `calc(var(--spacing) * 16 + ${String(secondLine)}px)`
          : 'calc(var(--spacing) * 16)'
    const bottomHeld =
        caption >= 0
            ? `calc(${captionsBottom} + 2 * ${String(cueCss.text.lineHeight)} * ${String(cueCss.text.fontSize)})`
            : shown
              ? captionsBottom
              : '0rem'
    // A menu stays inside the player while it fills the screen, and is free to reach past a small one otherwise.
    const menuRoom = fullscreen ? root : undefined
    const at = scrub ?? state.time
    const level = state.muted ? 0 : state.volume
    const chosenQuality = chosenOption(qualities, quality)
    const chosenSound = chosenOption(soundTracks, soundTrack)
    const hasRates = rates.length > 1

    return (
        <VideoPictureProvider value={pictureValue}>
            <div
                ref={root}
                data-slot="video-player"
                data-playing={state.playing || undefined}
                data-controls={covered ? 'covered' : shown ? 'shown' : 'hidden'}
                data-trouble={trouble?.phase}
                style={{ '--video-bottom-held': bottomHeld } as CSSProperties}
                tabIndex={0}
                onKeyDown={onKeyDown}
                onPointerMove={(event) => {
                    if (event.pointerType !== 'touch') reveal()
                }}
                onPointerLeave={() => {
                    if (state.playing) {
                        clearTimeout(timer.current)
                        setActive(false)
                    }
                }}
                onFocus={reveal}
                className={cn(
                    // A double press on the picture goes full screen, so nothing over it is selectable.
                    '@container relative isolate aspect-video w-full overflow-hidden rounded-surface bg-terminal text-terminal-foreground outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50 data-[controls=hidden]:data-playing:cursor-none',
                    fullscreen && 'aspect-auto rounded-none',
                    className,
                )}
            >
                <div
                    ref={viewBox}
                    data-slot="video-view"
                    className="absolute inset-0 origin-top-left transition-transform duration-base ease-out motion-reduce:transition-none"
                >
                    <video
                        ref={attach}
                        src={source === undefined ? src : undefined}
                        poster={poster}
                        autoPlay={autoPlay}
                        loop={loop}
                        muted={startMuted}
                        preload={preload}
                        crossOrigin={crossOrigin}
                        playsInline
                        className="absolute inset-0 size-full object-contain"
                    >
                        {tracks.map((track, index) => (
                            <track
                                key={`${String(index)}-${track.src}`}
                                src={track.src}
                                label={track.label}
                                srcLang={track.lang}
                                kind={track.kind ?? 'subtitles'}
                            />
                        ))}
                    </video>

                    <div aria-hidden className="absolute inset-0" onPointerUp={onPicturePointerUp} onDoubleClick={toggleFullscreen} />

                    {picture !== undefined && picture !== null && picture !== false && (
                        <VideoPictureLayer video={pictureVideo}>{picture}</VideoPictureLayer>
                    )}
                </div>

                {cue !== '' && (
                    <div
                        className="pointer-events-none absolute inset-x-0 z-1 flex justify-center px-4 transition-[bottom] duration-base"
                        style={{ bottom: captionsBottom }}
                    >
                        <p className="max-w-[85%] text-center whitespace-pre-line" style={cueCss.text}>
                            <span className="rounded-mini box-decoration-clone px-[0.3em] py-[0.05em]" style={cueCss.box}>
                                {cue}
                            </span>
                        </p>
                    </div>
                )}

                {/* The first play stands over what the app draws in `overlay`, a lower third on a small player included. */}
                {trouble === null && !covered && !state.started && !state.playing && !shown && (
                    <Button
                        size="lg"
                        square
                        aria-label={words.play}
                        onClick={toggle}
                        className="absolute top-1/2 left-1/2 z-20 size-14 -translate-x-1/2 -translate-y-1/2 rounded-surface bg-terminal/70 text-terminal-foreground shadow-pop backdrop-blur-sm hover:bg-terminal/85 [&_svg:not([class*='size-'])]:size-6"
                    >
                        <Play className="translate-x-px fill-current" aria-hidden />
                    </Button>
                )}

                {trouble !== null && (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4">
                        <div
                            role={trouble.phase === 'failed' ? 'alert' : 'status'}
                            className="pointer-events-auto flex max-w-full flex-col items-center gap-2 rounded-surface bg-terminal/75 px-4 py-3 text-center text-sm text-terminal-foreground shadow-pop backdrop-blur-sm"
                        >
                            {trouble.phase === 'retrying' ? (
                                <p className="flex items-center gap-2">
                                    <Spinner aria-hidden />
                                    {words.retrying}
                                </p>
                            ) : (
                                <>
                                    <p>{trouble.unsupported ? words.unsupported : words.failed}</p>
                                    {!trouble.unsupported && (
                                        <Button variant="ghost" size="sm" onClick={retry} className={ON_PICTURE}>
                                            <RefreshCw aria-hidden />
                                            {words.retry}
                                        </Button>
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                )}

                <div
                    ref={controls}
                    inert={covered || bare}
                    className={cn(
                        'absolute inset-x-0 bottom-0 bg-linear-to-t from-terminal/90 via-terminal/55 to-transparent px-2 pt-10 pb-1.5 transition-opacity duration-base @lg:px-3',
                        shown ? 'opacity-100' : 'pointer-events-none opacity-0',
                    )}
                    onPointerEnter={() => {
                        setHeld(true)
                    }}
                    onPointerLeave={() => {
                        setHeld(false)
                    }}
                    onFocus={() => {
                        setHeld(true)
                    }}
                    onBlur={(event) => {
                        if (!event.currentTarget.contains(event.relatedTarget)) setHeld(false)
                    }}
                >
                    {!live && (
                        <div className="px-1">
                            <Position
                                tone="overlay"
                                at={at}
                                duration={state.duration}
                                buffered={state.buffered}
                                label={words.seek}
                                onSeek={seekTo}
                                onScrub={setScrub}
                            />
                        </div>
                    )}
                    {/* The skips and play are in the middle while both sides have room. Then the title gives way, and at last the rest goes to a second line, so no button lies over another or out of the player. */}
                    <div ref={line} className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                        <div
                            className={cn(
                                'flex h-6 min-w-0 flex-wrap items-center overflow-hidden @md:flex-1 @md:basis-0',
                                !live && 'hidden @md:flex',
                            )}
                        >
                            {/* As tall as the line, so a title without room for a few letters wraps out of sight. */}
                            <span aria-hidden className="h-full" />
                            {live && <LiveMark label={words.live} className="shrink-0 px-1.5 text-terminal-foreground" />}
                            {title !== undefined && (
                                <span className="hidden min-w-20 flex-1 truncate px-1.5 text-sm font-medium text-terminal-foreground @md:inline">
                                    {title}
                                </span>
                            )}
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                            {!live && (
                                <TransportButton tone="overlay" label={words.back} onClick={() => seekTo(at - SKIP)} className={skips}>
                                    <RotateCcw aria-hidden />
                                </TransportButton>
                            )}
                            {stepping && (
                                <TransportButton
                                    tone="overlay"
                                    label={words.previous}
                                    onClick={onPrevious}
                                    disabled={onPrevious === undefined}
                                >
                                    <SkipBack className="fill-current" aria-hidden />
                                </TransportButton>
                            )}
                            {!live && <PlayButton tone="overlay" playing={state.playing} onToggle={toggle} words={words} />}
                            {stepping && (
                                <TransportButton tone="overlay" label={words.next} onClick={onNext} disabled={onNext === undefined}>
                                    <SkipForward className="fill-current" aria-hidden />
                                </TransportButton>
                            )}
                            {!live && (
                                <TransportButton tone="overlay" label={words.forward} onClick={() => seekTo(at + SKIP)} className={skips}>
                                    <RotateCw aria-hidden />
                                </TransportButton>
                            )}
                        </div>
                        <div className="ml-auto flex items-center justify-end gap-0.5 @md:min-w-max @md:flex-1 @md:basis-0">
                            <div className="hidden @3xl:block">
                                <VolumeControl
                                    tone="overlay"
                                    level={level}
                                    muted={state.muted}
                                    onMutedChange={() => toggleMute()}
                                    onVolumeChange={setVolume}
                                    words={words}
                                />
                            </div>
                            <div className="@3xl:hidden">
                                <VolumeControl
                                    tone="overlay"
                                    compact
                                    level={level}
                                    muted={state.muted}
                                    onMutedChange={() => toggleMute()}
                                    onVolumeChange={setVolume}
                                    words={words}
                                />
                            </div>
                            {tracks.length > 0 && (
                                <CaptionsMenu
                                    tracks={tracks}
                                    track={caption}
                                    onTrackChange={(index) => {
                                        choose({ ...chosenOf(choice), track: index < 0 ? null : captionTrackKey(tracks[index]) })
                                    }}
                                    style={captions}
                                    onStyleChange={(change) => {
                                        choose({ ...chosenOf(choice), ...change })
                                    }}
                                    words={words}
                                    container={menuRoom}
                                    onOpenChange={setMenuOpen}
                                />
                            )}
                            {chosenSound !== null && (
                                <DropdownMenu onOpenChange={setMenuOpen}>
                                    <DropdownMenuTrigger
                                        render={
                                            <Button
                                                variant="ghost"
                                                square
                                                aria-label={`${words.soundTrack}: ${chosenSound.label}`}
                                                className={cn(ON_PICTURE, 'hidden @md:inline-flex')}
                                            />
                                        }
                                    >
                                        <AudioLines aria-hidden />
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent container={menuRoom} side="top" align="end" className="w-auto min-w-40">
                                        <OptionGroup options={soundTracks} chosen={chosenSound} onChoose={onSoundTrackChange} />
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            )}
                            {hasRates && (
                                <RateMenu
                                    tone="overlay"
                                    size="md"
                                    rate={state.rate}
                                    rates={rates}
                                    onRateChange={setRate}
                                    label={words.speed}
                                    container={menuRoom}
                                    onOpenChange={setMenuOpen}
                                    className="hidden @md:inline-flex"
                                />
                            )}
                            {chosenQuality !== null && (
                                <DropdownMenu onOpenChange={setMenuOpen}>
                                    <DropdownMenuTrigger
                                        render={
                                            <Button
                                                variant="ghost"
                                                square
                                                aria-label={`${words.quality}: ${chosenQuality.label}`}
                                                className={cn(
                                                    'w-auto min-w-8 px-1.5 font-mono text-xs tabular-nums',
                                                    ON_PICTURE,
                                                    'hidden @md:inline-flex',
                                                )}
                                            />
                                        }
                                    >
                                        {chosenQuality.label}
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent container={menuRoom} side="top" align="end" className="w-auto min-w-24">
                                        <OptionGroup options={qualities} chosen={chosenQuality} onChoose={onQualityChange} />
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            )}
                            {(hasRates || chosenQuality !== null || chosenSound !== null) && (
                                <DropdownMenu onOpenChange={setMenuOpen}>
                                    <DropdownMenuTrigger
                                        render={
                                            <Button
                                                variant="ghost"
                                                square
                                                aria-label={words.more}
                                                className={cn(ON_PICTURE, 'inline-flex @md:hidden')}
                                            />
                                        }
                                    >
                                        <Ellipsis aria-hidden />
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent container={menuRoom} side="top" align="end" className="w-auto min-w-40">
                                        {hasRates && (
                                            <DropdownMenuGroup>
                                                <DropdownMenuLabel>{words.speed}</DropdownMenuLabel>
                                                <DropdownMenuRadioGroup
                                                    value={String(state.rate)}
                                                    onValueChange={(value: string) => setRate(Number(value))}
                                                >
                                                    {rates.map((rate) => (
                                                        <DropdownMenuRadioItem key={rate} value={String(rate)} closeOnClick>
                                                            {formatRate(rate)}
                                                        </DropdownMenuRadioItem>
                                                    ))}
                                                </DropdownMenuRadioGroup>
                                            </DropdownMenuGroup>
                                        )}
                                        {chosenQuality !== null && (
                                            <>
                                                {hasRates && <DropdownMenuSeparator />}
                                                <DropdownMenuGroup>
                                                    <DropdownMenuLabel>{words.quality}</DropdownMenuLabel>
                                                    <OptionGroup options={qualities} chosen={chosenQuality} onChoose={onQualityChange} />
                                                </DropdownMenuGroup>
                                            </>
                                        )}
                                        {chosenSound !== null && (
                                            <>
                                                {(hasRates || chosenQuality !== null) && <DropdownMenuSeparator />}
                                                <DropdownMenuGroup>
                                                    <DropdownMenuLabel>{words.soundTrack}</DropdownMenuLabel>
                                                    <OptionGroup options={soundTracks} chosen={chosenSound} onChoose={onSoundTrackChange} />
                                                </DropdownMenuGroup>
                                            </>
                                        )}
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            )}
                            {actions !== undefined && actions !== null && actions !== false && (
                                <div className="hidden @md:contents">{actions}</div>
                            )}
                            {pipSupported && (
                                <Button
                                    variant="ghost"
                                    square
                                    aria-label={pictureInPicture ? words.exitPictureInPicture : words.pictureInPicture}
                                    aria-pressed={pictureInPicture}
                                    onClick={togglePictureInPicture}
                                    className={cn(ON_PICTURE, 'hidden @sm:inline-flex')}
                                >
                                    <PictureInPicture2 aria-hidden />
                                </Button>
                            )}
                            <Button
                                variant="ghost"
                                square
                                aria-label={fullscreen ? words.exitFullscreen : words.fullscreen}
                                onClick={toggleFullscreen}
                                className={ON_PICTURE}
                            >
                                {fullscreen ? <Minimize aria-hidden /> : <Maximize aria-hidden />}
                            </Button>
                        </div>
                    </div>
                </div>

                {covered && (
                    <div
                        data-slot="video-cover"
                        className="absolute inset-0 z-10 flex items-center justify-center overflow-y-auto bg-terminal/75 p-2 backdrop-blur-sm @lg:p-3"
                    >
                        {cover}
                    </div>
                )}

                {overlay !== undefined && overlay !== null && overlay !== false && (
                    <div
                        data-slot="video-overlay"
                        className="pointer-events-none absolute inset-0 z-10 flex items-start p-2 *:pointer-events-auto @lg:p-3"
                    >
                        {overlay}
                    </div>
                )}
            </div>
        </VideoPictureProvider>
    )
}

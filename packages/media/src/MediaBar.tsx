'use client'

import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'

import { usePanelSize } from '@winterop-com/sokkel-ui/hooks/use-panel-size'
import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { ResizeHandle } from '@winterop-com/sokkel-ui/ResizeHandle'
import { useWords } from '@winterop-com/sokkel-ui/lib/words'
import { grows, LINE, WIDE, type MediaBarLayout } from './bar-growth'
import { chapterIndex, chapterSpan, nextChapterStart, previousChapterStart, seekPoint, waveformSpan } from './chapters'
import { LineBar, PanelBar, RowsBar, StageBar, type BarProps } from './MediaBarLayouts'
import {
    type Deck,
    type MediaBarWords,
    type MediaSteps,
    type MediaTimeline,
    type MediaVisualizerOption,
    type RepeatMode,
} from './MediaBarParts'
import { kindOf, MEDIA_BAR_PART } from './MediaBarParts.shared'
import { MEDIA_RATES } from '@winterop-com/sokkel-ui/media/MediaControls.shared'
import { useOneSound } from '@winterop-com/sokkel-ui/media/one-sound'
import type { SoundKind } from '@winterop-com/sokkel-ui/media/SoundVisualizer'
import type { MediaRange } from '@winterop-com/sokkel-ui/media/time'
import type { MediaSkip } from './media-session'
import { MEDIA_SKIP } from './MediaBar.shared'

export { MEDIA_SKIP, rowsHeightFor, MEDIA_RATES } from './MediaBar.shared'

/** The fullscreen view and its visualizer, fetched once a bar that opens it is drawn, after the page. */
const loadFullscreen = () => import('./MediaFullscreen')
const MediaFullscreen = lazy(() => loadFullscreen().then((module) => ({ default: module.MediaFullscreen })))

export type { MediaBarLayout } from './bar-growth'
export type { MediaBarWords, MediaSteps, MediaTimeline, MediaVisualizerOption, RepeatMode } from './MediaBarParts'
export type { MediaSkip } from './media-session'

/** The most of the window's height the bar takes, whatever its size, so the page keeps the rest. */
const WINDOW_SHARE = 0.5

const BARS: Record<MediaBarLayout, (props: BarProps) => ReactNode> = { rows: RowsBar, panel: PanelBar, stage: StageBar }

export interface MediaBarProps {
    title: ReactNode
    /** The line below the title in the bar with one line. The default is the artist and the album. */
    subtitle?: ReactNode
    /** The artist. The name is below the large title. In the bar with one line, it is below the title with the album. */
    artist?: ReactNode
    /** The album. The name is in the line above the large title. In the bar with one line, it is beside the artist. */
    album?: ReactNode
    /** The year, in the line above the large title. */
    year?: ReactNode
    /**
     * The number of the current item, shown as "Track 13 of 16" in the line above the large title. While
     * previous and next step through chapters, it shows as "Chapter 3 of 12". With `chapters`, the bar counts
     * the current chapter in its place.
     */
    trackNumber?: number
    trackCount?: number
    /**
     * A square picture for the current item, which fills its box to the edges. Without it, the bar shows a
     * cover from `placeholderSeed`, or a note icon.
     */
    artwork?: ReactNode
    /**
     * A stable id, such as that of the album, for a drawn cover when there is no `artwork`. `Artwork` draws
     * the same cover for this id in other places.
     */
    placeholderSeed?: string
    playing: boolean
    onPlayingChange: (playing: boolean) => void
    /**
     * Whether play pauses the other sounds of the library. When another sound starts, it pauses this bar
     * through `onPlayingChange(false)`. Thus only one sound plays at a time. A muted bar does not pause the
     * others.
     */
    exclusive?: boolean
    /**
     * The position in seconds from the start, as the app last got it, for example on the element's
     * `timeupdate`. The bar counts the chapters from it, and shows it while paused. Without `media` or
     * `getPosition`, the bar always shows it.
     */
    position: number
    /**
     * The element that plays. While it plays, the scrubber and its times read its `currentTime` on every
     * animation frame. Thus they move smoothly, and not in the steps of a quarter of a second from
     * `timeupdate`.
     */
    media?: HTMLMediaElement | null
    /**
     * Reads the position in seconds from the start, in place of `media`. The bar calls it on every animation
     * frame while it plays. Use it for a clock that is not that of one element, such as a timeline with more
     * than one file.
     */
    getPosition?: () => number
    /** The length in seconds. It is zero when it is not known, which disables seek. */
    duration: number
    onSeek: (seconds: number) => void
    /**
     * A live stream, such as a radio station. A Live mark replaces the scrubber and the times. Seek, skip and
     * the speed menu are off. The app can still give previous and next.
     */
    live?: boolean
    /**
     * The start of each chapter, in seconds from the start of the item, in order. Previous and next then step
     * through the chapters, and their names say so.
     *
     * Without `onPrevious` or `onNext`, they seek. Previous goes to the start of the chapter, or to the
     * chapter before it in the first three seconds. Next goes to the start of the next chapter.
     */
    chapters?: readonly number[]
    /**
     * The unit of the steps for previous and next, also in their names. The default is `chapter` with
     * `chapters`, and `track` without.
     */
    steps?: MediaSteps
    /** The range of the scrubber and its times: the full item (the default), or the current chapter with `chapters`. */
    timeline?: MediaTimeline
    /**
     * The interval of the skip buttons back and forward, in seconds, which also shows on their icons. The
     * default is 15. The two can be different, such as `{ back: 15, forward: 30 }` for a podcast.
     *
     * The buttons show when there is a `skip` or an `onSkip`. `useMediaSession` accepts the same value for
     * the seek buttons of the system.
     */
    skip?: MediaSkip
    /** Moves by the given number of seconds, which is negative for back. Without it, a skip seeks through `onSeek`. */
    onSkip?: (seconds: number) => void
    /** The speed of the playback, as a multiple of the normal speed. The default is 1. */
    rate?: number
    /** The speeds in the menu. The default is `MEDIA_RATES`. */
    rates?: readonly number[]
    /** Called with the chosen speed. The speed menu, with text such as "1x", shows only with this handler. */
    onRateChange?: (rate: number) => void
    /** The loaded ranges, in seconds. */
    buffered?: readonly MediaRange[]
    /**
     * The loudness of the track from start to end, with each level from 0 to 1. It is the scrubber of the bar
     * when the bar is tall.
     */
    waveform?: readonly number[]
    /**
     * A live picture of the sound, given at full strength. When the bar is tall, the picture is faint behind
     * the words, on top of the waveform. The fullscreen view shows it at full strength.
     *
     * A `SoundVisualizer` gets the kind that the user chooses in the fullscreen view, and is centered there
     * for the `stage` layout. The bar draws any other node as given.
     */
    visualizer?: ReactNode
    /** The volume, from 0 to 1. */
    volume: number
    onVolumeChange: (volume: number) => void
    muted?: boolean
    onMutedChange?: (muted: boolean) => void
    /** Called on a press of previous. Previous and next are disabled when they have no handler. */
    onPrevious?: () => void
    onNext?: () => void
    /** Whether shuffle is on. The shuffle button shows only when it has a handler. */
    shuffle?: boolean
    onShuffleChange?: (shuffle: boolean) => void
    /** The repeat mode. The repeat button shows only when it has a handler, and a press goes to the next mode. */
    repeat?: RepeatMode
    onRepeatChange?: (repeat: RepeatMode) => void
    /** Controls at the end of the bar, such as a queue button. */
    extra?: ReactNode
    /**
     * The app's own display of the current item, such as the readout of a deck. It must itself show what
     * plays and the position.
     *
     * In the bar with one line and in the `rows` layout, it replaces the words and the scrubber. It is beside
     * the cover and before the playback buttons. `panel`, `stage` and the fullscreen view keep their own
     * words and scrubber.
     */
    face?: ReactNode
    /** The layout of the bar when the user drags it taller than its one line. The default is `rows`. */
    layout?: MediaBarLayout
    /** The height in pixels, when the app controls it with `onSizeChange`. */
    size?: number
    onSizeChange?: (size: number) => void
    /** Whether the user can drag the top edge to change the height of the bar. */
    resizable?: boolean
    /** The minimum height in pixels. The default is that of the bar with one line. */
    minSize?: number
    /** The maximum height in pixels. The default is 360. The bar is never higher than half of the window. */
    maxSize?: number
    /**
     * The height of the bar in pixels at the start, and after a double click on the edge. The default is the
     * bar with one line.
     */
    defaultSize?: number
    /** Whether the bar shows the button that opens the fullscreen view. */
    expandable?: boolean
    /** Whether the fullscreen view is open, when the app controls it with `onFullscreenChange`, for example from its own key. */
    fullscreen?: boolean
    onFullscreenChange?: (fullscreen: boolean) => void
    /**
     * Whether the fullscreen view is open at the start. It then covers the window and does not ask the
     * browser for full screen, because there was no press. The button of the bar does ask.
     */
    defaultFullscreen?: boolean
    /**
     * The lyrics of the current item, such as a `Lyrics` that follows `position`. With them, the fullscreen
     * view has a lyrics button in its corner. The button shows them in place of the visualizer.
     */
    lyrics?: ReactNode
    /** Whether the fullscreen view shows the lyrics, when the app controls it with `onLyricsShownChange`. */
    lyricsShown?: boolean
    onLyricsShownChange?: (shown: boolean) => void
    /** Whether the fullscreen view shows the lyrics at the start. */
    defaultLyricsShown?: boolean
    /** Controls for the current item in the fullscreen view, such as a star. They are at the end of the line below the title. */
    fullscreenActions?: ReactNode
    /**
     * The kind of the visualizer in the fullscreen view, when the app controls it with
     * `onVisualizerKindChange`. The default is the kind of the given visualizer.
     */
    visualizerKind?: SoundKind
    onVisualizerKindChange?: (kind: SoundKind) => void
    /**
     * The app's own looks for the visualizer, such as the styles in its settings. The picker of the
     * fullscreen view lists them in place of the library's kinds, and gives the chosen id to
     * `onVisualizerOptionChange`.
     *
     * The app changes each id into props of its `visualizer` (`kind`, `align`, `mirror`, `ramp`, `effect`).
     * The view draws the visualizer as given.
     */
    visualizerOptions?: readonly MediaVisualizerOption[]
    /**
     * The id of the current option, when the app controls it with `onVisualizerOptionChange`. The default is
     * the first option.
     */
    visualizerOption?: string
    onVisualizerOptionChange?: (id: string) => void
    words?: Partial<MediaBarWords>
    className?: string
}

/**
 * The audio player at the bottom of a screen, as a bar with one line that can become taller. The current item
 * is at the left. The playback buttons and the position are in the middle. The volume, the extra controls and
 * the fullscreen button are at the right. The cover grows with the height of the bar.
 *
 * **Taller bar.** Above approximately 96 pixels, the bar changes to its `layout`, which grows continuously
 * from there. In each layout, the `waveform` of the track is the scrubber, and the `visualizer` is faint
 * behind the words:
 *
 * - `rows` (the default): the cover is across two rows. The top row has the current item, the playback
 *   buttons and the volume. The bottom row has a waveform as wide as the remaining bar, which grows from 18
 *   to 96 pixels.
 * - `panel`: the large panel of the current item. The cover touches the edges and is as tall as the bar. A
 *   line in the accent color (the place, the album, the year) is above the title and the artist. The waveform
 *   is below them, and the playback buttons are along the bottom.
 * - `stage`: a stage, centered on the bar between the cover and the volume. The words are above a wide
 *   waveform, and the playback buttons are below it.
 *
 * **Height.** The user drags the top edge to change the height, and a double click on the edge resets it. By
 * default, the bar controls its own height and starts with `defaultSize`. With `size` and `onSizeChange`, the
 * app controls it, for example to restore a stored height. `rowsHeightFor` gives the height for the size of a
 * cover, for use in `defaultSize`. With `resizable={false}`, the height is fixed. The bar is never higher
 * than half of the window.
 *
 * **Fullscreen view.** The button in the corner opens `MediaFullscreen`, arranged as the layout. It is a dark
 * room in every theme, with the visualizer at full strength. It has a picker for the kind of the visualizer,
 * or for the app's own looks in `visualizerOptions`. The title is never cut, and Escape closes the view.
 *
 * With `lyrics`, a button in its corner shows them in place of the visualizer. `fullscreenActions` puts
 * controls such as a star below the title. The view loads after the first draw of the bar, so it is ready for
 * a press on the button.
 *
 * **Long items.** These props are for a book or a podcast:
 *
 * - `skip` and `onSkip` add buttons that move back and forward by an interval, which shows on them. The
 *   interval can be different for each direction.
 * - `onRateChange` adds a speed menu.
 * - `chapters` changes previous and next into chapter steps. `timeline="chapter"` then measures the time in
 *   the chapter.
 *
 * `live` is for a stream without a length, such as a radio station. A Live mark is in place of the position,
 * and it is not possible to seek.
 *
 * **Position.** The app controls the bar. It draws the given `position` until it reports a seek through
 * `onSeek`. With the `media` element (or `getPosition`), it reads the position on every animation frame while
 * it plays, so the scrubber and its times move smoothly.
 *
 * **Other layouts.** `face` is the app's own display of the current item. It replaces the words and the
 * scrubber in the bar with one line and in `rows`. When the bar is narrower than 672 pixels, the one line
 * becomes two rows. The title is beside the playback buttons, and the position is below them. Every layout
 * then leaves shuffle, repeat and volume to the device.
 */
export function MediaBar({
    title,
    subtitle,
    artist,
    album,
    year,
    trackNumber,
    trackCount,
    artwork,
    placeholderSeed,
    playing,
    onPlayingChange,
    exclusive = true,
    position,
    media,
    getPosition,
    duration,
    onSeek,
    live = false,
    chapters,
    steps,
    timeline = 'whole',
    skip,
    onSkip,
    rate = 1,
    rates = MEDIA_RATES,
    onRateChange,
    buffered,
    waveform,
    visualizer,
    volume,
    onVolumeChange,
    muted = false,
    onMutedChange,
    onPrevious,
    onNext,
    shuffle = false,
    onShuffleChange,
    repeat = 'off',
    onRepeatChange,
    extra,
    face,
    layout = 'rows',
    size,
    onSizeChange,
    resizable = true,
    minSize = LINE,
    maxSize = 360,
    defaultSize,
    expandable = true,
    fullscreen,
    onFullscreenChange,
    defaultFullscreen = false,
    lyrics,
    lyricsShown,
    onLyricsShownChange,
    defaultLyricsShown = false,
    fullscreenActions,
    visualizerKind,
    onVisualizerKindChange,
    visualizerOptions,
    visualizerOption,
    onVisualizerOptionChange,
    words: given,
    className,
}: MediaBarProps) {
    const words = useWords(MEDIA_BAR_PART, given)
    useOneSound(() => onPlayingChange(false), playing && !muted && volume > 0, exclusive)
    const [scrub, setScrub] = useState<number | null>(null)
    const bar = useRef<HTMLDivElement | null>(null)
    const box = useBox(bar)
    const room = useWindowHeight()
    const held = usePanelSize({ size, onSizeChange, rest: defaultSize ?? minSize, fallback: minSize, min: minSize, max: maxSize })
    const top = Math.max(minSize, Math.min(maxSize, Math.floor(room * WINDOW_SHARE)))
    const shown = Math.min(top, Math.max(minSize, held.size ?? minSize))
    const grown = grows(layout, shown)

    const [ownOpen, setOwnOpen] = useState(defaultFullscreen)
    const open = fullscreen ?? ownOpen
    // Open since the bar was first drawn, so drawn over the window without asking the browser.
    const [first, setFirst] = useState(open)
    if (first && !open) setFirst(false)
    const setOpen = (next: boolean) => {
        if (fullscreen === undefined) setOwnOpen(next)
        onFullscreenChange?.(next)
    }
    // Fetched after the first paint, so the browser's fullscreen is asked for within the press that opens it.
    useEffect(() => {
        if (expandable) void loadFullscreen()
    }, [expandable])

    const [ownLyrics, setOwnLyrics] = useState(defaultLyricsShown)
    const setLyrics = (next: boolean) => {
        if (lyricsShown === undefined) setOwnLyrics(next)
        onLyricsShownChange?.(next)
    }

    const slotKind = kindOf(visualizer)
    const [ownKind, setOwnKind] = useState<SoundKind>(slotKind ?? 'spectrum')
    const kind = visualizerKind ?? ownKind
    const setKind = (next: SoundKind) => {
        if (visualizerKind === undefined) setOwnKind(next)
        onVisualizerKindChange?.(next)
    }
    const [ownOption, setOwnOption] = useState<string | undefined>(undefined)
    const option = visualizerOption ?? ownOption ?? visualizerOptions?.[0]?.id
    const setOption = (next: string) => {
        if (visualizerOption === undefined) setOwnOption(next)
        onVisualizerOptionChange?.(next)
    }

    const marked = chapters !== undefined && chapters.length > 0 ? chapters : undefined
    const stepping = steps ?? (marked === undefined ? 'track' : 'chapter')
    const chapter = marked === undefined ? -1 : chapterIndex(marked, position)
    // On a chapter's timeline the scrubber spans the chapter, and its positions are the chapter's own.
    const span =
        marked !== undefined && timeline === 'chapter' && chapter >= 0
            ? chapterSpan(marked, chapter, duration)
            : { start: 0, end: duration }
    const whole = span.start === 0 && span.end === duration
    // Previous and next step through the chapters given, counting them and seeking between them.
    const byChapter = marked !== undefined && stepping === 'chapter' && !live
    const counted = byChapter ? (chapter >= 0 ? chapter + 1 : undefined) : trackNumber
    const count = byChapter ? marked.length : trackCount
    const placeOf = stepping === 'chapter' ? words.chapterOf : words.trackOf
    const interval = skip ?? (onSkip === undefined ? undefined : MEDIA_SKIP)
    const seekWithin = (seconds: number) => {
        const to = seekPoint(seconds, duration)
        if (to !== undefined) onSeek(to)
    }
    const nextStart = byChapter ? nextChapterStart(marked, position) : undefined
    const read = getPosition ?? (media === undefined || media === null ? undefined : () => media.currentTime)

    const deck: Deck = {
        words,
        title,
        subtitle,
        artist,
        album,
        year,
        place: counted === undefined ? undefined : placeOf(counted, count),
        artwork,
        placeholderSeed,
        playing,
        onPlayingChange,
        at: scrub ?? position - span.start,
        clock: read === undefined || scrub !== null ? undefined : () => read() - span.start,
        duration: span.end - span.start,
        onSeek: (seconds) => onSeek(span.start + seconds),
        onScrub: setScrub,
        live,
        buffered: whole
            ? buffered
            : buffered
                  ?.map((range) => ({
                      start: Math.max(range.start, span.start) - span.start,
                      end: Math.min(range.end, span.end) - span.start,
                  }))
                  .filter((range) => range.end > range.start),
        waveform: waveform === undefined || whole ? waveform : waveformSpan(waveform, duration, span.start, span.end),
        level: muted ? 0 : volume,
        muted,
        onMutedChange,
        onVolumeChange,
        onPrevious: onPrevious ?? (byChapter ? () => seekWithin(previousChapterStart(marked, position)) : undefined),
        onNext: onNext ?? (nextStart === undefined ? undefined : () => seekWithin(nextStart)),
        steps: stepping,
        skip: interval,
        onSkip: interval === undefined ? undefined : (onSkip ?? ((seconds) => seekWithin(position + seconds))),
        rate,
        rates,
        onRateChange,
        shuffle,
        onShuffleChange,
        repeat,
        onRepeatChange,
        extra,
        face: face === null || face === false ? undefined : face,
    }
    const Bar = grown ? BARS[layout] : LineBar

    return (
        <>
            <div
                ref={bar}
                data-slot="media-bar"
                data-playing={playing || undefined}
                data-layout={layout}
                data-size={grown ? 'grown' : 'line'}
                className={cn(
                    '@container relative flex flex-col border-t border-border-strong bg-sidebar text-sidebar-foreground',
                    !grown && 'justify-center',
                    className,
                )}
                style={grown ? { height: shown } : { minHeight: shown }}
            >
                {resizable && held.changeable && (
                    <ResizeHandle
                        target={bar}
                        size={Math.max(shown, box.height)}
                        onSize={held.set}
                        onReset={held.reset}
                        min={minSize}
                        max={top}
                        axis="y"
                        grows={-1}
                        follow={false}
                        label={words.resize}
                        className="absolute inset-x-0 top-0 z-10 my-0 -translate-y-1/2"
                    />
                )}
                <div className={cn(grown && 'min-h-0 flex-1 overflow-hidden')}>
                    <Bar
                        deck={deck}
                        height={shown}
                        width={box.width}
                        visualizer={open ? undefined : visualizer}
                        onFullscreen={expandable ? () => setOpen(true) : undefined}
                    />
                </div>
            </div>
            {open && (
                <Suspense fallback={null}>
                    <MediaFullscreen
                        deck={deck}
                        layout={layout}
                        visualizer={visualizer}
                        pickable={slotKind !== undefined}
                        kind={kind}
                        onKindChange={setKind}
                        visualizerOptions={visualizerOptions}
                        visualizerOption={option}
                        onVisualizerOptionChange={setOption}
                        onLeave={() => setOpen(false)}
                        native={!first}
                        lyrics={lyrics}
                        lyricsShown={lyricsShown ?? ownLyrics}
                        onLyricsShownChange={setLyrics}
                        actions={fullscreenActions}
                    />
                </Suspense>
            )}
        </>
    )
}

/**
 * The element's width and outer height, measured before paint and on every resize; `WIDE` across
 * until measured. The one line may stand taller than its size, so a drag starts from the height.
 */
function useBox(ref: RefObject<HTMLDivElement | null>): { width: number; height: number } {
    const [box, setBox] = useState({ width: WIDE, height: 0 })
    useLayoutEffect(() => {
        const element = ref.current
        if (element === null) return
        const measure = () =>
            setBox((last) =>
                last.width === element.clientWidth && last.height === element.offsetHeight
                    ? last
                    : { width: element.clientWidth, height: element.offsetHeight },
            )
        measure()
        const observer = new ResizeObserver(measure)
        observer.observe(element)
        return () => observer.disconnect()
    }, [ref])
    return box
}

/** The window's height, followed as it is resized. */
function useWindowHeight(): number {
    const [height, setHeight] = useState(() => (typeof window === 'undefined' ? 900 : window.innerHeight))
    useEffect(() => {
        const measure = () => setHeight(window.innerHeight)
        measure()
        window.addEventListener('resize', measure)
        return () => window.removeEventListener('resize', measure)
    }, [])
    return height
}

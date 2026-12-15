'use client'

import { Captions, ChevronLeft, ChevronRight, Maximize, Minimize, Presentation } from 'lucide-react'
import {
    useEffect,
    useLayoutEffect,
    useRef,
    useState,
    useSyncExternalStore,
    type CSSProperties,
    type KeyboardEvent,
    type MouseEvent,
    type ReactNode,
    type RefObject,
} from 'react'

import { useStored, type Store } from '@winterop-com/sokkel-ui/hooks/use-stored'
import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { enterFullscreen, exitFullscreen, fullscreenElement, subscribeFullscreen } from '@winterop-com/sokkel-ui/lib/fullscreen'
import { useWords } from '@winterop-com/sokkel-ui/lib/words'
import {
    CAPTIONS_KEY,
    captionCss,
    captionSettings,
    isCaptionChoice,
    type CaptionSettings,
    type CaptionStyle,
} from '@winterop-com/sokkel-ui/media/captions'
import { formatTime } from '@winterop-com/sokkel-ui/media/time'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import {
    captionAt,
    clampStop,
    cueAt,
    cueSeek,
    DECK_PART,
    deckKeyAction,
    moveStop,
    stepCount,
    stopIndex,
    type DeckCaption,
    type DeckCue,
    type DeckStop,
    type DeckView,
} from './Deck.shared'
import { SlideStepProvider } from './slide-step'

export {
    captionAt,
    clampStop,
    cueAt,
    cueSeek,
    DECK_MESSAGES,
    DECK_PART,
    DECK_VIEWS,
    DECK_WORDS,
    deckKeyAction,
    deckStops,
    moveStop,
    stepCount,
    stopIndex,
} from './Deck.shared'
export type { DeckCaption, DeckCue, DeckKeyAction, DeckStop, DeckView } from './Deck.shared'

/** The words a deck says, each with an English default. */
export interface DeckWords {
    /** What a screen reader calls the deck. */
    deck: string
    /** What a screen reader calls each slide. */
    slide: string
    previous: string
    next: string
    fullscreen: string
    exitFullscreen: string
    /** The button that shows the presenter's view, with the next slide and the notes. */
    presenter: string
    /** The button that goes back to the slide alone. */
    audience: string
    captions: string
    /** The presenter view's head over the slide's notes. */
    notes: string
    /** In the notes' place, for a slide with none. */
    noNotes: string
    /** The presenter view's head over the next slide. */
    nextSlide: string
    /** In the next slide's place on the last stop. */
    end: string
    /** The presenter view's label before the time elapsed. */
    elapsed: string
    /** Where the deck stands, for the counter and a screen reader: "Slide 3 of 10". */
    slideOf: (number: number, count: number) => string
    /** Where a slide of several steps stands: "Step 2 of 4". */
    stepOf: (number: number, count: number) => string
}

/** One slide of a deck. */
export interface DeckSlide {
    /** What the slide is, kept across renders as its key: its place in the deck by default. */
    id?: string
    /** What it shows: a slide layout (`TitleSlide`, `StepsSlide`, ...) or a free `Slide`, laid out on the stage. */
    content: ReactNode
    /** How many steps it reveals one by one, 1 by default: a `StepsSlide` takes as many as it has items. */
    steps?: number
    /** The speaker's notes, shown in the presenter view. */
    notes?: ReactNode
    /** What it is called, for a screen reader with where the deck stands: "Slide 3 of 10: The plan". */
    title?: string
    /** Drawn over this slide alone, as `overlay` is over every one. */
    overlay?: ReactNode
}

export interface DeckProps {
    slides: readonly DeckSlide[]
    /** The slide showing, counted from 0, held by the app. */
    slide?: number
    /** The slide it opens at when the deck holds it: the first by default. */
    defaultSlide?: number
    /** Heard with every slide it moves to, whoever moved it: a key, a button or a narration's cue. */
    onSlideChange?: (slide: number) => void
    /** The step of the slide showing, counted from 0, held by the app. */
    step?: number
    defaultStep?: number
    /** Heard with every step it moves to; a new slide starts at 0. */
    onStepChange?: (step: number) => void
    /** The slide alone, or the presenter's view, with the next slide, the notes and the time. */
    view?: DeckView
    defaultView?: DeckView
    onViewChange?: (view: DeckView) => void
    /**
     * The moments of a narration that move the deck, in order of their start. With `position`, the
     * deck plays to the narration: the slide and step showing are the cue's in force at `position`,
     * and next and previous ask `onSeek` for the next or the previous cue's start.
     */
    cues?: readonly DeckCue[]
    /** Where the narration is, in seconds, from the app's media element or clock: `DeckPlayer` hands it its narration's. */
    position?: number
    /** Asked with where to go when someone moves a deck that plays to a narration; the app seeks its media there. */
    onSeek?: (seconds: number) => void
    /**
     * The narration's captions: the one at `position` is drawn at the foot of the stage in the
     * viewer's caption settings, those `VideoPlayer`'s captions menu keeps, and the lower third keeps
     * above it. C turns them off and on, as Off in that menu does.
     */
    captions?: readonly DeckCaption[]
    /** How captions look until the viewer chooses otherwise, as `VideoPlayer`'s `captionDefaults`. */
    captionDefaults?: Partial<CaptionStyle>
    /** Where the viewer's caption settings are kept, as `VideoPlayer`'s `captionStore`: `localStorage` by default. */
    captionStore?: Store<Partial<CaptionSettings>>
    /** Drawn over every slide, on the stage: a `ChapterBadge` saying where the talk stands. */
    overlay?: ReactNode
    /** The time the talk has run, in seconds, from the app's clock: shown in the presenter view. */
    elapsed?: number
    /** Whether the line along the stage's foot shows how far through the deck it is: true by default. */
    progress?: boolean
    /** Whether the bar of buttons under the stage shows: true by default. Keys work either way. */
    controls?: boolean
    /** Whether the deck fills the height it is given, the stage taking what the bar leaves; else the stage is 16:9 at the deck's width. */
    fill?: boolean
    /** Under the stage and its bar, in full screen too: `DeckPlayer` puts its narration's player here. */
    foot?: ReactNode
    words?: Partial<DeckWords>
    className?: string
}

const noStore = () => () => undefined
const nothing = () => undefined

/** What the viewer chose so far, as kept: an object of the fields they set, or none. */
const chosenOf = (choice: unknown): Partial<CaptionSettings> => (isCaptionChoice(choice) ? choice : {})

/** The viewer's caption choices and the way to change them: the app's store when it hands one, else `localStorage`, as `VideoPlayer` keeps them. */
function useCaptionChoice(store: Store<Partial<CaptionSettings>> | undefined): [unknown, (next: Partial<CaptionSettings>) => void] {
    const [kept, keep] = useStored<Partial<CaptionSettings>>(CAPTIONS_KEY, {}, { check: isCaptionChoice })
    const held = useSyncExternalStore(store?.subscribe ?? noStore, store?.get ?? nothing, store?.get ?? nothing)
    return store === undefined ? [kept, keep] : [held, store.set]
}

/** The share of its size the stage's box gives the slide, laid out at one size: the smaller of the width's and the height's; null until measured. */
function useFit(box: RefObject<HTMLElement | null>, canvas: RefObject<HTMLElement | null>): number | null {
    const [scale, setScale] = useState<number | null>(null)
    useLayoutEffect(() => {
        const outer = box.current
        const inner = canvas.current
        if (outer === null || inner === null || typeof ResizeObserver === 'undefined') return
        const measure = () => {
            const width = inner.offsetWidth
            const height = inner.offsetHeight
            if (width === 0 || height === 0 || outer.clientWidth === 0 || outer.clientHeight === 0) return
            setScale(Math.min(outer.clientWidth / width, outer.clientHeight / height))
        }
        measure()
        const observer = new ResizeObserver(measure)
        observer.observe(outer)
        return () => observer.disconnect()
    }, [box, canvas])
    return scale
}

interface StageProps {
    slide: DeckSlide | undefined
    stop: DeckStop
    overlay?: ReactNode
    /** The caption showing, with how captions look, while they are on. */
    caption?: { text: string | undefined; style: CaptionStyle }
    /** How far through the deck it is, from 0 to 1, for the line along its foot. */
    progress?: number
    /** A preview: drawn for the eye alone, out of the reading order and taking no focus. */
    preview?: boolean
    label?: string
    roleDescription?: string
    className?: string
    onClick?: (event: MouseEvent<HTMLDivElement>) => void
}

/**
 * A slide on the stage: laid out at one size, 64 by 36 rem, and scaled to fit its box, centered,
 * with the stage's dark ground around it where the box is not 16:9. The stage wears the dark scheme
 * whatever the page's, as a scope of its own (`data-theme-scope`), so a chart or a table put on a
 * slide reads its dark tokens. The slide's overlay, the deck's
 * overlay, the caption and the progress line are laid out on it too, so all of it keeps its share
 * of the picture at any size, as a video's frame does.
 */
function Stage({ slide, stop, overlay, caption, progress, preview, label, roleDescription, className, onClick }: StageProps) {
    const box = useRef<HTMLDivElement>(null)
    const canvas = useRef<HTMLDivElement>(null)
    const scale = useFit(box, canvas)
    const steps = stepCount(slide?.steps)
    const look = caption === undefined ? undefined : captionCss(caption.style)
    // What the stage holds at its foot for captions while they are on, which a lower third keeps above, as over a video.
    const held =
        look === undefined ? '0rem' : `calc(max(1rem, 2.5cqw) + 2 * ${String(look.text.lineHeight)} * ${String(look.text.fontSize)})`
    return (
        <div
            ref={box}
            data-slot={preview ? 'deck-preview' : 'deck-stage'}
            data-theme-scope=""
            aria-hidden={preview || undefined}
            inert={preview || undefined}
            onClick={onClick}
            className={cn('dark relative isolate w-full overflow-hidden bg-terminal text-terminal-foreground scheme-dark', className)}
        >
            <div
                ref={canvas}
                role={preview ? undefined : 'group'}
                aria-roledescription={preview ? undefined : roleDescription}
                aria-label={preview ? undefined : label}
                data-slot="deck-canvas"
                className={cn(
                    '@container absolute start-1/2 top-1/2 h-144 w-256 overflow-hidden bg-terminal',
                    scale === null && 'invisible',
                )}
                style={
                    {
                        transform: `translate(-50%, -50%) scale(${String(scale ?? 1)})`,
                        '--video-bottom-held': held,
                        // The captions' smallest size is a reader's, not the slide's: undone by the scale, it holds on a phone.
                        '--caption-size-min': `calc(var(--text-xs) / ${String(scale ?? 1)})`,
                    } as CSSProperties
                }
            >
                {slide !== undefined && <SlideStepProvider value={{ step: stop.step, steps }}>{slide.content}</SlideStepProvider>}
                {slide?.overlay}
                {overlay}
                {look !== undefined && caption?.text !== undefined && caption.text !== '' && (
                    <div
                        data-slot="deck-caption"
                        className="pointer-events-none absolute inset-x-0 bottom-[max(1rem,2.5cqw)] z-1 flex justify-center px-4"
                    >
                        <p className="max-w-[85%] text-center whitespace-pre-line" style={look.text}>
                            <span className="rounded-mini box-decoration-clone px-[0.3em] py-[0.05em]" style={look.box}>
                                {caption.text}
                            </span>
                        </p>
                    </div>
                )}
                {progress !== undefined && (
                    <div aria-hidden data-slot="deck-progress" className="absolute inset-x-0 bottom-0 h-1 bg-terminal-foreground/15">
                        <div
                            className="h-full bg-terminal-accent transition-[width] duration-base ease-out motion-reduce:transition-none"
                            style={{ width: `${String(Math.round(progress * 1000) / 10)}%` }}
                        />
                    </div>
                )}
            </div>
        </div>
    )
}

/**
 * A slide deck, for a talk someone gives and for an explainer that plays to a narration, from one
 * set of slides. Each slide is laid out on a 16:9 stage at one size and scaled to the room the deck
 * has, so its type keeps its share of the slide from a phone to a wall; a slide shows its steps one
 * by one (`steps`), its content reading the step with `useSlideStep`.
 *
 * Given live, someone drives it: → ↓ Page Down and Space go on a step (Shift+Space back), ← ↑ and
 * Page Up go back, Home and End go to the first and the last, F goes full screen (where a press on
 * the stage goes on, and one on its start third back), P shows the presenter's view (the slide,
 * the next one, the notes and the time from the app's `elapsed`), and C turns captions off and on.
 * The slide and step follow Base UI's naming, held by the deck or by the app.
 *
 * Given `cues` and a `position`, it plays to a narration: the slide and step are the cue's in force,
 * the same keys ask `onSeek` for another cue's start, and the narration's `captions` are drawn at
 * the stage's foot in the viewer's caption settings, a lower third keeping above them as it does
 * over a video. `DeckPlayer` gives it a narration to play through `AudioPlayer`.
 */
export function Deck({
    slides,
    slide: givenSlide,
    defaultSlide = 0,
    onSlideChange,
    step: givenStep,
    defaultStep = 0,
    onStepChange,
    view: givenView,
    defaultView = 'audience',
    onViewChange,
    cues,
    position,
    onSeek,
    captions,
    captionDefaults,
    captionStore,
    overlay,
    elapsed,
    progress = true,
    controls = true,
    fill = false,
    foot,
    words: given,
    className,
}: DeckProps) {
    const words = useWords(DECK_PART, given)
    const root = useRef<HTMLDivElement>(null)
    const counts = slides.map((one) => one.steps)
    const [heldSlide, setHeldSlide] = useState(defaultSlide)
    const [heldStep, setHeldStep] = useState(defaultStep)
    const [heldView, setHeldView] = useState<DeckView>(defaultView)
    const view = givenView ?? heldView

    const timed = cues !== undefined && position !== undefined
    const cue = timed ? cueAt(cues, position) : -1
    const stop: DeckStop =
        timed && cue >= 0
            ? clampStop(counts, cues[cue].slide, cues[cue].step ?? 0)
            : clampStop(counts, timed ? 0 : (givenSlide ?? heldSlide), timed ? 0 : (givenStep ?? heldStep))
    const current = slides[stop.slide] as DeckSlide | undefined
    const stopCount = counts.reduce<number>((sum, count) => sum + stepCount(count), 0)
    const at = stopIndex(counts, stop)
    const next = moveStop(counts, stop, 1)
    const last = at >= stopCount - 1

    // A narration's cue moves the deck by itself: the app still hears each slide and step it moves to.
    const told = useRef(stop)
    const latest = useRef({ onSlideChange, onStepChange })
    useEffect(() => {
        latest.current = { onSlideChange, onStepChange }
    })
    useEffect(() => {
        const before = told.current
        told.current = stop
        if (!timed) return
        if (before.slide !== stop.slide) latest.current.onSlideChange?.(stop.slide)
        if (before.slide !== stop.slide || before.step !== stop.step) latest.current.onStepChange?.(stop.step)
    }, [timed, stop.slide, stop.step])

    const [choice, choose] = useCaptionChoice(captionStore)
    const style = captionSettings(choice, captionDefaults)
    const captioned = captions !== undefined && captions.length > 0
    const captionsOn = captioned && style.track !== null
    const caption = captionsOn ? { text: captionAt(captions, position ?? 0)?.text, style } : undefined
    const toggleCaptions = () => {
        if (!captioned) return
        const { track: _off, ...rest } = chosenOf(choice)
        choose(captionsOn ? { ...rest, track: null } : rest)
    }

    const fullscreen = useSyncExternalStore(
        subscribeFullscreen,
        () => root.current !== null && fullscreenElement() === root.current,
        () => false,
    )
    const toggleFullscreen = () => {
        const element = root.current
        if (element === null) return
        if (fullscreen) exitFullscreen(element)
        else enterFullscreen(element)
    }

    const goTo = (target: DeckStop) => {
        if (timed) return
        if (target.slide === stop.slide && target.step === stop.step) return
        if (givenSlide === undefined) setHeldSlide(target.slide)
        if (givenStep === undefined) setHeldStep(target.step)
        if (target.slide !== stop.slide) onSlideChange?.(target.slide)
        onStepChange?.(target.step)
    }
    const move = (by: number) => {
        if (timed) {
            const seconds = cueSeek(cues, position, by)
            if (seconds !== undefined) onSeek?.(seconds)
        } else goTo(moveStop(counts, stop, by))
    }
    const toEnd = (end: 'first' | 'last') => {
        if (timed) {
            if (cues.length > 0) onSeek?.(cues[end === 'first' ? 0 : cues.length - 1].start)
        } else goTo(end === 'first' ? { slide: 0, step: 0 } : moveStop(counts, stop, stopCount))
    }
    const setView = (next: DeckView) => {
        if (givenView === undefined) setHeldView(next)
        onViewChange?.(next)
    }

    const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return
        const target = event.target as HTMLElement
        if (target.closest('input, textarea, select, [contenteditable="true"], [role="slider"]') !== null) return
        // Space on a button presses it; the arrows still move the deck.
        if (event.key === ' ' && target !== root.current && target.closest('button, a') !== null) return
        const action = deckKeyAction(event.key, event.shiftKey)
        if (action === undefined) return
        if (action === 'captions' && !captioned) return
        event.preventDefault()
        if (action === 'next') move(1)
        else if (action === 'previous') move(-1)
        else if (action === 'first' || action === 'last') toEnd(action)
        else if (action === 'fullscreen') toggleFullscreen()
        else if (action === 'presenter') setView(view === 'presenter' ? 'audience' : 'presenter')
        else toggleCaptions()
    }

    // In full screen a press on the stage goes on, and one on its start third back, as a slide show's does.
    const onStageClick = (event: MouseEvent<HTMLDivElement>) => {
        if (!fullscreen || view !== 'audience') return
        const box = event.currentTarget.getBoundingClientRect()
        const rtl = getComputedStyle(event.currentTarget).direction === 'rtl'
        const share = (event.clientX - box.left) / Math.max(1, box.width)
        move((rtl ? share > 2 / 3 : share < 1 / 3) ? -1 : 1)
    }

    const steps = stepCount(current?.steps)
    const where = words.slideOf(stop.slide + 1, slides.length)
    const spoken = current?.title === undefined ? where : `${where}: ${current.title}`
    const canMove = !timed || onSeek !== undefined
    const stageBox = fill || fullscreen ? 'min-h-0 flex-1' : 'aspect-video'
    const shownControls = controls && !(fullscreen && view === 'audience')

    const main = (
        <Stage
            slide={current}
            stop={stop}
            overlay={overlay}
            caption={caption}
            progress={progress ? (stopCount <= 1 ? 1 : at / (stopCount - 1)) : undefined}
            label={spoken}
            roleDescription={words.slide}
            onClick={onStageClick}
            className={cn(view === 'presenter' ? 'aspect-video' : stageBox, !fullscreen && 'rounded-surface')}
        />
    )

    return (
        <div
            ref={root}
            role="region"
            aria-label={words.deck}
            tabIndex={0}
            onKeyDown={onKeyDown}
            data-slot="deck"
            data-view={view}
            data-fullscreen={fullscreen || undefined}
            className={cn(
                '@container/deck flex min-w-0 flex-col gap-2 outline-none focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid',
                fill && 'h-full min-h-0',
                fullscreen && (view === 'audience' ? 'dark gap-0 bg-terminal scheme-dark' : 'bg-background p-4'),
                className,
            )}
        >
            <p className="sr-only" aria-live="polite">
                {spoken}
                {steps > 1 ? `. ${words.stepOf(stop.step + 1, steps)}` : ''}
            </p>
            {view === 'presenter' ? (
                <div
                    data-slot="deck-presenter"
                    className={cn('grid min-h-0 gap-4 @3xl/deck:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]', (fill || fullscreen) && 'flex-1')}
                >
                    <div className="flex min-w-0 flex-col gap-2">{main}</div>
                    <aside className="flex min-h-0 min-w-0 flex-col gap-4">
                        <section className="flex flex-col gap-1.5">
                            <h3 className="text-eyebrow text-muted-foreground uppercase">{words.nextSlide}</h3>
                            {last ? (
                                <div className="flex aspect-video items-center justify-center rounded-surface border border-dashed border-border text-sm text-muted-foreground">
                                    {words.end}
                                </div>
                            ) : (
                                <Stage
                                    preview
                                    slide={slides[next.slide]}
                                    stop={next}
                                    overlay={overlay}
                                    className="aspect-video rounded-surface"
                                />
                            )}
                        </section>
                        <section data-slot="deck-notes" className="flex min-h-0 flex-1 flex-col gap-1.5">
                            <h3 className="text-eyebrow text-muted-foreground uppercase">{words.notes}</h3>
                            <div className="min-h-0 flex-1 overflow-auto text-base text-pretty">
                                {current?.notes ?? <p className="text-muted-foreground">{words.noNotes}</p>}
                            </div>
                        </section>
                        <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground tabular-nums">
                            <span className="text-foreground">{where}</span>
                            {steps > 1 && <span>{words.stepOf(stop.step + 1, steps)}</span>}
                            {elapsed !== undefined && (
                                <span data-slot="deck-elapsed">
                                    {words.elapsed} <span className="font-medium text-foreground">{formatTime(elapsed)}</span>
                                </span>
                            )}
                        </p>
                    </aside>
                </div>
            ) : (
                main
            )}
            {shownControls && (
                <div data-slot="deck-controls" className="flex min-w-0 items-center gap-1">
                    <Button
                        variant="ghost"
                        size="sm"
                        square
                        aria-label={words.previous}
                        disabled={!canMove || at === 0}
                        onClick={() => move(-1)}
                    >
                        <ChevronLeft className="rtl:rotate-180" aria-hidden />
                    </Button>
                    <Button variant="ghost" size="sm" square aria-label={words.next} disabled={!canMove || last} onClick={() => move(1)}>
                        <ChevronRight className="rtl:rotate-180" aria-hidden />
                    </Button>
                    <span aria-hidden data-slot="deck-counter" className="px-1 text-sm text-muted-foreground tabular-nums">
                        <span className="font-medium text-foreground">{stop.slide + 1}</span> / {slides.length}
                    </span>
                    <span className="flex-1" />
                    {captioned && (
                        <Button
                            variant="ghost"
                            size="sm"
                            square
                            aria-label={words.captions}
                            aria-pressed={captionsOn}
                            onClick={toggleCaptions}
                        >
                            <Captions className={cn(captionsOn && 'text-primary')} aria-hidden />
                        </Button>
                    )}
                    <Button
                        variant="ghost"
                        size="sm"
                        square
                        aria-label={view === 'presenter' ? words.audience : words.presenter}
                        aria-pressed={view === 'presenter'}
                        onClick={() => setView(view === 'presenter' ? 'audience' : 'presenter')}
                    >
                        <Presentation className={cn(view === 'presenter' && 'text-primary')} aria-hidden />
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        square
                        aria-label={fullscreen ? words.exitFullscreen : words.fullscreen}
                        onClick={toggleFullscreen}
                    >
                        {fullscreen ? <Minimize aria-hidden /> : <Maximize aria-hidden />}
                    </Button>
                </div>
            )}
            {foot}
        </div>
    )
}

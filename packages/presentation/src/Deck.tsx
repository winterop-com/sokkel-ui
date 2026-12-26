'use client'

import { Captions, ChevronLeft, ChevronRight, Maximize, Minimize, Presentation } from 'lucide-react'
import {
    useEffect,
    useId,
    useLayoutEffect,
    useRef,
    useState,
    useSyncExternalStore,
    type CSSProperties,
    type MouseEvent,
    type ReactNode,
    type RefObject,
} from 'react'
import { createPortal } from 'react-dom'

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
    type DeckKeyAction,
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

/** The words of a deck, each with an English default. */
export interface DeckWords {
    /** The name of the deck for a screen reader. */
    deck: string
    /** The name of each slide for a screen reader. */
    slide: string
    previous: string
    next: string
    fullscreen: string
    exitFullscreen: string
    /** The name of the button that shows the view of the presenter, with the next slide and the notes. */
    presenter: string
    /** The name of the button that goes back to only the slide. */
    audience: string
    captions: string
    /** The head above the notes of the slide, in the view of the presenter. */
    notes: string
    /** The text in place of the notes, for a slide without notes. */
    noNotes: string
    /** The head above the next slide, in the view of the presenter. */
    nextSlide: string
    /** The text in place of the next slide, at the last stop. */
    end: string
    /** The label before the elapsed time, in the view of the presenter. */
    elapsed: string
    /** The position in the deck, for the counter and a screen reader: "Slide 3 of 10". */
    slideOf: (number: number, count: number) => string
    /** The position in a slide with more than one step: "Step 2 of 4". */
    stepOf: (number: number, count: number) => string
}

/** One slide of a deck. */
export interface DeckSlide {
    /** The id of the slide, which is its key across renders. The default is its position in the deck. */
    id?: string
    /** The content of the slide on the stage: a slide layout (`TitleSlide`, `StepsSlide`, ...) or a free `Slide`. */
    content: ReactNode
    /** The number of steps that the slide shows one by one. The default is 1. A `StepsSlide` needs as many as it has items. */
    steps?: number
    /** The notes of the speaker, for the view of the presenter. */
    notes?: ReactNode
    /** The name of the slide, for a screen reader, together with the position in the deck: "Slide 3 of 10: The plan". */
    title?: string
    /** Content on top of only this slide. The deck's own `overlay` is on top of every slide. */
    overlay?: ReactNode
}

export interface DeckProps {
    slides: readonly DeckSlide[]
    /** The current slide, counted from 0, when the app controls it. */
    slide?: number
    /** The slide at the start, when the deck controls it. The default is the first. */
    defaultSlide?: number
    /** Called with every slide to which the deck moves. A key, a button or a cue of a narration can cause the move. */
    onSlideChange?: (slide: number) => void
    /** The step of the current slide, counted from 0, when the app controls it. */
    step?: number
    defaultStep?: number
    /** Called with every step to which the deck moves. A new slide starts at 0. */
    onStepChange?: (step: number) => void
    /** The view: only the slide, or that of the presenter, with the next slide, the notes and the time. */
    view?: DeckView
    defaultView?: DeckView
    onViewChange?: (view: DeckView) => void
    /**
     * Whether the view of the presenter opens in its own window, beside that of the audience. The P key and
     * the button for that view open the window, and the deck in the page shows only the slide.
     *
     * The window draws the same deck, so both show the same slide and step, and the keys of the deck work in
     * both. The F key in the window puts that window in full screen. When the user closes it, the deck goes
     * back to the view of the audience. If the browser blocks the window, the view of the presenter shows in
     * the page, as it does without this prop.
     */
    presenterWindow?: boolean
    /**
     * The moments of a narration that move the deck, in the order of their starts. With `position`, the deck
     * follows the narration. The current slide and step are then those of the current cue at `position`. Next
     * and previous call `onSeek` with the start of the next or the previous cue.
     */
    cues?: readonly DeckCue[]
    /**
     * The position of the narration in seconds, from the media element or the clock of the app. `DeckPlayer`
     * gives the deck the position of its narration.
     */
    position?: number
    /**
     * Called with a position in seconds when the user moves a deck that follows a narration. The app must
     * seek its media to that position.
     */
    onSeek?: (seconds: number) => void
    /**
     * The captions of the narration. The deck draws the caption at `position` at the bottom of the stage,
     * with the viewer's caption settings from the captions menu of `VideoPlayer`. The lower third stays above
     * it. The C key turns the captions off and on, as Off in that menu does.
     */
    captions?: readonly DeckCaption[]
    /** The look of the captions until the viewer changes it, as for the `captionDefaults` of `VideoPlayer`. */
    captionDefaults?: Partial<CaptionStyle>
    /** The store of the viewer's caption settings, as for the `captionStore` of `VideoPlayer`. The default is `localStorage`. */
    captionStore?: Store<Partial<CaptionSettings>>
    /** Content on the stage, on top of every slide, such as a `ChapterBadge` that shows the position in the talk. */
    overlay?: ReactNode
    /** The elapsed time of the talk in seconds, from the clock of the app. It shows in the view of the presenter. */
    elapsed?: number
    /** Whether the line along the bottom of the stage shows the position in the deck. The default is true. */
    progress?: boolean
    /** Whether the bar of buttons below the stage shows. The default is true. The keys work in both cases. */
    controls?: boolean
    /**
     * Whether the deck fills its given height, and the stage uses the space above the bar. Without this, the
     * stage is 16:9 at the width of the deck.
     */
    fill?: boolean
    /** Content below the stage and its bar, also in full screen. `DeckPlayer` puts the player of its narration here. */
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
        // A stage in the presenter's window is watched by that window's observer, which runs with its frames.
        const Observer = outer?.ownerDocument.defaultView?.ResizeObserver ?? globalThis.ResizeObserver
        if (outer === null || inner === null || typeof Observer === 'undefined') return
        const measure = () => {
            const width = inner.offsetWidth
            const height = inner.offsetHeight
            if (width === 0 || height === 0 || outer.clientWidth === 0 || outer.clientHeight === 0) return
            setScale(Math.min(outer.clientWidth / width, outer.clientHeight / height))
        }
        measure()
        const observer = new Observer(measure)
        observer.observe(outer)
        return () => observer.disconnect()
    }, [box, canvas])
    return scale
}

/** The presenter's own window while it is open, and the room in it the presenter's view is drawn in. */
interface PresenterRoom {
    window: Window
    room: HTMLElement
}

/** A key press as the deck reads it, from the page's deck or the presenter's window. */
type KeyPress = Pick<
    KeyboardEvent,
    'key' | 'shiftKey' | 'ctrlKey' | 'metaKey' | 'altKey' | 'defaultPrevented' | 'target' | 'preventDefault'
>

/** Marks the stylesheets the presenter's window carries from the page. */
const CARRIED = 'data-deck-carried'

/** The page root's attributes (its theme, scheme, language and direction) worn by the window's root. */
function wear(page: Element, root: Element): void {
    for (const name of root.getAttributeNames()) if (!page.hasAttribute(name)) root.removeAttribute(name)
    for (const name of page.getAttributeNames()) root.setAttribute(name, page.getAttribute(name) ?? '')
}

/** The page's stylesheets copied into the window, in place of those carried before. */
function carry(page: Document, into: Document): void {
    for (const old of into.head.querySelectorAll(`[${CARRIED}]`)) old.remove()
    for (const sheet of page.head.querySelectorAll<HTMLLinkElement | HTMLStyleElement>('style, link[rel="stylesheet"]')) {
        const copy = into.importNode(sheet, true)
        // A link's address is read whole, so a relative one still finds its file from the window.
        if ('href' in sheet && 'href' in copy) copy.href = sheet.href
        copy.setAttribute(CARRIED, '')
        into.head.append(copy)
    }
}

/**
 * Opens the presenter's window beside the page, its title the presenter's view, wearing the page's
 * stylesheets and theme, with an empty room for the view; null where the browser blocks it. Called
 * from the press that asks, as a browser opens a window only then.
 */
function openPresenter(name: string, title: string): PresenterRoom | null {
    let opened: Window | null = null
    try {
        opened = window.open('', name, 'popup,width=1120,height=720')
        if (opened === null) return null
        const page = opened.document
        page.title = title
        wear(document.documentElement, page.documentElement)
        carry(document, page)
        const room = page.createElement('div')
        page.body.replaceChildren(room)
        page.body.style.margin = '0'
        return { window: opened, room }
    } catch {
        opened?.close()
        return null
    }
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
 * A slide deck, for a live talk and for an explainer that follows a narration, from the same slides. The
 * layout of each slide is on a 16:9 stage of one size, scaled to the space of the deck. Thus its text has the
 * same share of the slide on a phone and on a wall display. A slide shows its steps one by one (`steps`), and
 * its content reads the current step with `useSlideStep`.
 *
 * **Live talk.** These keys move the deck:
 *
 * - → ↓ Page Down and Space go to the next step, and Shift+Space goes back
 * - ← ↑ and Page Up go back
 * - Home and End go to the first and the last
 * - F goes to full screen, where a press on the stage goes forward, and a press on the third at its start
 *   goes back
 * - P shows the view of the presenter: the slide, the next slide, the notes and the time from the app's
 *   `elapsed`. With `presenterWindow`, this view is in its own window beside that of the audience
 * - C turns the captions off and on
 *
 * The deck controls the slide and the step, or the app does, with props that have the names of Base UI.
 *
 * **Narration.** With `cues` and a `position`, the deck follows a narration. The slide and the step are those
 * of the current cue, and the same keys call `onSeek` with the start of another cue. The `captions` of the
 * narration are at the bottom of the stage, with the viewer's caption settings. A lower third stays above
 * them, as it does on a video. `DeckPlayer` adds a narration that plays through `AudioPlayer`.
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
    presenterWindow = false,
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

    // The presenter's own window: open while the presenter's view is shown in it, and blocked when the browser opened none.
    const windowName = `deck-presenter-${useId().replace(/[^\w-]/g, '')}`
    const [opened, setOpened] = useState<PresenterRoom | null>(null)
    const [blocked, setBlocked] = useState(false)
    const [windowFull, setWindowFull] = useState(false)
    const presenter = useRef<PresenterRoom | null>(null)
    const windowed = presenterWindow && view === 'presenter' && !blocked
    // What the page draws: the slide alone for the audience while the presenter's view is in its window.
    const pageView: DeckView = windowed ? 'audience' : view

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
    // The presenter's window goes full screen on its own: a browser lets a window do so only from a press in it.
    const toggleWindowFull = () => {
        const page = presenter.current?.window.document
        if (page === undefined) return
        const asked = page.fullscreenElement === null ? page.documentElement.requestFullscreen() : page.exitFullscreen()
        asked.catch(() => undefined)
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
        // The window opens in the press that asks for it, as a browser wants.
        if (next === 'presenter' && presenterWindow && presenter.current === null) {
            const room = openPresenter(windowName, words.presenter)
            presenter.current = room
            setOpened(room)
            setBlocked(room === null)
        }
        if (givenView === undefined) setHeldView(next)
        onViewChange?.(next)
    }
    const toggleView = () => setView(view === 'presenter' ? 'audience' : 'presenter')

    // The window follows the view the app holds: opened when it turns to the presenter's (a browser may block that without a press), closed when it leaves it.
    useEffect(() => {
        if (!presenterWindow || view !== 'presenter') setBlocked(false)
    }, [presenterWindow, view])
    useEffect(() => {
        if (windowed && presenter.current === null) {
            const room = openPresenter(windowName, words.presenter)
            presenter.current = room
            setOpened(room)
            setBlocked(room === null)
        } else if (!windowed && presenter.current !== null) {
            const room = presenter.current
            presenter.current = null
            setOpened(null)
            setWindowFull(false)
            room.window.close()
        }
    }, [windowed, windowName, words.presenter])
    // The deck going away takes its window with it.
    useEffect(
        () => () => {
            presenter.current?.window.close()
            presenter.current = null
        },
        [],
    )

    const onKey = (event: KeyPress, where: 'page' | 'window', home: Element | null) => {
        if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return
        const target = event.target as Element | null
        if (target?.closest?.('input, textarea, select, [contenteditable="true"], [role="slider"]') != null) return
        // Space on a button presses it; the arrows still move the deck.
        if (event.key === ' ' && target !== home && target?.closest?.('button, a') != null) return
        const action: DeckKeyAction | undefined = deckKeyAction(event.key, event.shiftKey)
        if (action === undefined) return
        if (action === 'captions' && !captioned) return
        event.preventDefault()
        if (action === 'next') move(1)
        else if (action === 'previous') move(-1)
        else if (action === 'first' || action === 'last') toEnd(action)
        else if (action === 'fullscreen') {
            if (where === 'window') toggleWindowFull()
            else toggleFullscreen()
        } else if (action === 'presenter') toggleView()
        else toggleCaptions()
    }
    const keys = useRef(onKey)
    useEffect(() => {
        keys.current = onKey
    })

    // The presenter's window: the deck's keys heard anywhere in it, the page's theme and stylesheets followed, and its closing heard.
    useEffect(() => {
        if (opened === null) return
        const popup = opened.window
        const page = popup.document
        const onWindowKey = (event: KeyboardEvent) => keys.current(event, 'window', page.body)
        const onFull = () => setWindowFull(page.fullscreenElement !== null)
        const onHide = () => {
            if (presenter.current !== opened) return
            presenter.current = null
            setOpened(null)
            setWindowFull(false)
            if (!popup.closed) popup.close()
            if (givenView === undefined) setHeldView('audience')
            latestView.current?.('audience')
        }
        const theme = new MutationObserver(() => wear(document.documentElement, page.documentElement))
        theme.observe(document.documentElement, { attributes: true })
        const sheets = new MutationObserver(() => carry(document, page))
        sheets.observe(document.head, { childList: true, subtree: true, characterData: true })
        page.addEventListener('keydown', onWindowKey)
        page.addEventListener('fullscreenchange', onFull)
        popup.addEventListener('pagehide', onHide)
        return () => {
            theme.disconnect()
            sheets.disconnect()
            page.removeEventListener('keydown', onWindowKey)
            page.removeEventListener('fullscreenchange', onFull)
            popup.removeEventListener('pagehide', onHide)
        }
    }, [opened, givenView])
    const latestView = useRef(onViewChange)
    useEffect(() => {
        latestView.current = onViewChange
    })

    // In full screen a press on the stage goes on, and one on its start third back, as a slide show's does.
    const onStageClick = (event: MouseEvent<HTMLDivElement>) => {
        if (!fullscreen || pageView !== 'audience') return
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
    const shownControls = controls && !(fullscreen && pageView === 'audience')
    const progressAt = progress ? (stopCount <= 1 ? 1 : at / (stopCount - 1)) : undefined

    const said = (
        <p className="sr-only" aria-live="polite">
            {spoken}
            {steps > 1 ? `. ${words.stepOf(stop.step + 1, steps)}` : ''}
        </p>
    )

    const stage = (onClick?: (event: MouseEvent<HTMLDivElement>) => void, box?: string) => (
        <Stage
            slide={current}
            stop={stop}
            overlay={overlay}
            caption={caption}
            progress={progressAt}
            label={spoken}
            roleDescription={words.slide}
            onClick={onClick}
            className={box}
        />
    )

    /** The presenter's view: the slide at two thirds, and beside it the next stop, the notes and where the talk stands. */
    const presenterView = (main: ReactNode, filled: boolean) => (
        <div
            data-slot="deck-presenter"
            className={cn('grid min-h-0 gap-4 @3xl/deck:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]', filled && 'flex-1')}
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
                        <Stage preview slide={slides[next.slide]} stop={next} overlay={overlay} className="aspect-video rounded-surface" />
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
    )

    /** The bar under the stage; in the presenter's window, its full screen button is that window's. */
    const bar = (inWindow: boolean) => {
        const full = inWindow ? windowFull : fullscreen
        return (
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
                    <Button variant="ghost" size="sm" square aria-label={words.captions} aria-pressed={captionsOn} onClick={toggleCaptions}>
                        <Captions className={cn(captionsOn && 'text-primary')} aria-hidden />
                    </Button>
                )}
                <Button
                    variant="ghost"
                    size="sm"
                    square
                    aria-label={view === 'presenter' ? words.audience : words.presenter}
                    aria-pressed={view === 'presenter'}
                    onClick={toggleView}
                >
                    <Presentation className={cn(view === 'presenter' && 'text-primary')} aria-hidden />
                </Button>
                <Button
                    variant="ghost"
                    size="sm"
                    square
                    aria-label={full ? words.exitFullscreen : words.fullscreen}
                    onClick={inWindow ? toggleWindowFull : toggleFullscreen}
                >
                    {full ? <Minimize aria-hidden /> : <Maximize aria-hidden />}
                </Button>
            </div>
        )
    }

    const main = stage(onStageClick, cn(pageView === 'presenter' ? 'aspect-video' : stageBox, !fullscreen && 'rounded-surface'))

    return (
        <>
            <div
                ref={root}
                role="region"
                aria-label={words.deck}
                tabIndex={0}
                onKeyDown={(event) => onKey(event, 'page', root.current)}
                data-slot="deck"
                data-view={view}
                data-presenter-window={windowed || undefined}
                data-fullscreen={fullscreen || undefined}
                className={cn(
                    '@container/deck flex min-w-0 flex-col gap-2 outline-none focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid',
                    fill && 'h-full min-h-0',
                    fullscreen && (pageView === 'audience' ? 'dark gap-0 bg-terminal scheme-dark' : 'bg-background p-4'),
                    className,
                )}
            >
                {said}
                {pageView === 'presenter' ? presenterView(main, fill || fullscreen) : main}
                {shownControls && bar(false)}
                {foot}
            </div>
            {windowed &&
                opened !== null &&
                createPortal(
                    <div
                        role="region"
                        aria-label={words.presenter}
                        data-slot="deck-presenter-window"
                        className="@container/deck flex h-svh min-w-0 flex-col gap-2 bg-background p-4 text-foreground"
                    >
                        {said}
                        {presenterView(stage(undefined, 'aspect-video rounded-surface'), true)}
                        {bar(true)}
                    </div>,
                    opened.room,
                )}
        </>
    )
}

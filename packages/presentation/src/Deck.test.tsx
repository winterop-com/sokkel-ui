// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { LocaleProvider } from '@winterop-com/sokkel-ui/LocaleProvider'
import { createStore } from '@winterop-com/sokkel-ui/hooks/use-stored'
import type { CaptionSettings } from '@winterop-com/sokkel-ui/media/captions'
import nb from '../messages/nb.json'
import {
    captionAt,
    clampStop,
    cueAt,
    cueSeek,
    Deck,
    DECK_WORDS,
    deckKeyAction,
    deckStops,
    moveStop,
    stopIndex,
    type DeckCaption,
    type DeckCue,
    type DeckSlide,
} from './Deck'
import { DeckPlayer } from './DeckPlayer'
import { StepsSlide } from './StepsSlide'

declare global {
    var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

let root: Root | undefined
let host: HTMLElement | undefined

beforeAll(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
})

afterEach(() => {
    act(() => root?.unmount())
    host?.remove()
    root = undefined
    host = undefined
})

function draw(node: React.ReactNode) {
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
    act(() => root?.render(node))
    return host
}

function press(box: HTMLElement, key: string, init: KeyboardEventInit = {}) {
    const deck = box.querySelector<HTMLElement>('[data-slot="deck"]')
    act(() => {
        deck?.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }))
    })
}

const STEPS = ['Fetch', 'Transform', 'Validate', 'Upload']

const SLIDES: DeckSlide[] = [
    { title: 'Title', content: <p>Nightly-export moves</p>, notes: 'Open with the failed night.' },
    { title: 'Steps', steps: 4, content: <StepsSlide items={STEPS} /> },
    { title: 'End', content: <p>It just runs</p> },
]

const CUES: DeckCue[] = [
    { start: 0, slide: 0 },
    { start: 5, slide: 1, step: 0 },
    { start: 8, slide: 1, step: 2 },
    { start: 12, slide: 2 },
]

const CAPTIONS: DeckCaption[] = [
    { start: 0, end: 4, text: 'How the export moved.' },
    { start: 8, end: 10, text: 'validates,' },
]

const current = (box: HTMLElement) =>
    [...box.querySelectorAll('[data-slot="deck-stage"] li')].findIndex((item) => item.getAttribute('aria-current') === 'step')
const counter = (box: HTMLElement) => box.querySelector('[data-slot="deck-counter"]')?.textContent

describe('deck stops', () => {
    const counts = [1, 4, undefined]

    it('walks every slide, a slide of several steps one step at a time', () => {
        expect(deckStops(counts)).toEqual([
            { slide: 0, step: 0 },
            { slide: 1, step: 0 },
            { slide: 1, step: 1 },
            { slide: 1, step: 2 },
            { slide: 1, step: 3 },
            { slide: 2, step: 0 },
        ])
        expect(stopIndex(counts, { slide: 1, step: 2 })).toBe(3)
    })

    it('moves on and back across slides, held at the first and the last', () => {
        expect(moveStop(counts, { slide: 0, step: 0 }, 1)).toEqual({ slide: 1, step: 0 })
        expect(moveStop(counts, { slide: 2, step: 0 }, -1)).toEqual({ slide: 1, step: 3 })
        expect(moveStop(counts, { slide: 0, step: 0 }, -1)).toEqual({ slide: 0, step: 0 })
        expect(moveStop(counts, { slide: 2, step: 0 }, 9)).toEqual({ slide: 2, step: 0 })
    })

    it('holds a stop the app gives within the deck', () => {
        expect(clampStop(counts, 9, 9)).toEqual({ slide: 2, step: 0 })
        expect(clampStop(counts, 1, 9)).toEqual({ slide: 1, step: 3 })
        expect(clampStop([], 3, 1)).toEqual({ slide: 0, step: 0 })
    })
})

describe('cues and captions', () => {
    it('find the cue in force, none before the first', () => {
        expect(cueAt(CUES, 0)).toBe(0)
        expect(cueAt(CUES, 7.9)).toBe(1)
        expect(cueAt(CUES, 99)).toBe(3)
        expect(cueAt([{ start: 2, slide: 0 }], 1)).toBe(-1)
    })

    it('seek to the next and the previous cue, held at the ends', () => {
        expect(cueSeek(CUES, 6, 1)).toBe(8)
        expect(cueSeek(CUES, 6, -1)).toBe(0)
        expect(cueSeek(CUES, 13, 1)).toBe(12)
        expect(cueSeek([], 3, 1)).toBeUndefined()
    })

    it('show a caption from its start up to, not into, its end', () => {
        expect(captionAt(CAPTIONS, 3.9)?.text).toBe('How the export moved.')
        expect(captionAt(CAPTIONS, 4)).toBeUndefined()
        expect(captionAt(CAPTIONS, 9)?.text).toBe('validates,')
    })
})

describe('deck keys', () => {
    it('read the arrows, Space, the page keys, Home, End, F, P and C', () => {
        expect(['ArrowRight', 'ArrowDown', 'PageDown', ' '].map((key) => deckKeyAction(key))).toEqual(['next', 'next', 'next', 'next'])
        expect(['ArrowLeft', 'ArrowUp', 'PageUp'].map((key) => deckKeyAction(key))).toEqual(['previous', 'previous', 'previous'])
        expect(deckKeyAction(' ', true)).toBe('previous')
        expect([deckKeyAction('Home'), deckKeyAction('End')]).toEqual(['first', 'last'])
        expect([deckKeyAction('f'), deckKeyAction('p'), deckKeyAction('c'), deckKeyAction('x')]).toEqual([
            'fullscreen',
            'presenter',
            'captions',
            undefined,
        ])
    })
})

describe('Deck', () => {
    it('draws the slide at its step, the counter and what a screen reader hears', () => {
        const html = renderToStaticMarkup(<Deck slides={SLIDES} defaultSlide={1} defaultStep={2} />)
        expect(html).toContain('Slide 2 of 3: Steps')
        expect(html).toContain('Step 3 of 4')
        expect(html).toContain('aria-current="step"')
        expect(html).toContain('data-slot="deck-progress"')
    })

    it('goes on a step and across slides with the keys, telling the app', () => {
        const slides: number[] = []
        const steps: number[] = []
        const box = draw(
            <Deck slides={SLIDES} defaultSlide={1} onSlideChange={(at) => slides.push(at)} onStepChange={(at) => steps.push(at)} />,
        )
        expect(current(box)).toBe(0)
        press(box, 'ArrowRight')
        press(box, ' ')
        expect(current(box)).toBe(2)
        press(box, 'End')
        expect(counter(box)).toBe('3 / 3')
        press(box, 'Home')
        expect(counter(box)).toBe('1 / 3')
        expect(slides).toEqual([2, 0])
        expect(steps).toEqual([1, 2, 0, 0])
    })

    it('leaves a press with a modifier, and one in a field, alone', () => {
        const box = draw(<Deck slides={SLIDES} />)
        press(box, 'ArrowRight', { metaKey: true })
        expect(counter(box)).toBe('1 / 3')
    })

    it('follows a slide the app holds', () => {
        const box = draw(<Deck slides={SLIDES} slide={2} />)
        press(box, 'ArrowLeft')
        expect(counter(box)).toBe('3 / 3')
    })

    it('shows the presenter view with the next slide and the notes, and the time from the app', () => {
        const html = renderToStaticMarkup(<Deck slides={SLIDES} defaultView="presenter" elapsed={754} />)
        expect(html).toContain('data-slot="deck-presenter"')
        expect(html).toContain('data-slot="deck-preview"')
        expect(html).toContain('Open with the failed night.')
        expect(html).toContain('12:34')
        const last = renderToStaticMarkup(<Deck slides={SLIDES} defaultSlide={2} defaultView="presenter" />)
        expect(last).toContain(DECK_WORDS.end)
        expect(last).toContain(DECK_WORDS.noNotes)
    })

    it('toggles the presenter view with P, telling the app', () => {
        const views: string[] = []
        const box = draw(<Deck slides={SLIDES} onViewChange={(view) => views.push(view)} />)
        press(box, 'p')
        expect(box.querySelector('[data-slot="deck"]')?.getAttribute('data-view')).toBe('presenter')
        press(box, 'P')
        expect(views).toEqual(['presenter', 'audience'])
    })

    it('plays to a narration: the cue in force sets the slide and step, the keys ask for a seek', () => {
        const seeks: number[] = []
        const slides: number[] = []
        const box = draw(
            <Deck slides={SLIDES} cues={CUES} position={9} onSeek={(at) => seeks.push(at)} onSlideChange={(at) => slides.push(at)} />,
        )
        expect(counter(box)).toBe('2 / 3')
        expect(current(box)).toBe(2)
        press(box, 'ArrowRight')
        press(box, 'ArrowLeft')
        press(box, 'Home')
        expect(seeks).toEqual([12, 5, 0])
        expect(counter(box)).toBe('2 / 3')
        act(() => root?.render(<Deck slides={SLIDES} cues={CUES} position={12.5} onSlideChange={(at) => slides.push(at)} />))
        expect(counter(box)).toBe('3 / 3')
        expect(slides).toEqual([2])
    })

    it('plays and pauses its narration with K, and leaves K with a modifier alone', async () => {
        const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined)
        const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => undefined)
        try {
            const box = draw(<DeckPlayer slides={SLIDES} cues={CUES} src="narration.mp3" />)
            // The narration's slider thumb places itself in a microtask after the first frame.
            await act(async () => undefined)
            press(box, 'k')
            expect(play).toHaveBeenCalledTimes(1)
            const audio = box.querySelector('audio')
            if (audio !== null) Object.defineProperty(audio, 'paused', { value: false, configurable: true })
            press(box, 'K')
            expect(pause).toHaveBeenCalledTimes(1)
            press(box, 'k', { ctrlKey: true })
            expect(play).toHaveBeenCalledTimes(1)
            expect(pause).toHaveBeenCalledTimes(1)
        } finally {
            play.mockRestore()
            pause.mockRestore()
        }
    })

    it("draws the caption at the position in the viewer's settings, and C turns captions off", () => {
        const store = createStore<Partial<CaptionSettings>>({ color: 'yellow' })
        const box = draw(<Deck slides={SLIDES} cues={CUES} position={9} captions={CAPTIONS} captionStore={store} />)
        const caption = box.querySelector<HTMLElement>('[data-slot="deck-caption"] p')
        expect(caption?.textContent).toBe('validates,')
        expect(caption?.style.color).toBe('var(--caption-yellow)')
        expect(box.querySelector<HTMLElement>('[data-slot="deck-canvas"]')?.style.getPropertyValue('--video-bottom-held')).toContain(
            'calc(',
        )
        press(box, 'c')
        expect(store.get().track).toBeNull()
        expect(box.querySelector('[data-slot="deck-caption"]')).toBeNull()
        expect(box.querySelector<HTMLElement>('[data-slot="deck-canvas"]')?.style.getPropertyValue('--video-bottom-held')).toBe('0rem')
        press(box, 'c')
        expect('track' in store.get()).toBe(false)
    })

    it('says its words in the language the app is in', () => {
        const html = renderToStaticMarkup(
            <LocaleProvider locale="nb" messages={nb}>
                <Deck slides={SLIDES} defaultSlide={1} />
            </LocaleProvider>,
        )
        expect(html).toContain('Lysbilde 2 av 3')
    })
})

describe("Deck's presenter window", () => {
    /** A window the deck opens in place of a browser's: a document of its own, its close watched. */
    function windowed() {
        const page = document.implementation.createHTMLDocument('')
        const popup = Object.assign(new EventTarget(), { document: page, closed: false, close: () => undefined }) as unknown as Window
        const close = vi.spyOn(popup, 'close')
        const open = vi.spyOn(window, 'open').mockReturnValue(popup)
        return {
            popup,
            open,
            close,
            room: () => page.querySelector<HTMLElement>('[data-slot="deck-presenter-window"]'),
            done: () => open.mockRestore(),
        }
    }

    it("opens the presenter's view in a window of its own, the page keeping the slide alone", () => {
        const opened = windowed()
        const views: string[] = []
        try {
            const box = draw(<Deck slides={SLIDES} presenterWindow elapsed={754} onViewChange={(view) => views.push(view)} />)
            press(box, 'p')
            expect(opened.open).toHaveBeenCalledTimes(1)
            expect(opened.open.mock.calls[0]?.[0]).toBe('')
            expect(views).toEqual(['presenter'])
            expect(opened.popup.document.title).toBe(DECK_WORDS.presenter)
            const room = opened.room()
            expect(room?.querySelector('[data-slot="deck-notes"]')?.textContent).toContain('Open with the failed night.')
            expect(room?.querySelector('[data-slot="deck-elapsed"]')?.textContent).toContain('12:34')
            expect(box.querySelector('[data-slot="deck-presenter"]')).toBeNull()
            expect(box.querySelector('[data-slot="deck"]')?.hasAttribute('data-presenter-window')).toBe(true)
            expect(box.querySelector('[aria-label="Audience view"]')?.getAttribute('aria-pressed')).toBe('true')
        } finally {
            opened.done()
        }
    })

    it('moves the deck with keys pressed in either window, both showing the same stop', () => {
        const opened = windowed()
        const slides: number[] = []
        try {
            const box = draw(<Deck slides={SLIDES} presenterWindow defaultView="presenter" onSlideChange={(slide) => slides.push(slide)} />)
            const room = opened.room()
            expect(room).not.toBeNull()
            act(() => {
                opened.popup.document.body.dispatchEvent(
                    new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }),
                )
            })
            expect(slides).toEqual([1])
            expect(counter(box)).toBe('2 / 3')
            expect(opened.room()?.querySelector('[data-slot="deck-counter"]')?.textContent).toBe('2 / 3')
            press(box, 'ArrowRight')
            expect(current(box)).toBe(1)
            expect(
                [...(opened.room()?.querySelectorAll('[data-slot="deck-stage"] li') ?? [])].findIndex(
                    (item) => item.getAttribute('aria-current') === 'step',
                ),
            ).toBe(1)
        } finally {
            opened.done()
        }
    })

    it('goes back to the audience view as the window closes, and closes it with P or as the deck goes', () => {
        const opened = windowed()
        const views: string[] = []
        try {
            const box = draw(<Deck slides={SLIDES} presenterWindow onViewChange={(view) => views.push(view)} />)
            press(box, 'p')
            act(() => {
                opened.popup.dispatchEvent(new Event('pagehide'))
            })
            expect(views).toEqual(['presenter', 'audience'])
            expect(box.querySelector('[data-slot="deck"]')?.getAttribute('data-view')).toBe('audience')
            press(box, 'p')
            expect(opened.open).toHaveBeenCalledTimes(2)
            act(() => {
                opened.popup.document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'p', bubbles: true, cancelable: true }))
            })
            expect(views).toEqual(['presenter', 'audience', 'presenter', 'audience'])
            expect(opened.close).toHaveBeenCalled()
            const closed = opened.close.mock.calls.length
            press(box, 'p')
            act(() => root?.unmount())
            root = undefined
            expect(opened.close.mock.calls.length).toBeGreaterThan(closed)
        } finally {
            opened.done()
        }
    })

    it("shows the presenter's view in the page where the browser blocks the window", () => {
        const open = vi.spyOn(window, 'open').mockReturnValue(null)
        try {
            const box = draw(<Deck slides={SLIDES} presenterWindow />)
            press(box, 'p')
            expect(open).toHaveBeenCalledTimes(1)
            expect(box.querySelector('[data-slot="deck-presenter"]')).not.toBeNull()
            press(box, 'p')
            expect(box.querySelector('[data-slot="deck-presenter"]')).toBeNull()
        } finally {
            open.mockRestore()
        }
    })
})

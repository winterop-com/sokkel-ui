import { writeCount } from '@winterop-com/sokkel-ui/lib/numbers'
import type { WordMessages, WordsPart } from '@winterop-com/sokkel-ui/lib/words'
import type { DeckWords } from './Deck'

export const DECK_WORDS: DeckWords = {
    deck: 'Slides',
    slide: 'Slide',
    previous: 'Previous',
    next: 'Next',
    fullscreen: 'Fullscreen',
    exitFullscreen: 'Exit fullscreen',
    presenter: 'Presenter view',
    audience: 'Audience view',
    captions: 'Captions',
    notes: 'Notes',
    noNotes: 'No notes',
    nextSlide: 'Next slide',
    end: 'End of the deck',
    elapsed: 'Elapsed',
    slideOf: (number, count) => `Slide ${writeCount(number)} of ${writeCount(count)}`,
    stepOf: (number, count) => `Step ${writeCount(number)} of ${writeCount(count)}`,
}

/** Where a catalog holds a deck's words, and the arguments its phrases name. */
export const DECK_PART: WordsPart<DeckWords> = {
    id: 'deck',
    words: DECK_WORDS,
    args: { slideOf: 'number count', stepOf: 'number count' },
}

/** A deck's phrases as ICU messages in English, for the catalog. */
export const DECK_MESSAGES: WordMessages<DeckWords> = {
    slideOf: 'Slide {number} of {count}',
    stepOf: 'Step {number} of {count}',
}

/** Which of a deck's views is drawn: the slide alone, or the presenter's, with the next slide and the notes. */
export type DeckView = 'audience' | 'presenter'

/** The views a deck has, in order. */
export const DECK_VIEWS: readonly DeckView[] = ['audience', 'presenter']

/** One stop of a deck: a slide, counted from 0, at one of its steps, counted from 0. */
export interface DeckStop {
    slide: number
    step: number
}

/**
 * A moment of a narration that moves the deck: from `start`, in seconds, the deck shows `slide` at
 * `step` (0 unless given), until the next cue's start.
 */
export interface DeckCue {
    start: number
    slide: number
    step?: number
}

/** One caption of a narration: its text, shown from `start` up to, not into, `end`, in seconds. */
export interface DeckCaption {
    start: number
    end: number
    text: string
}

/** How many steps a slide has, at least one. */
export function stepCount(steps: number | undefined): number {
    return steps !== undefined && Number.isFinite(steps) && steps >= 1 ? Math.floor(steps) : 1
}

/** Every stop of a deck in order, a slide's steps one after another: what next and previous walk through. */
export function deckStops(steps: readonly (number | undefined)[]): DeckStop[] {
    return steps.flatMap((count, slide) => Array.from({ length: stepCount(count) }, (_, step) => ({ slide, step })))
}

/** The stop `slide` at `step` falls on, each held within the deck: a slide past the last is the last, a step past a slide's last its last. */
export function clampStop(steps: readonly (number | undefined)[], slide: number, step: number): DeckStop {
    if (steps.length === 0) return { slide: 0, step: 0 }
    const at = Math.min(Math.max(0, Math.floor(slide)), steps.length - 1)
    return { slide: at, step: Math.min(Math.max(0, Math.floor(step)), stepCount(steps[at]) - 1) }
}

/** Where a stop stands among a deck's stops, counted from 0. */
export function stopIndex(steps: readonly (number | undefined)[], stop: DeckStop): number {
    let index = 0
    for (let slide = 0; slide < stop.slide && slide < steps.length; slide += 1) index += stepCount(steps[slide])
    return index + stop.step
}

/** The stop `by` stops on from `stop` (back when negative), held at the first and the last. */
export function moveStop(steps: readonly (number | undefined)[], stop: DeckStop, by: number): DeckStop {
    const stops = deckStops(steps)
    if (stops.length === 0) return { slide: 0, step: 0 }
    const at = Math.min(Math.max(0, stopIndex(steps, stop) + by), stops.length - 1)
    return stops[at]
}

/** The cue in force at `position`: the last one started by then, or -1 before the first. Cues are in order of their start. */
export function cueAt(cues: readonly DeckCue[], position: number): number {
    let found = -1
    for (let index = 0; index < cues.length; index += 1) {
        if (cues[index].start <= position) found = index
        else break
    }
    return found
}

/** The caption shown at `position`, or undefined between captions. */
export function captionAt(captions: readonly DeckCaption[], position: number): DeckCaption | undefined {
    return captions.find((caption) => caption.start <= position && position < caption.end)
}

/** Where a seek lands to go `by` cues on from the one in force at `position` (back when negative), held at the first and the last; undefined with no cues. */
export function cueSeek(cues: readonly DeckCue[], position: number, by: number): number | undefined {
    if (cues.length === 0) return undefined
    const at = Math.min(Math.max(0, cueAt(cues, position) + by), cues.length - 1)
    return cues[at].start
}

/** What a key does in a deck, or undefined for a key it leaves alone. */
export type DeckKeyAction = 'next' | 'previous' | 'first' | 'last' | 'fullscreen' | 'presenter' | 'captions'

/** The action of a key press, read from its `key` and Shift; a press with Ctrl, Alt or Meta does nothing here. */
export function deckKeyAction(key: string, shift = false): DeckKeyAction | undefined {
    switch (key) {
        case 'ArrowRight':
        case 'ArrowDown':
        case 'PageDown':
            return 'next'
        case ' ':
            return shift ? 'previous' : 'next'
        case 'ArrowLeft':
        case 'ArrowUp':
        case 'PageUp':
            return 'previous'
        case 'Home':
            return 'first'
        case 'End':
            return 'last'
        case 'f':
        case 'F':
            return 'fullscreen'
        case 'p':
        case 'P':
            return 'presenter'
        case 'c':
        case 'C':
            return 'captions'
        default:
            return undefined
    }
}

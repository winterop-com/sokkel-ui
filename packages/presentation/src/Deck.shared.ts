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

/** The view of a deck: only the slide, or that of the presenter, with the next slide and the notes. */
export type DeckView = 'audience' | 'presenter'

/** The views of a deck, in order. */
export const DECK_VIEWS: readonly DeckView[] = ['audience', 'presenter']

/** One stop of a deck: a slide and one of its steps, both counted from 0. */
export interface DeckStop {
    slide: number
    step: number
}

/**
 * A moment of a narration that moves the deck. From `start`, in seconds, the deck shows `slide` at `step`
 * (the default is 0), until the start of the next cue.
 */
export interface DeckCue {
    start: number
    slide: number
    step?: number
}

/** One caption of a narration. Its text shows from `start` up to but not including `end`, in seconds. */
export interface DeckCaption {
    start: number
    end: number
    text: string
}

/** The number of steps of a slide, which is at least one. */
export function stepCount(steps: number | undefined): number {
    return steps !== undefined && Number.isFinite(steps) && steps >= 1 ? Math.floor(steps) : 1
}

/** All stops of a deck in order, with the steps of each slide in sequence. Next and previous go through them. */
export function deckStops(steps: readonly (number | undefined)[]): DeckStop[] {
    return steps.flatMap((count, slide) => Array.from({ length: stepCount(count) }, (_, step) => ({ slide, step })))
}

/**
 * The stop at `slide` and `step`, limited to the deck. A slide after the last gives the last slide, and a
 * step after the last step of a slide gives its last step.
 */
export function clampStop(steps: readonly (number | undefined)[], slide: number, step: number): DeckStop {
    if (steps.length === 0) return { slide: 0, step: 0 }
    const at = Math.min(Math.max(0, Math.floor(slide)), steps.length - 1)
    return { slide: at, step: Math.min(Math.max(0, Math.floor(step)), stepCount(steps[at]) - 1) }
}

/** The position of a stop among the stops of a deck, counted from 0. */
export function stopIndex(steps: readonly (number | undefined)[], stop: DeckStop): number {
    let index = 0
    for (let slide = 0; slide < stop.slide && slide < steps.length; slide += 1) index += stepCount(steps[slide])
    return index + stop.step
}

/** The stop that is `by` stops after `stop`, or before it for a negative number. The first and the last stop are the limits. */
export function moveStop(steps: readonly (number | undefined)[], stop: DeckStop, by: number): DeckStop {
    const stops = deckStops(steps)
    if (stops.length === 0) return { slide: 0, step: 0 }
    const at = Math.min(Math.max(0, stopIndex(steps, stop) + by), stops.length - 1)
    return stops[at]
}

/**
 * The index of the current cue at `position`: the last cue that has started, or -1 before the first. The cues
 * must be in the order of their starts.
 */
export function cueAt(cues: readonly DeckCue[], position: number): number {
    let found = -1
    for (let index = 0; index < cues.length; index += 1) {
        if (cues[index].start <= position) found = index
        else break
    }
    return found
}

/** The caption at `position`, or undefined between captions. */
export function captionAt(captions: readonly DeckCaption[], position: number): DeckCaption | undefined {
    return captions.find((caption) => caption.start <= position && position < caption.end)
}

/**
 * The position for a seek that goes `by` cues forward from the current cue at `position`, or back for a
 * negative number. The first and the last cue are the limits. The result is undefined without cues.
 */
export function cueSeek(cues: readonly DeckCue[], position: number, by: number): number | undefined {
    if (cues.length === 0) return undefined
    const at = Math.min(Math.max(0, cueAt(cues, position) + by), cues.length - 1)
    return cues[at].start
}

/** The action of a key in a deck. It is undefined for a key that the deck ignores. */
export type DeckKeyAction = 'next' | 'previous' | 'first' | 'last' | 'fullscreen' | 'presenter' | 'captions'

/** The action of a key press, from its `key` and Shift. A press with Ctrl, Alt or Meta has no action here. */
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

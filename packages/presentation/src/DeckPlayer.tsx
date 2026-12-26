'use client'

import { useEffect, useState, type KeyboardEvent } from 'react'

import { useWords } from '@winterop-com/sokkel-ui/lib/words'
import { AudioPlayer, type AudioPlayerWords } from '@winterop-com/sokkel-ui/media/AudioPlayer'
import { Deck, type DeckCue, type DeckProps } from './Deck'
import { DECK_PLAYER_PART, deckPlayerPlays } from './DeckPlayer.shared'

export { DECK_PLAYER_PART, DECK_PLAYER_WORDS, deckPlayerPlays } from './DeckPlayer.shared'

/** The words of a deck player, each with an English default. */
export interface DeckPlayerWords {
    /** The name of the narration's player, for a screen reader. */
    narration: string
}

export interface DeckPlayerProps extends Omit<DeckProps, 'cues' | 'position' | 'onSeek' | 'foot' | 'words'> {
    /** The address of the narration, a recording that the slides follow. */
    src: string
    /** The moments of the narration that move the deck, in the order of their starts. */
    cues: readonly DeckCue[]
    /** The levels of the narration from start to end, each from 0 to 1. They draw its scrubber. */
    waveform?: readonly number[]
    /** The length of the narration in seconds, if the app knows it. It shows before the narration has loaded. */
    duration?: number
    /** The words of the deck, and the label of the narration. */
    words?: Partial<DeckProps['words'] & DeckPlayerWords>
    /** The words of the narration's player. */
    playerWords?: Partial<AudioPlayerWords>
}

/**
 * The position of a media element, in seconds. The hook reads it on every animation frame while the element
 * plays, and on every seek while it is paused. Without an element, it is 0.
 */
export function useMediaPosition(element: HTMLMediaElement | null): number {
    const [position, setPosition] = useState(0)
    useEffect(() => {
        if (element === null) return
        let frame = 0
        const read = () => {
            setPosition(element.currentTime)
        }
        const tick = () => {
            read()
            if (!element.paused && !element.ended) frame = requestAnimationFrame(tick)
        }
        const start = () => {
            cancelAnimationFrame(frame)
            tick()
        }
        read()
        element.addEventListener('play', start)
        element.addEventListener('seeked', read)
        element.addEventListener('timeupdate', read)
        element.addEventListener('emptied', read)
        return () => {
            cancelAnimationFrame(frame)
            element.removeEventListener('play', start)
            element.removeEventListener('seeked', read)
            element.removeEventListener('timeupdate', read)
            element.removeEventListener('emptied', read)
        }
    }, [element])
    return position
}

/**
 * An explainer: a `Deck` that follows a narration, with the same slides as for a live talk. The narration
 * plays through the `AudioPlayer` of the core package below the stage, also in full screen.
 *
 * The slide and the step are those of the current cue, and the captions of the narration are at the bottom of
 * the stage. The keys and buttons of the deck move from cue to cue, with a seek in the narration. K plays and
 * pauses the narration while the deck has the focus, as in video players.
 */
export function DeckPlayer({ src, cues, waveform, duration, words: given, playerWords, ...deck }: DeckPlayerProps) {
    const { narration } = useWords(DECK_PLAYER_PART, given)
    const [element, setElement] = useState<HTMLAudioElement | null>(null)
    const position = useMediaPosition(element)
    // The deck leaves K alone: it reaches here from anywhere in the deck but a field.
    const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || !deckPlayerPlays(event.key)) return
        if ((event.target as HTMLElement).closest('input, textarea, select, [contenteditable="true"]') !== null) return
        if (element === null) return
        event.preventDefault()
        if (element.paused) void element.play().catch(() => undefined)
        else element.pause()
    }
    return (
        <div data-slot="deck-player" className="contents" onKeyDown={onKeyDown}>
            <Deck
                {...deck}
                words={given}
                cues={cues}
                position={position}
                onSeek={(seconds) => {
                    if (element !== null) element.currentTime = seconds
                }}
                foot={
                    <AudioPlayer
                        src={src}
                        waveform={waveform}
                        duration={duration}
                        label={narration}
                        words={playerWords}
                        audioRef={setElement}
                        variant="card"
                    />
                }
            />
        </div>
    )
}

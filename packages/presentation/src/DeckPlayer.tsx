'use client'

import { useEffect, useState } from 'react'

import { useWords } from '@winterop-com/sokkel-ui/lib/words'
import { AudioPlayer, type AudioPlayerWords } from '@winterop-com/sokkel-ui/media/AudioPlayer'
import { Deck, type DeckCue, type DeckProps } from './Deck'
import { DECK_PLAYER_PART } from './DeckPlayer.shared'

export { DECK_PLAYER_PART, DECK_PLAYER_WORDS } from './DeckPlayer.shared'

/** The words a deck player says, each with an English default. */
export interface DeckPlayerWords {
    /** What a screen reader calls the narration's player. */
    narration: string
}

export interface DeckPlayerProps extends Omit<DeckProps, 'cues' | 'position' | 'onSeek' | 'foot' | 'words'> {
    /** The narration's address: a recording the slides play to. */
    src: string
    /** The moments of the narration that move the deck, in order of their start. */
    cues: readonly DeckCue[]
    /** The narration's levels from start to end, each from 0 to 1, drawn as its scrubber. */
    waveform?: readonly number[]
    /** The narration's length in seconds, when the app knows it: shown before it has loaded. */
    duration?: number
    /** The deck's words and the narration's label. */
    words?: Partial<DeckProps['words'] & DeckPlayerWords>
    /** The narration player's own words. */
    playerWords?: Partial<AudioPlayerWords>
}

/**
 * Where a media element is, in seconds: read on every animation frame while it plays and on every
 * seek while it stands; 0 without one.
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
 * An explainer: a `Deck` playing to a narration, the same slides a talk is given from. The
 * narration plays through the core's `AudioPlayer` under the stage, in full screen too; the slide
 * and step showing are the cue's in force where it is, its captions show at the stage's foot, and
 * the deck's keys and buttons move it from cue to cue by seeking the narration.
 */
export function DeckPlayer({ src, cues, waveform, duration, words: given, playerWords, ...deck }: DeckPlayerProps) {
    const { narration } = useWords(DECK_PLAYER_PART, given)
    const [element, setElement] = useState<HTMLAudioElement | null>(null)
    const position = useMediaPosition(element)
    return (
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
    )
}

'use client'

import { CircleAlert, Square, Volume2 } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'

import { useWords } from '../../lib/words'
import { IconButton } from '../IconButton'
import { Button } from '../ui/button'
import { Spinner } from '../ui/spinner'
import { useOneSound } from './one-sound'
import { SPEAK_BUTTON_PART, speakPress } from './SpeakButton.shared'

export { SPEAK_BUTTON_PART, SPEAK_BUTTON_WORDS, speakPress } from './SpeakButton.shared'

/** The state of a button that reads aloud: it waits, fetches its audio, plays it, or has failed. */
export type SpeakState = 'idle' | 'loading' | 'playing' | 'error'

/** The effect of a press: fetch the audio and play it, play the stored audio, stop the playback, or stop the fetch. */
export type SpeakPress = 'load' | 'play' | 'stop' | 'cancel'

/** The audio that `load` returns: an address to play from, or the audio itself. */
export type SpeakAudio = string | Blob

/** The words of the button, each with an English default. */
export interface SpeakButtonWords {
    /** The button's name while it waits, and its text with the `labeled` variant. */
    speak: string
    /** Its name during the fetch of the audio. A press stops the fetch. */
    loading: string
    /** Its name while the audio plays, and its text with the `labeled` variant. A press stops the audio. */
    stop: string
    /** The text on hover and for a screen reader after the audio failed to load or to play. */
    failed: string
    /** Its text after a failure, with the `labeled` variant. A press fetches the audio again. */
    retry: string
}

export interface SpeakButtonProps {
    /**
     * Fetches the audio of the text at the first press. It returns an address to play from, or the
     * audio as a `Blob`. The button keeps the result while it is mounted, so that a second press
     * plays immediately. `signal` aborts when the person stops the fetch or the button unmounts.
     */
    load: (options: { signal: AbortSignal }) => Promise<SpeakAudio>
    /** `icon` is an icon button, for a hover bar. `labeled` adds its words, for the row of actions of a reply. */
    variant?: 'icon' | 'labeled'
    /** The state of the button at the start, for a static view such as a story. A press acts from that state. */
    defaultState?: SpeakState
    /** Called at each change of state. */
    onStateChange?: (state: SpeakState) => void
    /** Whether this playback pauses the other sounds of the library, and the start of another sound stops this one. */
    exclusive?: boolean
    className?: string
    words?: Partial<SpeakButtonWords>
}

/**
 * A button that reads a text aloud with audio that the app fetches when it is needed. The first
 * press calls `load`, and the button shows a spinner until the audio arrives and plays. A press
 * during playback stops it, and a press during the fetch stops the fetch. The button keeps the
 * audio, so that the next press plays it immediately. If a fetch or a playback fails, the button
 * shows it, and the next press fetches again.
 *
 * Only one sound plays at a time. This playback pauses all other players of the library, and the
 * start of another one stops this one, unless `exclusive={false}`. Some browsers refuse to play
 * after a slow fetch, because the press was too long ago. The button then keeps the audio and
 * waits, and the next press plays it.
 */
export function SpeakButton({
    load,
    variant = 'icon',
    defaultState = 'idle',
    onStateChange,
    exclusive = true,
    className,
    words: given,
}: SpeakButtonProps) {
    const words = useWords(SPEAK_BUTTON_PART, given)
    const [state, setState] = useState<SpeakState>(defaultState)
    const element = useRef<HTMLAudioElement | null>(null)
    const kept = useRef<{ url: string; made: boolean } | null>(null)
    const fetching = useRef<AbortController | null>(null)
    const latest = useRef({ load, onStateChange })
    useLayoutEffect(() => {
        latest.current = { load, onStateChange }
    })
    useOneSound(element, state === 'playing', exclusive)

    const change = (next: SpeakState) => {
        setState(next)
        latest.current.onStateChange?.(next)
    }

    const drop = () => {
        if (kept.current?.made === true) URL.revokeObjectURL(kept.current.url)
        kept.current = null
    }

    useEffect(
        () => () => {
            fetching.current?.abort()
            if (kept.current?.made === true) URL.revokeObjectURL(kept.current.url)
        },
        [],
    )

    const play = (audio: HTMLAudioElement) => {
        audio.currentTime = 0
        audio.play().catch((error: unknown) => {
            const name = error instanceof DOMException ? error.name : ''
            // Stopped before it began, or refused after a slow fetch: the next press plays it.
            if (name === 'AbortError' || name === 'NotAllowedError') change('idle')
            else {
                drop()
                change('error')
            }
        })
    }

    const press = () => {
        const audio = element.current
        if (audio === null) return
        const action = speakPress(state, kept.current !== null)
        if (action === 'cancel') {
            fetching.current?.abort()
            fetching.current = null
            change('idle')
        } else if (action === 'stop') {
            audio.pause()
            audio.currentTime = 0
        } else if (action === 'play') {
            play(audio)
        } else {
            drop()
            const controller = new AbortController()
            fetching.current = controller
            change('loading')
            // Touching the element inside the press lets a strict browser play it once the audio arrives.
            audio.load()
            latest.current.load({ signal: controller.signal }).then(
                (answer) => {
                    if (controller.signal.aborted) return
                    fetching.current = null
                    const made = typeof answer !== 'string'
                    kept.current = { url: made ? URL.createObjectURL(answer) : answer, made }
                    audio.src = kept.current.url
                    play(audio)
                },
                () => {
                    if (controller.signal.aborted) return
                    fetching.current = null
                    change('error')
                },
            )
        }
    }

    const icon = {
        idle: <Volume2 aria-hidden />,
        loading: <Spinner aria-hidden role={undefined} aria-label={undefined} />,
        playing: <Square className="fill-current" aria-hidden />,
        error: <CircleAlert className="text-critical-ink" aria-hidden />,
    }[state]
    const name = { idle: words.speak, loading: words.loading, playing: words.stop, error: words.failed }[state]
    const text = { idle: words.speak, loading: words.speak, playing: words.stop, error: words.retry }[state]

    return (
        <>
            <audio
                ref={element}
                preload="auto"
                hidden
                onPlay={() => change('playing')}
                onPause={() => {
                    if (fetching.current === null) change('idle')
                }}
                onError={() => {
                    if (kept.current === null) return
                    drop()
                    change('error')
                }}
            />
            {variant === 'icon' ? (
                <IconButton
                    label={name}
                    aria-busy={state === 'loading' || undefined}
                    data-state={state}
                    className={className}
                    onClick={press}
                >
                    {icon}
                </IconButton>
            ) : (
                <Button
                    variant="ghost"
                    aria-label={state === 'idle' ? undefined : name}
                    aria-busy={state === 'loading' || undefined}
                    title={state === 'error' ? words.failed : undefined}
                    data-state={state}
                    className={className}
                    onClick={press}
                >
                    {icon}
                    {text}
                </Button>
            )}
        </>
    )
}

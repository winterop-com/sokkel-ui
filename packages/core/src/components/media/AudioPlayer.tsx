'use client'

import { useCallback, useEffect, useRef, useState, type Ref } from 'react'

import { useWords } from '../../lib/words'
import { cn } from '../../lib/cn'
import { PlayButton, Position } from './MediaControls'
import { useOneSound } from './one-sound'
import { AUDIO_PLAYER_PART } from './AudioPlayer.shared'

export { AUDIO_PLAYER_PART, AUDIO_PLAYER_WORDS } from './AudioPlayer.shared'

/** The words of the player, each with an English default. */
export interface AudioPlayerWords {
    play: string
    pause: string
    seek: string
}

/** Where the player is: directly on the surface around it, or in its own quiet card, such as a clip in a message. */
export type AudioPlayerVariant = 'plain' | 'card'

const VARIANT: Record<AudioPlayerVariant, string> = {
    plain: '',
    card: 'rounded-surface border border-border bg-card py-1 pr-3 pl-1',
}

export interface AudioPlayerProps {
    src: string
    /** The recording's levels from start to end, each from 0 to 1. */
    waveform?: readonly number[]
    /** The length in seconds, when the app knows it. It shows before the audio has loaded. */
    duration?: number
    /** The name of the recording for a screen reader, such as its file name or "Read aloud". */
    label?: string
    variant?: AudioPlayerVariant
    preload?: 'none' | 'metadata' | 'auto'
    /** Whether the start of this player pauses the other sounds of the library, and the start of another sound pauses this player. */
    exclusive?: boolean
    words?: Partial<AudioPlayerWords>
    /** The `<audio>` element, for other parts of the screen that need it. */
    audioRef?: Ref<HTMLAudioElement>
    className?: string
}

/**
 * A recording on one line, with play and pause, the scrubber, the time played and the time left.
 * The scrubber is the recording's waveform when `waveform` is given, and otherwise the media
 * slider. Use it for a clip in a message, a voice note, or an answer that is read aloud. For a
 * track to listen to in full, use `MediaBar`.
 *
 * It plays `src` through its own `<audio>`. When it starts, it pauses all other sounds of the
 * library, such as another player, a video or the `MediaBar`. Thus only one sound plays at a time.
 * With `exclusive={false}`, it can play together with other sounds.
 */
export function AudioPlayer({
    src,
    waveform,
    duration: givenDuration,
    label,
    variant = 'plain',
    preload = 'metadata',
    exclusive = true,
    words: given,
    audioRef,
    className,
}: AudioPlayerProps) {
    const words = useWords(AUDIO_PLAYER_PART, given)
    const element = useRef<HTMLAudioElement | null>(null)
    const [playing, setPlaying] = useState(false)
    const [at, setAt] = useState(0)
    const [loaded, setLoaded] = useState(0)
    const duration = loaded > 0 ? loaded : (givenDuration ?? 0)
    const [scrub, setScrub] = useState<number | null>(null)
    useOneSound(element, playing, exclusive)

    // New media starts stopped at its beginning: a changed `src` pauses the element without a `pause` event.
    const [shownSrc, setShownSrc] = useState(src)
    if (shownSrc !== src) {
        setShownSrc(src)
        setPlaying(false)
        setAt(0)
        setLoaded(0)
        setScrub(null)
    }

    const attach = useCallback(
        (node: HTMLAudioElement | null) => {
            element.current = node
            if (typeof audioRef === 'function') audioRef(node)
            else if (audioRef) audioRef.current = node
        },
        [audioRef],
    )

    // While it plays, the position follows each frame, so a waveform fills smoothly.
    useEffect(() => {
        if (!playing) return
        let frame = 0
        const step = () => {
            if (element.current !== null) setAt(element.current.currentTime)
            frame = requestAnimationFrame(step)
        }
        frame = requestAnimationFrame(step)
        return () => cancelAnimationFrame(frame)
    }, [playing])

    const known = (value: number) => (Number.isFinite(value) && value > 0 ? value : 0)

    return (
        <div
            role="group"
            aria-label={label}
            data-slot="audio-player"
            className={cn('flex w-full min-w-0 items-center gap-1', VARIANT[variant], className)}
        >
            <audio
                ref={attach}
                src={src}
                preload={preload}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onEnded={() => setPlaying(false)}
                onEmptied={() => setPlaying(false)}
                onTimeUpdate={(event) => setAt(event.currentTarget.currentTime)}
                onLoadedMetadata={(event) => setLoaded(known(event.currentTarget.duration))}
                onDurationChange={(event) => setLoaded(known(event.currentTarget.duration))}
            />
            <PlayButton
                playing={playing}
                words={words}
                onToggle={() => {
                    const audio = element.current
                    if (audio === null) return
                    if (audio.paused) void audio.play().catch(() => undefined)
                    else audio.pause()
                }}
            />
            <Position
                at={scrub ?? at}
                duration={duration}
                label={words.seek}
                waveform={waveform}
                height={24}
                onScrub={setScrub}
                onSeek={(seconds) => {
                    if (element.current !== null) element.current.currentTime = seconds
                    setAt(seconds)
                }}
                className="min-w-0 flex-1"
            />
        </div>
    )
}

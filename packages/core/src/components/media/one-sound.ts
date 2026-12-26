'use client'

import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import { claimSound } from './one-sound.shared'

export { claimSound, soundHolder } from './one-sound.shared'

/**
 * One sound at a time. A player claims the sound when a person starts to hear it, and the previous
 * holder pauses. Thus a video that starts during an album does not play on top of it.
 * `AudioPlayer`, `VideoPlayer` and `MediaBar` claim the sound themselves unless they have
 * `exclusive={false}`. An app's own element or player can also claim it, with `claimSound` or
 * `useOneSound`.
 */

/** A holder that another claim can stop with its `pause`: a media element, or a player that an app controls. */
export interface SoundHolder {
    pause: () => void
}

/**
 * Holds the sound while `heard` is true. When it becomes true, the player claims the sound and
 * pauses all others. When it becomes false or the player unmounts, the player releases the sound.
 * `stop` is how another claim pauses this player: its media element, or a function. With
 * `exclusive` false, the player does not claim the sound, and other claims do not pause it.
 */
export function useOneSound(stop: RefObject<SoundHolder | null> | (() => void), heard: boolean, exclusive = true): void {
    const latest = useRef(stop)
    useLayoutEffect(() => {
        latest.current = stop
    })
    useEffect(() => {
        if (!heard || !exclusive) return
        return claimSound({
            pause: () => {
                const current = latest.current
                if (typeof current === 'function') current()
                else current.current?.pause()
            },
        })
    }, [heard, exclusive])
}

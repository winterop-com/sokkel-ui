'use client'

import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import { claimSound } from './one-sound.shared'

export { claimSound, soundHolder } from './one-sound.shared'

/**
 * One sound at a time. A player claims the sound as it starts to be heard, and whoever held it
 * before is paused, so a video started over an album does not play on top of it. `AudioPlayer`,
 * `VideoPlayer` and `MediaBar` claim it on their own unless given `exclusive={false}`; an app's own
 * element or player joins by claiming it too, with `claimSound` or `useOneSound`.
 */

/** What another claim can stop: a media element, or a player an app drives, by its `pause`. */
export interface SoundHolder {
    pause: () => void
}

/**
 * Holds the sound while `heard`: as it turns true the player claims it, pausing any other, and it
 * gives it up as it turns false or the player unmounts. `stop` is how another claim pauses this
 * player: its media element, or a function. With `exclusive` false it neither claims nor is paused.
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

'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import { drawnPosition } from './use-frame-position.shared'

export { drawnPosition } from './use-frame-position.shared'

/** A position from an animation frame, with the given position at that time. */
export interface FrameReading {
    at: number
    given: number
}

/**
 * A position that moves on every animation frame while `playing`. The hook calls `read`, such as
 * `() => audio.currentTime`, on each frame, and gives its seconds in place of `given`. A media element
 * reports `given` only approximately four times in a second.
 *
 * Without `read`, or while nothing plays, the result is `given`. The frame loop runs only while it reads, so
 * a paused player uses no time.
 */
export function useFramePosition(given: number, read: (() => number) | undefined, playing: boolean): number {
    const reader = useRef(read)
    const latest = useRef(given)
    useLayoutEffect(() => {
        reader.current = read
        latest.current = given
    })
    const [frame, setFrame] = useState<FrameReading | null>(null)
    const reading = playing && read !== undefined

    // A layout effect, so the first reading is drawn before the paint that would show the last one.
    useLayoutEffect(() => {
        if (!reading) return
        let request = 0
        const take = () => {
            const at = reader.current?.()
            if (at === undefined || !Number.isFinite(at)) return
            const base = latest.current
            setFrame((last) => (last !== null && last.at === at && last.given === base ? last : { at, given: base }))
        }
        const tick = () => {
            take()
            request = requestAnimationFrame(tick)
        }
        take()
        request = requestAnimationFrame(tick)
        return () => cancelAnimationFrame(request)
    }, [reading])

    return drawnPosition(given, frame, reading)
}

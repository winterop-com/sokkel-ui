'use client'

import { useCallback, useSyncExternalStore } from 'react'
import { type Clock, clocks } from './use-clock.shared'

export { runningClocks } from './use-clock.shared'

function clockFor(period: number): Clock {
    let clock = clocks.get(period)
    if (clock === undefined) {
        clock = { now: new Date(), listeners: new Set() }
        clocks.set(period, clock)
    }
    return clock
}

function subscribe(period: number, listener: () => void): () => void {
    const clock = clockFor(period)
    clock.listeners.add(listener)
    if (clock.timer === undefined) {
        clock.now = new Date()
        clock.timer = setInterval(() => {
            clock.now = new Date()
            for (const each of clock.listeners) each()
        }, period)
    }
    return () => {
        clock.listeners.delete(listener)
        if (clock.listeners.size > 0) return
        clearInterval(clock.timer)
        clock.timer = undefined
    }
}

/**
 * The time on a clock that ticks every `period` milliseconds while a component reads it. All readers
 * of the same period share it. Thus a thousand marks that read the time each second run one timer
 * together, and the timer stops when the last one unmounts. `null` reads no clock and returns null,
 * for a part that gets its time from the app.
 */
export function useClock(period: number | null): Date | null {
    const subscribeTo = useCallback((listener: () => void) => (period === null ? () => undefined : subscribe(period, listener)), [period])
    const read = () => {
        if (period === null) return null
        const clock = clockFor(period)
        // A clock nothing has read for a while starts from now.
        if (clock.timer === undefined && Date.now() - clock.now.getTime() >= period) clock.now = new Date()
        return clock.now
    }
    return useSyncExternalStore(subscribeTo, read, read)
}

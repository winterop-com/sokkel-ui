'use client'

import { useEffect, useRef, useState } from 'react'
import { refresher } from './use-refresh.shared'

export { refresher } from './use-refresh.shared'

/** How an app refreshes automatically: the interval, and whether the refresh is paused. */
export interface RefreshOptions {
    /** The seconds between refreshes, with 0 for never. It is the `interval` of `RefreshControl`. */
    interval: number
    /** Pauses the automatic refresh and keeps the interval for later. It is the `paused` of `RefreshControl`. */
    paused?: boolean
}

/** The state of a refresh: whether one runs now, and the end of the last one, in milliseconds since the epoch. */
export interface RefreshState {
    refreshing: boolean
    updated?: number
}

/** The result of `useRefresh`: a function to refresh now, for `onRefresh` of `RefreshControl`, and the state. */
export interface Refresh extends RefreshState {
    refresh: () => void
}

/** The timer behind `useRefresh`, outside React. It has a function to refresh now, a clock, and a function to stop it. */
export interface Refresher {
    refresh: () => void
    /** Refreshes every `interval` seconds, unless paused. It replaces the earlier clock. */
    every: (interval: number, paused: boolean) => void
    stop: () => void
}

/**
 * Refreshes the content of an app with the interval and pause of `RefreshControl`, so that no app must
 * write the effect. It calls `run`, which can return a promise, every `interval` seconds unless
 * `paused`, and immediately on `refresh`.
 *
 * Only one refresh runs at a time, and none runs while the page is hidden. If a refresh was due during
 * that time, it runs immediately when the page shows again. `refreshing` is true while a refresh runs,
 * for the spinner of the control. `updated` is the time of the end of the last refresh.
 *
 *     const live = useRefresh(load, { interval, paused })
 *     <RefreshControl onRefresh={live.refresh} refreshing={live.refreshing} interval={interval} ... />
 */
export function useRefresh(run: () => unknown, { interval, paused = false }: RefreshOptions): Refresh {
    const latest = useRef(run)
    useEffect(() => {
        latest.current = run
    })
    const [state, setState] = useState<RefreshState>({ refreshing: false })
    const [driver] = useState(() =>
        refresher(
            () => latest.current(),
            (change) => setState((now) => ({ ...now, ...change })),
        ),
    )
    useEffect(() => {
        driver.every(interval, paused)
        return driver.stop
    }, [driver, interval, paused])
    return { ...state, refresh: driver.refresh }
}

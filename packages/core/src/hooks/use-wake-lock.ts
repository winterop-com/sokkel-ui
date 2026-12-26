'use client'

import { useEffect, useState } from 'react'

/** The state of a screen wake lock: held, off while the page is out of view, refused by the browser, or not available. */
export type WakeLockState = 'off' | 'held' | 'refused' | 'unsupported'

interface Sentinel {
    release: () => Promise<void>
    addEventListener: (type: 'release', listener: () => void) => void
}

interface WakeLock {
    request: (type: 'screen') => Promise<Sentinel>
}

function wakeLock(): WakeLock | undefined {
    return typeof navigator === 'undefined' ? undefined : (navigator as Navigator & { wakeLock?: WakeLock }).wakeLock
}

/**
 * Keeps the screen on while `active`, for a screen on a wall that nobody touches. The hook holds a
 * screen wake lock. The browser releases the lock when the page is hidden, and the hook gets it again
 * when the page comes back into view. The hook releases it when `active` becomes false or the
 * component unmounts.
 *
 * The hook returns the state of the lock. Thus a kiosk can show a quiet message when the browser
 * refuses the lock or does not have it.
 */
export function useWakeLock(active = true): WakeLockState {
    const [state, setState] = useState<WakeLockState>('off')
    const lock = wakeLock()
    useEffect(() => {
        if (!active || lock === undefined) return undefined
        let gone = false
        let sentinel: Sentinel | undefined
        const take = async () => {
            if (document.visibilityState !== 'visible' || sentinel !== undefined) return
            try {
                const taken = await lock.request('screen')
                if (gone) {
                    void taken.release()
                    return
                }
                sentinel = taken
                taken.addEventListener('release', () => {
                    sentinel = undefined
                    if (!gone) setState('off')
                })
                setState('held')
            } catch {
                if (!gone) setState('refused')
            }
        }
        const shown = () => void take()
        void take()
        document.addEventListener('visibilitychange', shown)
        return () => {
            gone = true
            document.removeEventListener('visibilitychange', shown)
            void sentinel?.release()
        }
    }, [active, lock])
    if (!active) return 'off'
    return lock === undefined ? 'unsupported' : state
}

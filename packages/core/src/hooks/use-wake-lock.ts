'use client'

import { useEffect, useState } from 'react'

/** Where a screen wake lock stands: held, given up by the page going out of view, refused by the browser, or not offered. */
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
 * Keeps the screen awake while `active`, as a wall nobody touches needs: it holds a screen wake lock,
 * takes it again each time the page comes back into view (a browser lets it go when the page is
 * hidden), and lets it go when `active` turns false or the part leaves. It answers where the lock
 * stands, so a kiosk can say quietly when the browser refuses it or does not offer it.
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

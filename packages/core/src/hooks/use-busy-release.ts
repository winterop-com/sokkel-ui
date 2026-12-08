'use client'

import { useEffect, useState } from 'react'

import { BUSY_RELEASE } from '../lib/durations'
import { releaser } from './use-busy-release.shared'

export { closing, letsGo, releaser } from './use-busy-release.shared'

/** Why a busy part was asked to close, in Base UI's words: by Escape (or the system's back), its own close, or another way. */
export type CloseReason = string | undefined

/**
 * Whether a part busy with work has held for `wait` ms and may offer a way out: false while it is
 * not busy, and from each start of work until the wait has run.
 */
export function useBusyRelease(busy: boolean, wait: number = BUSY_RELEASE): boolean {
    const [released, setReleased] = useState(false)
    useEffect(() => {
        const timing = releaser(wait, setReleased)
        timing.busy(busy)
        return timing.stop
    }, [busy, wait])
    return busy && released
}

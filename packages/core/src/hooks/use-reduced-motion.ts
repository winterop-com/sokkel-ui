'use client'

import { useSyncExternalStore } from 'react'

import { motionReduced, REDUCED_MOTION_QUERY, systemReducedMotion } from '../lib/appearance'

function subscribe(changed: () => void): () => void {
    let media: MediaQueryList | undefined
    try {
        media = globalThis.matchMedia?.(REDUCED_MOTION_QUERY)
    } catch {
        media = undefined
    }
    media?.addEventListener?.('change', changed)
    // The look's own setting, worn as `data-motion` on `<html>` by `useAppearance` or by hand.
    const observer = typeof MutationObserver === 'undefined' ? undefined : new MutationObserver(changed)
    if (typeof document !== 'undefined') observer?.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] })
    return () => {
        media?.removeEventListener?.('change', changed)
        observer?.disconnect()
    }
}

function snapshot(): boolean {
    const attribute = typeof document === 'undefined' ? null : document.documentElement.getAttribute('data-motion')
    return motionReduced(attribute, systemReducedMotion())
}

/**
 * Whether motion is reduced. The setting of the look comes first (`motion` in `useAppearance`, which
 * sets `data-motion` on `<html>`). Without it, the setting of the system applies. The result follows
 * the changes of both. Use it for motion from a script, such as on a canvas or in a scroll, which
 * `motion.css` cannot stop. On the server it is false.
 */
export function useReducedMotion(): boolean {
    return useSyncExternalStore(subscribe, snapshot, () => false)
}

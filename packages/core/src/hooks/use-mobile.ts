'use client'

import { useMemo, useSyncExternalStore } from 'react'
import { MOBILE_QUERY, mediaStore } from './use-mobile.shared'

export { MOBILE_QUERY, mediaStore } from './use-mobile.shared'

/**
 * A media query as a store. `matches` gives its current result. `subscribe` calls back on each
 * change, and returns the function that stops it.
 */
export interface MediaStore {
    matches: () => boolean
    subscribe: (change: () => void) => () => void
}

/**
 * Whether the window matches a media query. The result follows the changes of the window. In a
 * browser, the hook reads the result during the first render, so a phone never draws the wide
 * layout first. `initial` is the result on a server and during the hydration of its page. The
 * default is false.
 */
export function useMedia(media: string, initial = false): boolean {
    const store = useMemo(() => mediaStore(media), [media])
    return useSyncExternalStore(store.subscribe, store.matches, () => initial)
}

/** Whether the window has the size of a phone, less than 768px wide (`MOBILE_QUERY`). On a server it is false. */
export const useIsMobile = () => useMedia(MOBILE_QUERY)

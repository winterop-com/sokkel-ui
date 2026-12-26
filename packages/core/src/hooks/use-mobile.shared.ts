import { BREAKPOINTS } from '../lib/breakpoints'
import type { MediaStore } from './use-mobile'

/**
 * The media query for a window narrower than the `md` breakpoint (`breakpoint-md`, 768): a phone,
 * or a foldable when it is folded.
 */
export const MOBILE_QUERY = `(max-width: ${String(BREAKPOINTS.md - 1)}px)`

/** A media query of the window as a store, for `useSyncExternalStore`. */
export function mediaStore(media: string): MediaStore {
    return {
        matches: () => window.matchMedia(media).matches,
        subscribe: (change) => {
            const query = window.matchMedia(media)
            query.addEventListener('change', change)
            return () => query.removeEventListener('change', change)
        },
    }
}

'use client'

import { useEffect, useLayoutEffect, useSyncExternalStore } from 'react'

import {
    applyScheme,
    readStoredScheme,
    resolveScheme,
    type ResolvedScheme,
    type Scheme,
    storeScheme,
    subscribeAppearance,
    systemDark,
} from '../lib/appearance'

/**
 * A layout effect in the browser, so that the look is on `<html>` before the page draws. On a server
 * it is a usual effect.
 */
export const useBeforePaint = typeof document === 'undefined' ? useEffect : useLayoutEffect

/** The result of `useScheme`: the chosen scheme, the current one, and a function to choose. */
export interface SchemeState {
    /** The chosen scheme, or the fallback before a choice. */
    scheme: Scheme
    /** The scheme of the document. For `system`, it is the scheme of the system. */
    resolved: ResolvedScheme
    /** Chooses a scheme and stores it. `system` follows the system again. */
    setScheme: (scheme: Scheme) => void
}

/**
 * The scheme: light, dark or that of the system. The hook stores it in `localStorage`, or in the
 * app's own storage from `setAppearanceStorage`. It follows the system until the user chooses a
 * scheme, and sets `.dark` on `<html>` for the dark one. Every component with this hook, in every
 * tab, has the same choice, and follows the changes of the system.
 */
export function useScheme(fallback: Scheme = 'system'): SchemeState {
    const stored = useSyncExternalStore(subscribeAppearance, readStoredScheme, () => null)
    const dark = useSyncExternalStore(subscribeAppearance, systemDark, () => false)
    const scheme = stored ?? fallback
    const resolved = resolveScheme(scheme, dark)
    useBeforePaint(() => applyScheme(resolved), [resolved])
    return { scheme, resolved, setScheme: storeScheme }
}

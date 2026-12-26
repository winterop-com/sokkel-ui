'use client'

import { useMemo, useSyncExternalStore } from 'react'

import {
    type AppearanceOffer,
    applyAppearance,
    DEFAULT_APPEARANCE,
    offeredTheme,
    parseAppearance,
    readStoredAppearanceText,
    type ResolvedScheme,
    storeAppearance,
    subscribeAppearance,
    type ThemeSettings,
} from '../lib/appearance'
import { useBeforePaint, useScheme } from './use-scheme'

/** The result of `useAppearance`: the look, the current scheme, and how to change them. */
export interface AppearanceState {
    /** The full look, in the form that `ThemePicker` takes. */
    settings: ThemeSettings
    /** The scheme of the document. For `system`, it is the scheme of the system. */
    resolved: ResolvedScheme
    /** Changes the look and stores it. Pass it to `onChange` of `ThemePicker`. */
    setSettings: (next: ThemeSettings) => void
}

/**
 * The full look of an app, stored in `localStorage` and set on `<html>`. It has the theme, the scheme, the
 * density, the text size, the corners, the typeface and the motion. The scheme is from `useScheme`, and follows
 * the system until the user chooses one.
 *
 * Call the hook one time, in the root of the app. `ThemePicker` takes its `settings` and `setSettings`.
 * `defaults` apply until the user makes a choice. `offer.themes` names the themes of the app when it offers
 * fewer than the library has. If the stored theme is not one of them, the default theme applies, or the first
 * theme of the offer. Give the same offer to `appearanceScript`.
 *
 * Some pages store their settings in another place, such as the storage of a browser extension or the settings
 * file of a desktop shell. Such a page gives its storage to `setAppearanceStorage` in `lib/appearance` one
 * time, before the app draws. A read from it can arrive later. Until then, the last known look applies, or the
 * defaults.
 */
export function useAppearance(defaults: Partial<ThemeSettings> = {}, offer: AppearanceOffer = {}): AppearanceState {
    const { scheme, resolved } = useScheme(defaults.scheme ?? 'system')
    const text = useSyncExternalStore(subscribeAppearance, readStoredAppearanceText, () => null)
    const look = { ...DEFAULT_APPEARANCE, ...defaults, ...parseAppearance(text) }
    const { density, textSize, corners, typeface, motion } = look
    const theme = offeredTheme(look.theme, defaults, offer.themes)
    const settings = useMemo(
        (): ThemeSettings => ({ theme, scheme, density, textSize, corners, typeface, motion }),
        [theme, scheme, density, textSize, corners, typeface, motion],
    )
    useBeforePaint(() => applyAppearance({ ...settings, scheme: resolved }), [settings, resolved])
    return { settings, resolved, setSettings: storeAppearance }
}

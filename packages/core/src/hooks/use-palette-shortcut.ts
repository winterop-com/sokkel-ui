'use client'

import { useShortcuts } from './use-shortcuts'

/**
 * Opens the app's own palette on ⌘K or Ctrl+K on a Mac, and on Ctrl+K on other systems, also from a field.
 * It uses `useShortcuts`. The palette of `Shell` has this key already.
 */
export function usePaletteShortcut(onOpen: () => void, key = 'k') {
    useShortcuts([{ id: 'palette', key, mod: true, alsoCtrl: true, inFields: true, run: onOpen }], [onOpen, key])
}

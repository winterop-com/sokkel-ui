'use client'

import { createContext, useContext, useEffect, useId, useSyncExternalStore, type DependencyList } from 'react'

import { createShortcutRegistry, type KeyBinding, type ShortcutRegistryHandle } from '../lib/shortcuts'

export type { FieldReach, KeyBinding, ShortcutRegistryHandle } from '../lib/shortcuts'

/**
 * The registry for `useShortcuts`. `Shell` provides one for its content and handles its keys. Outside a `Shell`, the
 * keys go in the registry of the page, which handles them on the window.
 */
export const ShortcutRegistry = createContext<ShortcutRegistryHandle | undefined>(undefined)

let page: ShortcutRegistryHandle | undefined

/** The page's own registry, for keys bound outside a `Shell`. */
function pageRegistry(): ShortcutRegistryHandle {
    page ??= createShortcutRegistry()
    return page
}

/** The registry for keys at this place: that of the nearest `Shell`, or that of the page. */
export function useShortcutRegistry(): ShortcutRegistryHandle {
    return useContext(ShortcutRegistry) ?? pageRegistry()
}

/**
 * Binds the keys of a screen while the screen is mounted, and removes them when it unmounts. Each binding names its key
 * by the character that the key types, with `mod` (⌘ on a Mac, Ctrl on other systems), `shift` and `alt`.
 *
 * A binding does nothing while the user types in a field, or while a dialog, a menu or an overlay is open. Two options
 * change this:
 *
 * - `inFields` makes it work in fields. `'inputs'` leaves an editable region, such as a code editor, its own keys. It
 *   can also be a function.
 * - `inDialogs` makes it work while a dialog is open.
 *
 * `next` makes a sequence of two keys (G then D). The user must press the second key within a second, and never in a
 * field. `label` lists the binding in the shortcuts dialog under its `group`.
 *
 * `deps` lists the values that the bindings depend on, as for `useMemo`. When one changes, the hook sets the bindings
 * again, in the same place. For the same keys, the binding of a screen comes before that of the shell.
 *
 * With `fallback`, the bindings are last, as those of the shell. Use it in a part that an app can put on a screen with
 * its own binding for the same keys. That binding then wins.
 */
export function useShortcuts(
    bindings: readonly KeyBinding[],
    deps: DependencyList,
    { fallback = false }: { fallback?: boolean } = {},
): void {
    const registry = useShortcutRegistry()
    const own = useContext(ShortcutRegistry) !== undefined
    const key = useId()
    useEffect(() => {
        // The shell answers its own registry's keys; the page's answers them on the window while it holds any.
        const stop = own ? undefined : registry.listen(window)
        return () => {
            registry.remove(key)
            stop?.()
        }
    }, [registry, own, key])
    useEffect(() => {
        registry.set(key, bindings, { fallback })
    }, [registry, key, fallback, ...deps])
}

/** Every key in the registry at this place, in the order of the shortcuts dialog. The list follows the changes. */
export function useRegisteredShortcuts(): readonly KeyBinding[] {
    const registry = useShortcutRegistry()
    return useSyncExternalStore(registry.subscribe, registry.bindings, registry.bindings)
}

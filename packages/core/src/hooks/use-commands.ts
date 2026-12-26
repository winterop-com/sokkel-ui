'use client'

import { createContext, useContext, useEffect, useId, useMemo, useState, type DependencyList } from 'react'

import type { PaletteGroup } from '../components/CommandPalette'

/** The place for the commands that screens add while they are mounted. */
export interface CommandRegistryHandle {
    /** Sets the groups of one screen, and keeps the place of that screen among the others. */
    set: (key: string, groups: readonly PaletteGroup[]) => void
    /** Removes the groups of one screen. */
    remove: (key: string) => void
}

/**
 * The registry to which `useCommands` adds. `Shell` provides one for its content. An app that draws
 * its own palette creates one with `useCommandRegistry` and provides it here.
 */
export const CommandRegistry = createContext<CommandRegistryHandle | undefined>(undefined)

/**
 * A registry of the commands that screens add while they are mounted. Give `registry` to the
 * provider of `CommandRegistry`. `groups` holds the groups of the screens, in the order in which
 * the screens first added them. The palette lists them with the groups of the app.
 */
export function useCommandRegistry(): { registry: CommandRegistryHandle; groups: readonly PaletteGroup[] } {
    const [entries, setEntries] = useState<readonly (readonly [string, readonly PaletteGroup[]])[]>([])
    const registry = useMemo<CommandRegistryHandle>(
        () => ({
            set: (key, groups) =>
                setEntries((old) => {
                    const at = old.findIndex(([held]) => held === key)
                    if (at === -1) return [...old, [key, groups]]
                    if (old[at][1] === groups) return old
                    return old.map((entry, index) => (index === at ? ([key, groups] as const) : entry))
                }),
            remove: (key) => setEntries((old) => (old.some(([held]) => held === key) ? old.filter(([held]) => held !== key) : old)),
        }),
        [],
    )
    const groups = useMemo(() => entries.flatMap(([, held]) => held), [entries])
    return { registry, groups }
}

/**
 * Adds the groups of a screen to the command palette while the screen is mounted, and removes them
 * when it unmounts.
 *
 * `deps` lists the values that the groups depend on, as for `useMemo`. When one of them changes,
 * the hook sets the groups again, in the same place. The `rank` of a group sets its place among the
 * groups of the palette. At equal rank, the groups of a screen come before those of the app.
 * Outside a `Shell` or a `CommandRegistry`, the hook does nothing.
 */
export function useCommands(groups: readonly PaletteGroup[], deps: DependencyList): void {
    const registry = useContext(CommandRegistry)
    const key = useId()
    useEffect(() => {
        if (registry === undefined) return undefined
        return () => registry.remove(key)
    }, [registry, key])
    useEffect(() => {
        registry?.set(key, groups)
    }, [registry, key, ...deps])
}

import { createStore } from '@winterop-com/sokkel-ui/hooks/use-store'

/** How the workbench behaves, kept in this browser. */
export interface Settings {
    /** Whether the collectors run at all. */
    collecting: boolean
    /** Seconds between two collector runs; each run takes the source longest waiting. */
    every: 10 | 30 | 60
    /** Whether something a collector sees happen is told in the corner. */
    notify: boolean
    /** Whether the exported report lists each capture's SHA-256. */
    hashes: boolean
    /** Whether the exported report lists the entities and their links. */
    entities: boolean
    /** Whether the notes editor folds long lines. */
    wrap: boolean
}

export const DEFAULT_SETTINGS: Settings = { collecting: true, every: 30, notify: true, hashes: true, entities: true, wrap: true }

export const settings = createStore<Settings>(DEFAULT_SETTINGS, {
    key: 'settings',
    check: (value) => typeof value === 'object' && value !== null && 'collecting' in value,
})

export function setSettings(patch: Partial<Settings>): void {
    settings.update((current) => ({ ...current, ...patch }))
}

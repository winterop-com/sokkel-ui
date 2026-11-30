import { createStore } from '@winterop-com/sokkel-ui/hooks/use-store'

/** How the boards are drawn, kept in this browser. */
export interface Settings {
    /** Whether each departure shows the stops it calls at. */
    via: boolean
    /** Whether the board's head says its title a second time, in Norwegian. */
    twoLanguages: boolean
    /** How many departures a board shows. */
    rows: 8 | 12 | 16
}

export const DEFAULT_SETTINGS: Settings = { via: true, twoLanguages: true, rows: 12 }

export const settings = createStore<Settings>(DEFAULT_SETTINGS, {
    key: 'settings',
    check: (value) => typeof value === 'object' && value !== null && 'via' in value,
})

export function setSettings(patch: Partial<Settings>): void {
    settings.update((current) => ({ ...current, ...patch }))
}

import { createStore } from '@winterop-com/sokkel-ui/hooks/use-store'

/** How mail is read and written, kept in this browser. */
export interface Settings {
    /** Put under every new letter, reply and forward. */
    signature: string
    /** `comfortable` gives each conversation three lines in the list; `compact` sets each on one. */
    density: 'comfortable' | 'compact'
    /** Where an open conversation is read: beside the list, under it, or in its place. */
    pane: 'right' | 'below' | 'off'
    /** How many seconds a sent letter waits, while its send can be undone. */
    undo: 5 | 10 | 20 | 30
    /** Whether an open conversation is marked read. */
    markRead: boolean
}

export const DEFAULT_SETTINGS: Settings = {
    signature: 'Ada\nTidevann, harbor team',
    density: 'comfortable',
    pane: 'right',
    undo: 10,
    markRead: true,
}

export const settings = createStore<Settings>(DEFAULT_SETTINGS, {
    key: 'settings',
    check: (value) => typeof value === 'object' && value !== null && 'signature' in value && 'pane' in value,
})

export function setSettings(patch: Partial<Settings>): void {
    settings.update((current) => ({ ...current, ...patch }))
}

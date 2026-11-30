import { createStore } from '@winterop-com/sokkel-ui/hooks/use-store'

/** How often the teammates post on their own. */
export type Pace = 'off' | 'calm' | 'busy'

/** How the chat behaves, kept in this browser. */
export interface Settings {
    pace: Pace
    /** Whether the composer's formatting toolbar starts shown. */
    formatting: boolean
    /** Whether a conversation says who is typing in it. */
    typing: boolean
    /** When the Threads place was last read, in ms. */
    threadsRead: number
}

export const DEFAULT_SETTINGS: Settings = { pace: 'calm', formatting: true, typing: true, threadsRead: 0 }

export const settings = createStore<Settings>(DEFAULT_SETTINGS, {
    key: 'settings',
    check: (value) => typeof value === 'object' && value !== null && 'pace' in value,
})

export function setSettings(patch: Partial<Settings>): void {
    settings.update((current) => ({ ...current, ...patch }))
}

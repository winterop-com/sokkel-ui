import type { DetectionLook } from '@winterop-com/sokkel-ui/DetectionOverlay'
import { createStore } from '@winterop-com/sokkel-ui/hooks/use-store'

/** What the watch keeps between visits: how the finder's boxes are drawn and how alerts are told. */
export interface Settings {
    look: DetectionLook
    /** Seconds of each thing's path drawn behind it; none at 0. */
    trail: 0 | 2 | 5
    /** Whether each box's tag says its id. */
    ids: boolean
    /** Whether the zones are drawn over a camera's picture. */
    zones: boolean
    /** Whether a new critical alert is told in the corner, beside the bell. */
    toasts: boolean
    /** Whether the tour has been seen. */
    toured: boolean
}

export const DEFAULT_SETTINGS: Settings = { look: 'brackets', trail: 2, ids: false, zones: true, toasts: true, toured: false }

/** The watch's settings, kept in this browser and shared by every page. */
export const settings = createStore<Settings>(DEFAULT_SETTINGS, {
    key: 'settings',
    check: (value) => typeof value === 'object' && value !== null && 'look' in value,
})

/** Changes some settings and keeps the rest. */
export function setSettings(patch: Partial<Settings>): void {
    settings.update((current) => ({ ...current, ...patch }))
}

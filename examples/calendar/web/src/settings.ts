import { createStore } from '@winterop-com/sokkel-ui/hooks/use-store'

import { CALENDARS, type CalendarId } from './sim/calendar'
import { HOME_ZONE } from './sim/zones'

export type View = 'day' | 'week' | 'month' | 'agenda'

export const VIEWS: readonly View[] = ['day', 'week', 'month', 'agenda']

/** How the calendar is drawn, kept in this browser. */
export interface Settings {
    /** The weekday the weeks start on: 1 for Monday, 0 for Sunday. */
    weekStartsOn: 0 | 1
    /** The working day's first and last hour: the week opens at the first, and a new event is placed inside them. */
    dayStart: number
    dayEnd: number
    /** The view the calendar opens on. */
    defaultView: View
    /** Whether the week shows Saturday and Sunday. */
    weekends: boolean
    /** The zone every time is shown and typed in. */
    zone: string
    /** A second zone whose hours the day and the week show beside the first, or '' for none. */
    secondZone: string
}

export const DEFAULT_SETTINGS: Settings = {
    weekStartsOn: 1,
    dayStart: 8,
    dayEnd: 17,
    defaultView: 'week',
    weekends: true,
    zone: HOME_ZONE,
    secondZone: '',
}

export const settings = createStore<Settings>(DEFAULT_SETTINGS, {
    key: 'settings',
    check: (value) => typeof value === 'object' && value !== null && 'weekStartsOn' in value && 'zone' in value,
    normalize: (value) => ({ ...DEFAULT_SETTINGS, ...value }),
})

export function setSettings(patch: Partial<Settings>): void {
    settings.update((current) => ({ ...current, ...patch }))
}

/** The calendars in the reader's order, and those hidden. */
export interface Shown {
    order: CalendarId[]
    hidden: CalendarId[]
}

export const shown = createStore<Shown>(
    { order: CALENDARS.map((calendar) => calendar.id), hidden: [] },
    { key: 'calendars', check: (value) => typeof value === 'object' && value !== null && 'order' in value && 'hidden' in value },
)

export function setHidden(id: CalendarId, hidden: boolean): void {
    shown.update((current) => ({
        ...current,
        hidden: hidden ? [...current.hidden.filter((one) => one !== id), id] : current.hidden.filter((one) => one !== id),
    }))
}

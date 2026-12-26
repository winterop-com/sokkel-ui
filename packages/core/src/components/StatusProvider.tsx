'use client'

import { createContext, useContext, useMemo, type ReactNode } from 'react'

import { RUN_STATUS_MAP, resolveStatus, STATUS_CSS, STATUS_INK_CSS, type StatusColor, type StatusMap } from '../lib/status'

/** The app's states, over the run states, for every status part inside the provider. */
const StatusMapContext = createContext<StatusMap>(RUN_STATUS_MAP)

/** How the status parts inside a provider draw by default. */
interface StatusDefaults {
    dot: boolean
    fallback: StatusColor
}

const StatusDefaultsContext = createContext<StatusDefaults>({ dot: false, fallback: 'neutral' })

/** Whether a `StatusChip` inside the nearest provider shows its dot by default. */
export function useStatusDot(): boolean {
    return useContext(StatusDefaultsContext).dot
}

export interface StatusProviderProps {
    /** The app's own states, by the value in its data. A run state with an entry here gets the words or color of the app. */
    statuses?: StatusMap
    /** Every `StatusChip` inside shows its dot by default. */
    dot?: boolean
    /** The color of a state that no map knows. The default is neutral. */
    fallback?: StatusColor
    children: ReactNode
}

/**
 * Gives the app's own states to every status part inside it. A chip, a dot or a timeline then shows
 * `draft` or `published` in the words and colors of the app, without more props. The run states
 * stay available, and an entry with the name of one changes its words or color. `dot` gives every
 * `StatusChip` inside its dot, and `fallback` is the color of a state that no map knows. A provider
 * inside another one adds to it.
 */
export function StatusProvider({ statuses, dot, fallback, children }: StatusProviderProps) {
    const outer = useContext(StatusMapContext)
    const outerDefaults = useContext(StatusDefaultsContext)
    const merged = useMemo(() => (statuses === undefined ? outer : { ...outer, ...statuses }), [outer, statuses])
    const defaults = useMemo(
        () => ({ dot: dot ?? outerDefaults.dot, fallback: fallback ?? outerDefaults.fallback }),
        [dot, fallback, outerDefaults],
    )
    return (
        <StatusDefaultsContext.Provider value={defaults}>
            <StatusMapContext.Provider value={merged}>{children}</StatusMapContext.Provider>
        </StatusDefaultsContext.Provider>
    )
}

/** How the status parts show a state: its words, its color, and that color as a CSS color. */
export interface StatusLook {
    label: string
    color: StatusColor
    /** The color as the raw token, for a part that takes a CSS color (`dot` of `Stat` and `Segmented`). */
    css: string
    /** The text color of the state as the raw token, for words or an outline. */
    ink: string
    /** Whether the state happens now, so that its dot pulses. */
    live: boolean
}

/**
 * Finds a state as the status parts do: in `statuses` if given, then in the nearest
 * `StatusProvider`, then in the run states. A state that none of them knows shows its name in the
 * neutral color.
 */
export function useStatus(status: string, statuses?: StatusMap): StatusLook {
    const provided = useContext(StatusMapContext)
    const { fallback } = useContext(StatusDefaultsContext)
    const { label, color, live } = resolveStatus(status, statuses === undefined ? provided : { ...provided, ...statuses }, fallback)
    return { label, color, css: STATUS_CSS[color], ink: STATUS_INK_CSS[color], live }
}

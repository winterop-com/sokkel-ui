'use client'

import { createContext, useContext, type ReactNode } from 'react'

/**
 * What a dashboard panel's head draws at its end beside its own tools, handed down by the grid
 * around it: an arranged grid's grip, size and remove. A module apart from the arranged grid, so a
 * panel draws the slot without carrying the drag.
 */
const PanelToolsContext = createContext<ReactNode>(null)

export interface PanelToolsProviderProps {
    /** The tools that every panel inside shows in its head. */
    tools: ReactNode
    children?: ReactNode
}

/** Gives the panels inside it the tools for their heads. */
export function PanelToolsProvider({ tools, children }: PanelToolsProviderProps) {
    return <PanelToolsContext.Provider value={tools}>{children}</PanelToolsContext.Provider>
}

/** The tools from the grid around a panel for its head, or null outside an arranged grid. */
export function usePanelTools(): ReactNode {
    return useContext(PanelToolsContext)
}

/** Draws the tools from the grid around a panel in its head. Outside an arranged grid, it draws nothing. */
export function PanelTools() {
    return <>{useContext(PanelToolsContext)}</>
}

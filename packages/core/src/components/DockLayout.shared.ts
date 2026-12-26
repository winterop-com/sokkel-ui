import { parseStored, storedKey } from '../lib/stored'
import type { WordMessages, WordsPart } from '../lib/words'
import type { DockAction, DockLayoutInput, DockLayoutValue, DockLayoutWords, DockPane, DockSide } from './DockLayout'

export const DOCK_LAYOUT_WORDS: DockLayoutWords = {
    left: 'Left pane',
    right: 'Right pane',
    bottom: 'Bottom pane',
    openLeft: 'Open the left pane',
    openRight: 'Open the right pane',
    openBottom: 'Open the bottom pane',
    fold: 'Fold',
    maximize: 'Maximize',
    restore: 'Restore',
    moveLeft: (panel) => `Move ${panel} to the left`,
    moveRight: (panel) => `Move ${panel} to the right`,
    moveBottom: (panel) => `Move ${panel} to the bottom`,
    close: (panel) => `Close ${panel}`,
    reopen: 'Reopen a panel',
    noneClosed: 'No closed panels',
    drop: 'Drop here',
    resize: 'Resize the pane',
}

/** Where a catalog holds a dock layout's words, and the arguments its phrases name. */
export const DOCK_LAYOUT_PART: WordsPart<DockLayoutWords> = {
    id: 'dockLayout',
    words: DOCK_LAYOUT_WORDS,
    args: { moveLeft: 'panel', moveRight: 'panel', moveBottom: 'panel', close: 'panel' },
}

/** A dock layout's phrases as ICU messages in English, for the catalog. */
export const DOCK_LAYOUT_MESSAGES: WordMessages<DockLayoutWords> = {
    moveLeft: 'Move {panel} to the left',
    moveRight: 'Move {panel} to the right',
    moveBottom: 'Move {panel} to the bottom',
    close: 'Close {panel}',
}

/** The sides of a dock layout, in the order its pane menu offers them. */
export const DOCK_SIDES: readonly DockSide[] = ['left', 'right', 'bottom']

/** A pane's size in pixels when the layout gives none. A double click on the pane's edge returns to this size. */
export const DOCK_PANE_SIZE: Record<DockSide, number> = { left: 280, right: 300, bottom: 200 }

/** The minimum size of a pane in pixels when a person drags its edge. It is the width of a side pane and the height of the bottom pane. */
export const DOCK_PANE_MIN: Record<DockSide, number> = { left: 160, right: 160, bottom: 80 }

const isSide = (value: unknown): value is DockSide => value === 'left' || value === 'right' || value === 'bottom'

/**
 * Completes a layout for the panels that the app has. Each pane gets its panels, its shown panel, a
 * size and whether it is folded. The function removes unknown panels and places each panel only
 * once. A panel that the layout does not place goes at the end of the left pane. The given layout
 * can omit any field.
 */
export function dockLayout(given: DockLayoutInput | undefined, ids: readonly string[]): DockLayoutValue {
    const known = new Set(ids)
    const placed = new Set<string>()
    const keep = (list: readonly string[] | undefined) =>
        (list ?? []).filter((id) => {
            if (!known.has(id) || placed.has(id)) return false
            placed.add(id)
            return true
        })
    const panes = {} as Record<DockSide, string[]>
    for (const side of DOCK_SIDES) panes[side] = keep(given?.[side]?.panels)
    const closed = keep(Array.isArray(given?.closed) ? given.closed : undefined)
    panes.left.push(...ids.filter((id) => !placed.has(id)))
    const pane = (side: DockSide): DockPane => {
        const own = given?.[side]
        const panels = panes[side]
        const active = own?.active != null && panels.includes(own.active) ? own.active : (panels[0] ?? null)
        const size =
            typeof own?.size === 'number' && Number.isFinite(own.size)
                ? Math.max(DOCK_PANE_MIN[side], Math.round(own.size))
                : DOCK_PANE_SIZE[side]
        return { panels, active, size, folded: own?.folded === true }
    }
    const left = pane('left')
    const right = pane('right')
    const bottom = pane('bottom')
    const maximized = isSide(given?.maximized) && panes[given.maximized].length > 0 ? given.maximized : null
    return { left, right, bottom, maximized, closed }
}

/** Where a panel is: the side of its pane and its place in that pane. The result is null while the panel is closed or unknown. */
export function dockPlace(layout: DockLayoutValue, panel: string): { side: DockSide; at: number } | null {
    for (const side of DOCK_SIDES) {
        const at = layout[side].panels.indexOf(panel)
        if (at >= 0) return { side, at }
    }
    return null
}

/** A pane with one panel taken out, the panel before it shown in its place when it was the shown one. */
function without(pane: DockPane, panel: string): DockPane {
    const at = pane.panels.indexOf(panel)
    if (at < 0) return pane
    const panels = pane.panels.filter((id) => id !== panel)
    const active = pane.active === panel ? (panels[Math.max(0, at - 1)] ?? null) : pane.active
    return { ...pane, panels, active }
}

/** The layout with a panel taken out of its pane or the closed ones; maximizing ends when the maximized pane is left empty. */
function take(layout: DockLayoutValue, panel: string): DockLayoutValue {
    const next = { ...layout, closed: layout.closed.filter((id) => id !== panel) }
    for (const side of DOCK_SIDES) next[side] = without(layout[side], panel)
    if (next.maximized !== null && next[next.maximized].panels.length === 0) next.maximized = null
    return next
}

/**
 * The layout after one change that a person makes. This is a pure step, which the app can also use
 * itself:
 * - `show` shows a panel in its pane, and opens the pane if it is folded.
 * - `move` puts a panel, from a pane or from the closed panels, into a pane at a place. `at` is the
 *   place, counted among the panels that the pane draws now. Without `at`, the panel goes to the
 *   end. The step shows the panel there and opens that pane. If the panel leaves a maximized pane,
 *   that pane is restored.
 * - `fold` folds a pane to its strip, or opens it with `folded: false`. If the pane is maximized,
 *   the fold restores it.
 * - `open` opens a folded pane, at a panel when one is given.
 * - `maximize` gives a pane the full workspace, or restores it with null. An empty pane is never
 *   maximized.
 * - `close` closes a panel. The layout keeps it among the closed panels, so that `reopen` can bring
 *   it back into a pane.
 * - `resize` sets a pane's size in pixels, but not below its minimum.
 *
 * A change that has no effect returns the same layout.
 */
export function dockLayoutReduce(layout: DockLayoutValue, action: DockAction): DockLayoutValue {
    switch (action.type) {
        case 'show': {
            const place = dockPlace(layout, action.panel)
            if (place === null) return layout
            const pane = layout[place.side]
            if (pane.active === action.panel && !pane.folded) return layout
            return { ...layout, [place.side]: { ...pane, active: action.panel, folded: false } }
        }
        case 'move':
        case 'reopen': {
            const from = dockPlace(layout, action.panel)
            const closed = layout.closed.includes(action.panel)
            if (from === null && !closed) return layout
            const to = action.to
            let at = action.at ?? layout[to].panels.length
            if (from !== null && from.side === to) {
                if (at === from.at || at === from.at + 1) return dockLayoutReduce(layout, { type: 'show', panel: action.panel })
                if (from.at < at) at -= 1
            }
            const next = take(layout, action.panel)
            const panels = [...next[to].panels]
            panels.splice(Math.max(0, Math.min(at, panels.length)), 0, action.panel)
            next[to] = { ...next[to], panels, active: action.panel, folded: false }
            if (next.maximized !== null && next.maximized !== to) next.maximized = null
            return next
        }
        case 'fold': {
            const folded = action.folded ?? true
            const pane = layout[action.side]
            if (pane.folded === folded && !(folded && layout.maximized === action.side)) return layout
            return {
                ...layout,
                [action.side]: { ...pane, folded },
                maximized: folded && layout.maximized === action.side ? null : layout.maximized,
            }
        }
        case 'open': {
            const pane = layout[action.side]
            const active = action.panel !== undefined && pane.panels.includes(action.panel) ? action.panel : pane.active
            if (!pane.folded && active === pane.active) return layout
            return { ...layout, [action.side]: { ...pane, folded: false, active } }
        }
        case 'maximize': {
            const side = action.side
            if (side === layout.maximized) return layout
            if (side !== null && layout[side].panels.length === 0) return layout
            return { ...layout, maximized: side }
        }
        case 'close': {
            if (dockPlace(layout, action.panel) === null) return layout
            const next = take(layout, action.panel)
            return { ...next, closed: [...next.closed, action.panel] }
        }
        case 'resize': {
            const size = Math.max(DOCK_PANE_MIN[action.side], Math.round(action.size))
            if (size === layout[action.side].size) return layout
            return { ...layout, [action.side]: { ...layout[action.side], size } }
        }
    }
}

/** The key under which a dock layout is kept: the app's prefix, then `dock-layout.` and the layout's id. */
export function dockLayoutKey(id: string): string {
    return storedKey(`dock-layout.${id}`)
}

const isPane = (value: unknown): boolean => {
    const panels = typeof value === 'object' && value !== null ? (value as { panels?: unknown }).panels : undefined
    return Array.isArray(panels) && panels.every((id) => typeof id === 'string')
}

/** Whether a stored value is a layout. A layout is an object whose panes, if it has them, list panels by id. */
export function isDockLayout(value: unknown): value is DockLayoutInput {
    if (typeof value !== 'object' || value === null) return false
    const layout = value as Record<string, unknown>
    return DOCK_SIDES.every((side) => layout[side] === undefined || isPane(layout[side]))
}

/** Reads a stored layout. The result is undefined when nothing is stored or when the stored value is not a layout. */
export function parseDockLayout(raw: string | null): DockLayoutInput | undefined {
    return parseStored<DockLayoutInput | undefined>(raw, undefined, isDockLayout)
}

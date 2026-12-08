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

/** A pane's size in pixels when the layout gives none, and the size a double click on its edge returns to. */
export const DOCK_PANE_SIZE: Record<DockSide, number> = { left: 280, right: 300, bottom: 200 }

/** The least size a pane can be dragged to, in pixels: a side pane's width, the bottom pane's height. */
export const DOCK_PANE_MIN: Record<DockSide, number> = { left: 160, right: 160, bottom: 80 }

const isSide = (value: unknown): value is DockSide => value === 'left' || value === 'right' || value === 'bottom'

/**
 * A layout made whole for the panels the app has: every pane with its panels, the shown one, a size
 * and whether it is folded, panels it does not know dropped and each panel placed once, and a panel
 * it places nowhere added at the end of the left pane. What it is given may leave out any field.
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

/** Where a panel is: the side of its pane and its place there, or null while it is closed or unknown. */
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
 * The layout after one change a person makes, a pure step the app can also take itself:
 * - `show` shows a panel in its pane, opening the pane if it is folded;
 * - `move` puts a panel, from a pane or from the closed ones, into a pane at a place (`at`, counted
 *   among the panels drawn there now, the end without it), shows it there and opens that pane;
 *   moving out of a maximized pane restores it;
 * - `fold` folds a pane to its strip, or opens it with `folded: false`; folding the maximized pane
 *   restores it;
 * - `open` opens a folded pane, at a panel when one is given;
 * - `maximize` gives a pane the whole workspace, or restores with null; an empty pane is never maximized;
 * - `close` closes a panel, kept among the closed ones so `reopen` brings it back into a pane;
 * - `resize` sets a pane's size in pixels, no less than its least.
 * A change that changes nothing gives back the layout it was given.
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

/** The key a dock layout is kept under: the app's prefix, then `dock-layout.` and the layout's id. */
export function dockLayoutKey(id: string): string {
    return storedKey(`dock-layout.${id}`)
}

const isPane = (value: unknown): boolean => {
    const panels = typeof value === 'object' && value !== null ? (value as { panels?: unknown }).panels : undefined
    return Array.isArray(panels) && panels.every((id) => typeof id === 'string')
}

/** Whether a value read back is a layout: an object whose panes, where it has them, list panels by id. */
export function isDockLayout(value: unknown): value is DockLayoutInput {
    if (typeof value !== 'object' || value === null) return false
    const layout = value as Record<string, unknown>
    return DOCK_SIDES.every((side) => layout[side] === undefined || isPane(layout[side]))
}

/** A kept layout read back, or undefined when nothing is kept or what is kept is not one. */
export function parseDockLayout(raw: string | null): DockLayoutInput | undefined {
    return parseStored<DockLayoutInput | undefined>(raw, undefined, isDockLayout)
}

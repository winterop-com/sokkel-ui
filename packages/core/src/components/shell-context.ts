'use client'

import { createContext, useContext, useEffect, useId, useLayoutEffect } from 'react'

import type { DesktopWindow } from '../lib/desktop'
import type { PanelStrip } from './panel-strip'
import type { RailGroup } from './Rail'
import type { Crumb, TrailEnd } from './TopBar'

/**
 * The cell at the shell's bottom-left corner that a rail's foot is drawn in while the shell has a
 * `foot`, so the account stands level with the status line under any `bottom` strip; `null` where
 * the foot stays in the rail itself, as in a shell with no foot and in the shell's drawer.
 */
export const ShellFootCell = createContext<HTMLElement | null>(null)

/** Opens the shell's command palette, for the top bar's search; undefined where the shell has none. */
export const ShellPalette = createContext<(() => void) | undefined>(undefined)

/** Whether the shell's command palette is open, for a `Search`, whose results close as it opens; false outside a shell. */
export const ShellPaletteOpen = createContext(false)

/** The desktop window the shell stands in, for the parts drawn in its top strip; undefined in a browser. */
export const ShellDesktop = createContext<DesktopWindow | undefined>(undefined)

/**
 * Whether the shell has a top bar now, beside which a collapsed rail under the window's buttons puts
 * its button; false in a shell with none, and outside a shell.
 */
export const ShellTopBar = createContext(false)

/**
 * The shell's drawer on a narrow window, for the rail and its foot drawn in it: they draw
 * expanded there whatever the app holds, and the rail's head closes the drawer with `label` in
 * place of collapsing; undefined outside the drawer.
 */
export const ShellDrawer = createContext<{ close: () => void; label: string } | undefined>(undefined)

/** Opens the shell's keyboard shortcuts, for the account menu; undefined where the shell holds none. */
export const ShellShortcuts = createContext<(() => void) | undefined>(undefined)

/** The shell's content, the one thing that scrolls there, for `useScrollMemory`; null outside a shell. */
export const ShellScroller = createContext<HTMLElement | null>(null)

/**
 * How the shell shows its rail, for any rail state in the app. `collapsed` shows only its icons, and
 * `hidden` hides it behind the menu button of the top bar. `none` shows no rail and no menu button,
 * for a frame without places.
 */
export type RailMode = 'collapsed' | 'hidden' | 'none'

/** The rail mode asked of the shell now, by a screen or by `Shell`'s `railMode`; undefined where nothing is asked. */
export const ShellRailMode = createContext<RailMode | undefined>(undefined)

/** Asks the shell for a rail mode for one screen, answering with what takes the ask back; undefined outside a shell. */
export const ShellRailAsk = createContext<((id: string, mode: RailMode) => () => void) | undefined>(undefined)

/**
 * Whether the rail is drawn collapsed while a screen narrows it against what the app holds, for the
 * account in its foot, which follows the rail rather than the app; undefined while nothing is asked.
 */
export const RailCollapsed = createContext<boolean | undefined>(undefined)

/**
 * A strip's foot, for the account drawn there: `labels` in a strip with its labels, `icons` in one
 * without, so the account draws its compact face, the avatar alone on a tile the strip's size;
 * undefined outside a strip's foot.
 */
export const RailStripFoot = createContext<'labels' | 'icons' | undefined>(undefined)

/** Hands the shell the rail's groups, for the places it draws as a phone's tab bar; undefined where it draws none. */
export const ShellPlaces = createContext<((groups: readonly RailGroup[]) => void) | undefined>(undefined)

/** Whether a side panel stands in the shell's `panel`, whose toggle stands in its header's corner; false elsewhere. */
export const ShellPanelToggle = createContext(false)

/** The shell's tab strip, for the side panel inside; undefined where the shell draws none. */
export const ShellPanelStrip = createContext<PanelStrip | undefined>(undefined)

/**
 * A box of the shell's that one screen at a time fills: the element its part draws into, which of
 * them is drawn (the latest mounted), and how one claims the box while it is mounted.
 */
export interface ShellSlot {
    target: HTMLElement | null
    shown: string | undefined
    claim: (id: string) => () => void
}

/** What a screen states of the side panel it hands the shell: whether it is open, and its toggle's words. */
export interface PanelHold {
    /** Whether the panel is open; undefined leaves it to the shell. */
    open: boolean | undefined
    show: string
    hide: string
}

/** The shell's side panel as a screen fills it with `ShellPanel`, and how the screen holds the panel's open state. */
export interface ShellPanelSlot extends ShellSlot {
    /** States the claim's panel, and what to tell when it opens or closes. */
    hold: (id: string, held: PanelHold, onOpenChange: (open: boolean) => void) => void
}

/** The shell's side panel as a screen fills it with `ShellPanel`; undefined outside a shell. */
export const ShellPanelSlot = createContext<ShellPanelSlot | undefined>(undefined)

/** The shell's top bar as a screen fills it with `ShellTop`; undefined outside a shell. */
export const ShellTopSlot = createContext<ShellSlot | undefined>(undefined)

/** The box above the shell's scroller a screen fills with `ShellHead`; undefined outside a shell. */
export const ShellHeadSlot = createContext<ShellSlot | undefined>(undefined)

/** A trail a screen states for the shell's top bar, and what its last crumb is. */
export interface StatedTrail {
    trail: readonly Crumb[]
    ends?: TrailEnd
}

/** States a screen's trail for the top bar, answering with what takes it back; undefined outside a shell. */
export const ShellTrailAsk = createContext<((id: string, trail: StatedTrail) => () => void) | undefined>(undefined)

/** A layout effect in the browser, so a stated trail is drawn before the page paints; a plain one on a server. */
const useBeforePaint = typeof document === 'undefined' ? useEffect : useLayoutEffect

/** Options for the trail that a screen gives. */
export interface ShellTrailOptions {
    /** What the last crumb is, as `trailEnds` of `TopBar`: the current screen (the default) or the one above it. */
    ends?: TrailEnd
}

/**
 * Gives the trail of the calling screen to the top bar of the shell while the screen is mounted. The
 * `TopBar` in `top` of `Shell` shows it in place of its own trail, and keeps its search, its palette
 * button and its actions. The screen thus does not have to draw the full bar with `ShellTop`.
 *
 * If several screens give a trail, the latest one shows. The bar's own trail returns when no screen
 * gives one. Undefined gives no trail. Outside a `Shell`, this hook does nothing.
 */
export function useShellTrail(trail: readonly Crumb[] | undefined, { ends }: ShellTrailOptions = {}): void {
    const state = useContext(ShellTrailAsk)
    const id = useId()
    // The trail is compared by what it says, so a screen can build it afresh on every render.
    const said = trail === undefined ? undefined : JSON.stringify([trail, ends ?? null])
    useBeforePaint(() => {
        if (state === undefined || said === undefined) return
        const [crumbs, end] = JSON.parse(said) as [Crumb[], TrailEnd | null]
        return state(id, { trail: crumbs, ends: end ?? undefined })
    }, [state, id, said])
}

/**
 * The trail the latest mounted screen states, for the `TopBar` in `Shell`'s `top`, given only around
 * the shell's own top bar so a bar drawn elsewhere keeps its own; undefined while none is stated.
 */
export const ShellTrail = createContext<StatedTrail | undefined>(undefined)

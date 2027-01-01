'use client'

import { Menu, PanelRight } from 'lucide-react'
import {
    Fragment,
    lazy,
    Suspense,
    useCallback,
    useContext,
    useEffect,
    useId,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
    type ErrorInfo,
    type Key,
    type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'

import { cn } from '../lib/cn'
import { CommandRegistry, useCommandRegistry } from '../hooks/use-commands'
import { useIsMobile, useMedia } from '../hooks/use-mobile'
import { useKeepFocus } from '../hooks/use-keep-focus'
import { forgetFocus } from '../hooks/use-keep-focus.shared'
import { useOverlay } from '../hooks/use-overlay'
import { useScrollStop } from '../hooks/use-scroll-stop'
import { SCROLL_STOP } from '../hooks/use-scroll-stop.shared'
import { ShortcutRegistry } from '../hooks/use-shortcuts'
import { useTrafficLights, type DesktopWindow } from '../lib/desktop'
import { trafficLightsStyle, windowPressHandler } from '../lib/desktop.shared'
import { early } from '../lib/early'
import { useDesktopFullscreen } from '../lib/fullscreen'
import type { ShortcutGroup } from '../lib/shortcut-groups'
import { createShortcutRegistry, paletteMayOpen, type KeyBinding } from '../lib/shortcuts'

import { ErrorBoundary, type ErrorBoundaryWords } from './ErrorBoundary'
import type { CommandPaletteWords, PaletteFilter, PaletteFoot, PaletteGroup, PaletteSearch, PaletteWidth } from './CommandPalette'
import type { ShortcutsDialogWords } from './ShortcutsDialog'
import { PanelTabStrip, type PanelStrip, type PanelTabs } from './panel-strip'
import { RailTabs, type RailGroup } from './Rail'
import { samePlaces } from './Rail.shared'
import {
    ShellDesktop,
    ShellDrawer,
    ShellFootCell,
    ShellPalette,
    ShellPaletteOpen,
    ShellPanelSlot,
    ShellPanelStrip,
    ShellPanelToggle,
    ShellPlaces,
    ShellRailAsk,
    ShellRailMode,
    ShellScroller,
    ShellShortcuts,
    ShellHeadSlot,
    ShellTopBar,
    ShellTopSlot,
    ShellTrail,
    ShellTrailAsk,
    type PanelHold,
    type RailMode,
    type ShellSlot,
    type StatedTrail,
} from './shell-context'
import { useWords } from '../lib/words'
import { SHELL_PANEL_PART, SHELL_PART, awaitHeading, focusedNow, headingMarks, watchInput } from './Shell.shared'

export {
    SHELL_PANEL_PART,
    SHELL_PANEL_WORDS,
    SHELL_PART,
    SHELL_WORDS,
    awaitHeading,
    focusHeading,
    headingMarks,
    watchInput,
    overSearch,
} from './Shell.shared'

export type { ShortcutGroup } from '../lib/shortcut-groups'
export type { RailMode } from './shell-context'

// The palette loads after the first paint and the shortcuts load when they first open, so an app's start carries neither.
const { load: loadPalette, Part: CommandPalette } = early(
    () => import('./CommandPalette'),
    (module) => module.CommandPalette,
)
const ShortcutsDialog = lazy(() => import('./ShortcutsDialog').then((module) => ({ default: module.ShortcutsDialog })))

export interface ShellProps {
    rail: ReactNode
    /**
     * Shows only the icons of the rail (`collapsed`) or hides the rail (`hidden`), for any rail state in
     * the app. Use it for a work page with its own list and detail panes. A screen can do the same from
     * inside with `useRailMode`. Without it, the rail has the state from the app. `none` shows no rail and
     * no menu button at any width, for a frame without places, such as that of an editor.
     */
    railMode?: RailMode
    /**
     * The content of the top bar: a search, the version, the theme control. A screen can replace it with
     * `ShellTop` while it is mounted. With `useShellTrail`, a screen gives only its trail, and a `TopBar`
     * here shows it in place of its own.
     */
    top?: ReactNode
    /**
     * The status line across the foot of the window, beside the foot cell of the rail. Without it, the
     * frame has no foot row and the rail keeps its foot cell inside itself.
     */
    foot?: ReactNode
    /** A side panel as the right column of the shell. It has the full height, and its header is level with the top bar. */
    panel?: ReactNode
    /** A strip across the full window, under the rail and the panel, and above the foot when there is one. */
    bottom?: ReactNode
    /** A strip between the top bar and the content, such as a `Banner`, that does not scroll with the content. */
    banner?: ReactNode
    /**
     * Below `md`, shows the tabs of a `SidePanel` as a strip at the foot of the screen, in place of the
     * panel's toggle. A press on a tab opens the panel as a sheet on that tab, and a press on the open tab
     * closes it.
     */
    panelStrip?: boolean
    /**
     * How a phone shows the app's places. `drawer`, the default, puts the full rail behind the menu button
     * of the top bar. `tabs` also shows the first places of the rail (`phoneTabs` of them) as a tab bar.
     * The bar is along the foot of the window, above the safe-area inset. The full rail stays in the
     * drawer.
     */
    phoneNav?: PhoneNav
    /** The number of places in the phone's tab bar, with `phoneNav="tabs"`. */
    phoneTabs?: number
    /** Whether the panel shows. Without it, the shell keeps the state itself. */
    panelOpen?: boolean
    onPanelOpenChange?: (open: boolean) => void
    /** Whether the drawer of the rail is open on a narrow window. Without it, the shell keeps the state itself. */
    drawerOpen?: boolean
    onDrawerOpenChange?: (open: boolean) => void
    /** The current route of the app, such as the path or key of the location. The drawer closes when it changes. */
    route?: string
    /** The groups of the command palette. ⌘K, Ctrl+K and the search of the top bar open it. Without groups, there is no palette. */
    palette?: readonly PaletteGroup[]
    /** Whether the palette is open. Without it, the shell keeps the state itself. */
    paletteOpen?: boolean
    /** Whether the palette is open at the start. */
    defaultPaletteOpen?: boolean
    onPaletteOpenChange?: (open: boolean) => void
    /**
     * Decides whether the palette can open. The shell calls it for the palette's keys, the top bar, and
     * `openPalette` of `useShell`. It gets the top layer over the page: the open dialog, sheet or menu, or
     * an overlay from `useOverlay`. It gets null where there is no layer.
     *
     * With true, the palette opens, also over that layer, as over an app's own search that the palette
     * replaces. With false, it stays closed, as over an app's own full-screen view. `overSearch(over)`
     * tells whether the layer is the results of a `Search`. Without this prop, the palette opens where
     * there is no layer. It also opens over the results of a `Search`, which then close.
     */
    mayOpenPalette?: (over: Element | null) => boolean
    paletteWords?: Partial<CommandPaletteWords>
    /** The app's search. The palette lists its results under the commands. */
    paletteSearch?: PaletteSearch
    /** How the palette matches its commands to the typed text, as `filter` of `CommandPalette`. */
    paletteFilter?: PaletteFilter
    /** The strip at the foot of the palette, with the app's mark, its name and the keys that it uses, as `foot` of `CommandPalette`. */
    paletteFoot?: PaletteFoot
    /**
     * The width of the palette, as `width` of `CommandPalette`. The default is `sm`. Use a wider one for
     * rows that show more than the name of a command.
     */
    paletteWidth?: PaletteWidth
    /**
     * The keys that the app itself handles. The shortcuts dialog lists them after the keys from
     * `useShortcuts`. With this prop, also when it is empty, the shell has the dialog and opens it on `?`.
     */
    shortcuts?: readonly ShortcutGroup[]
    /** Whether the shortcuts dialog is open. Without it, the shell keeps the state itself. */
    shortcutsOpen?: boolean
    /** Whether the shortcuts dialog is open at the start. */
    defaultShortcutsOpen?: boolean
    onShortcutsOpenChange?: (open: boolean) => void
    shortcutsWords?: Partial<ShortcutsDialogWords>
    /** The desktop window that contains the shell, when its native title bar is hidden. Do not use it in a browser. */
    desktop?: DesktopWindow
    /** The key of the content. A new value mounts the page again and removes its state, as after a reconnect. */
    contentKey?: Key
    /**
     * The shown route, such as its path. With it, each change moves the focus to the main heading of the
     * new page (its first shown `h1`). A reader who opened a search result or ran a command then starts on
     * the page, and not in the field they left. The shell waits for a page that still loads, for a maximum
     * of 3 seconds, until the reader presses a key or the pointer. Without it, the focus does not move.
     */
    routeKey?: Key
    children: ReactNode
    words?: Partial<ShellWords>
    /** The words of the error that shows in place of the page when its render throws. */
    errorWords?: Partial<ErrorBoundaryWords>
    /**
     * Called with an error from the render of the page, for the app's own error reports. The shell shows
     * the error in place of the page.
     */
    onPageError?: (error: Error, info: ErrorInfo) => void
}

/** The `h1`s in the area of a page, each with its words. */
export type HeadingMarks = readonly (readonly [HTMLElement, string | null])[]

/**
 * The frame of an app: the rail on the left, a thin top bar above the content, and an optional foot strip.
 * Only the content scrolls.
 *
 * The top bar and the head of the rail have the same height, so that they look like one strip across the
 * window. The line under the top bar ends at the edge of the rail. The head of the rail has no line, in the
 * frame and in the drawer.
 *
 * With a `foot`, a `StatusLine` draws the foot strip in the space that the shell gives it. The foot cell of
 * the rail (the `AccountMenu`) is in the bottom left corner of the window, level with the strip. Thus the
 * account and the status look like one bar across the foot of the window, under the rail, the content and
 * the panel. Without a `foot`, there is no foot row. The foot cell stays at the foot of the rail, and the
 * content goes to the bottom edge of the window. The page stays mounted when the foot shows or hides.
 *
 * A `bottom` strip goes across the full window under the rail and the panel. Use it for a part of the full
 * app and not of one screen, such as a player. With a `foot`, it is above the foot row, and the foot cell
 * of the rail stays at the bottom edge beside the status line. Without one, it goes to the bottom edge of
 * the window, and the rail with its foot cell ends above it.
 *
 * A `banner`, such as a `Banner` that tells that the server does not answer, is between the top bar and the
 * content. It does not scroll with the content, and covers none of it.
 *
 * Below the `md` breakpoint, the rail is not in the frame. A menu button at the start of the top bar opens
 * it as a drawer over the content. The drawer shows the rail expanded, also where the app has it
 * `collapsed`, and the control at the end of its head closes it. A press outside the drawer, a press on a
 * link, Escape, and a change of the app's `route` also close it. Thus it also closes for a page that the
 * palette or the app's own navigation opens. The app can control it with `drawerOpen` and
 * `onDrawerOpenChange`.
 *
 * The drawer and the sheet of the panel have `data-overlay`, so the resize edges of the panels do not show
 * there. While one of them is open over the content, the user cannot get to the content (`useOverlay`).
 *
 * The safe-area insets keep the frame clear of a phone's notch and home indicator on all four sides. They
 * are zero unless the page of the app opts in to them with
 * `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`. A web app on
 * a home screen needs this.
 *
 * A toggle in the top right corner of the window shows or hides a panel. It is at the end of the top bar
 * while the panel is closed. It is in the corner of the panel's header while the panel is open. From the
 * `lg` breakpoint, the panel is the right column. Below it, an open panel slides over the content from the
 * right, and a press outside it or Escape closes it. The panel moves with an animation if the document's
 * motion setting allows it.
 *
 * By default, the panel starts open on a wide window and closed on a narrow one. The app can control it
 * with `panelOpen` and `onPanelOpenChange`, for example for the panel's own close button.
 *
 * With `phoneNav="tabs"`, the first places of the rail also show as a tab bar along the foot of the window
 * below `md` (`RailTabs`). They are the places with an icon, `phoneTabs` of them, and four by default. Each
 * tab is an icon above its label, and the shown place has a mark. The background of the bar continues under
 * the home indicator, and its tabs are above the safe-area inset. The bar uses the same `RailGroup`s as the
 * rail. The full rail, with the account, stays in the drawer behind the menu button.
 *
 * With `panelStrip`, the tabs of a `SidePanel` replace the toggle below `md`. They are in a strip at the
 * foot of the screen, under the foot. A press on a tab opens the panel on that tab, as a sheet above the
 * strip. Another tab changes the sheet to that tab. The open tab, a press above the sheet or Escape closes
 * it.
 *
 * The strip stays available while the sheet is open, and each tab is tall enough for a finger.
 *
 * With `palette`, the shell has the command palette of the app. The keys ⌘K on a Mac and Ctrl+K on other
 * systems open and close it, also from a field. The palette button of the top bar also opens it, unless the
 * app gives `TopBar` its own `onSearch`. By default, it does not open over a dialog, a menu or an overlay.
 * It does open over the results of a `Search`, such as that of the top bar, which then close.
 *
 * `mayOpenPalette` replaces this rule. It gets the top layer. Return false over an app's own full-screen
 * view. Return true over an app's own search that the palette replaces (the app closes that search in
 * `onPaletteOpenChange`). `overSearch` tells whether the layer is the results of a `Search`. The app can
 * control the palette with `paletteOpen` and `onPaletteOpenChange`, and `paletteFilter` sets how it matches
 * its commands.
 *
 * `placeCommands` makes the places of the palette from the groups of the rail. `appearanceCommands` makes
 * its scheme, density and theme, from `useAppearance` or from the callbacks of an app that keeps its own
 * look. A screen adds its own groups while it is mounted with `useCommands`, in one list with those of the
 * shell by their `rank`.
 *
 * The shell handles the keys that screens bind with `useShortcuts` while they are mounted. Those keys have
 * priority over the shell's own keys (for the palette and the shortcuts). The keys of the screens do
 * nothing while the palette or the shortcuts dialog is open.
 *
 * With `shortcuts`, the shell has the shortcuts dialog. `?` outside a field opens it, and so does Keyboard
 * shortcuts in the account menu. The shell binds `?` one time, for any number of account menus in the
 * frame. The dialog lists every bound key with a label, and the given groups for keys that the app itself
 * handles. The app can control the dialog with `shortcutsOpen` and `onShortcutsOpenChange`, for example for
 * a row in the palette that opens it. A screen inside the shell opens the palette or the dialog with
 * `useShell`.
 *
 * `useScrollMemory` keeps the scroll position of the content for each screen. A new `contentKey` mounts the
 * content again, for example after the server is available again. With `routeKey`, each new route moves the
 * focus to the main heading of the page (`awaitHeading`) when the page shows it. The focus thus leaves the
 * search field or the palette that opened the page. A part of the page can move the focus into it first, as
 * `Markdown` does when it opens at a `line`. That part then keeps the focus.
 *
 * A screen can keep its own head above the scroll area with `ShellHead`, such as its `PageHeader` and its
 * tabs. They then stay in view while the content under them scrolls. The content is still the only scroll
 * area, so `useScrollMemory` keeps its position. The scroll track is thin and always keeps its space, also
 * when the content does not scroll. The head keeps the same space, so both end at the same right edge.
 *
 * `railMode` shows only the icons of the rail or hides it, for any rail state in the app. Use it for a work
 * page with its own list and detail panes. A screen can do the same with `useRailMode` while it is mounted.
 * The request of the latest screen has priority over the prop. When there is no request, the rail has the
 * state from the app again.
 *
 * - `collapsed`: the mark still expands the rail for the reader until the request changes, and the account
 *   in its foot follows it.
 * - `hidden`: the menu button of the top bar opens the rail as the drawer at every width.
 * - `none`: the shell shows no rail and no menu button at any width, for a frame without places, such as
 *   that of an editor.
 * - No request: on a window below `xl`, the rail shows only its icons while the panel is open, so that the
 *   content keeps its space.
 *
 * With `desktop`, the shell is in a desktop window whose native title bar is hidden. Its top strip is the
 * drag region of the window. The strip is the head of the rail and the top bar (and the header of an open
 * panel). `trafficLights` leaves space at the start of the strip for the window's own buttons. The space is
 * in the head of the rail. It is in the top bar where no rail shows, or where a collapsed rail is narrower
 * than the space. `setFullscreen` gives the window's own full screen to every part that uses full screen
 * (`lib/fullscreen`).
 */
export function Shell({
    rail,
    railMode: givenRailMode,
    top,
    foot,
    panel,
    bottom,
    banner,
    panelStrip = false,
    phoneNav = 'drawer',
    phoneTabs = 4,
    panelOpen,
    onPanelOpenChange,
    drawerOpen,
    onDrawerOpenChange,
    route,
    palette,
    paletteOpen,
    defaultPaletteOpen = false,
    onPaletteOpenChange,
    mayOpenPalette,
    paletteWords,
    paletteSearch,
    paletteFilter,
    paletteFoot,
    paletteWidth,
    shortcuts,
    shortcutsOpen,
    defaultShortcutsOpen = false,
    onShortcutsOpenChange,
    shortcutsWords,
    desktop,
    contentKey,
    routeKey,
    children,
    words: given,
    errorWords,
    onPageError,
}: ShellProps) {
    const words = useWords(SHELL_PART, given)
    // What screens ask of the rail while they are mounted, the latest last.
    const [railAsks, setRailAsks] = useState<readonly { id: string; mode: RailMode }[]>([])
    const askRail = useCallback((id: string, mode: RailMode) => {
        setRailAsks((asks) => [...asks.filter((ask) => ask.id !== id), { id, mode }])
        return () => setRailAsks((asks) => asks.filter((ask) => ask.id !== id))
    }, [])
    const railMode = railAsks.at(-1)?.mode ?? givenRailMode
    // The screens that draw the top bar, and the head above the scroller, while they are mounted.
    const [topSlot, setTopTarget] = useSlot()
    const topShown = topSlot.shown
    const [headSlot, setHeadTarget] = useSlot()
    // A screen's own side panel, drawn in place of `panel` while it is mounted, its open state held by the screen.
    const [panelClaims, setPanelTarget] = useSlot()
    const [holds, setHolds] = useState<Readonly<Record<string, PanelHold>>>({})
    const panelTells = useRef(new Map<string, (open: boolean) => void>())
    const hold = useCallback((id: string, held: PanelHold, onOpenChange: (open: boolean) => void) => {
        panelTells.current.set(id, onOpenChange)
        setHolds((now) => {
            const was = now[id]
            return was !== undefined && was.open === held.open && was.show === held.show && was.hide === held.hide
                ? now
                : { ...now, [id]: held }
        })
    }, [])
    const claimPanel = panelClaims.claim
    // A screen's hold goes with its claim.
    const claimHeld = useCallback(
        (id: string) => {
            const release = claimPanel(id)
            return () => {
                release()
                panelTells.current.delete(id)
                setHolds((now) => Object.fromEntries(Object.entries(now).filter(([one]) => one !== id)))
            }
        },
        [claimPanel],
    )
    const panelSlot = useMemo<ShellPanelSlot>(
        () => ({ target: panelClaims.target, shown: panelClaims.shown, claim: claimHeld, hold }),
        [panelClaims.target, panelClaims.shown, claimHeld, hold],
    )
    const screenPanel = panelClaims.shown
    const screenHold = screenPanel === undefined ? undefined : holds[screenPanel]
    const showPanel = screenHold?.show ?? words.showPanel
    const hidePanel = screenHold?.hide ?? words.hidePanel
    const hasPanel = panel !== undefined || screenPanel !== undefined
    // The trails screens state for the top bar while they are mounted, the latest last.
    const [trails, setTrails] = useState<readonly { id: string; stated: StatedTrail }[]>([])
    const stateTrail = useCallback((id: string, stated: StatedTrail) => {
        setTrails((now) => [...now.filter((one) => one.id !== id), { id, stated }])
        return () => setTrails((now) => now.filter((one) => one.id !== id))
    }, [])
    const trailShown = trails.at(-1)?.stated
    // No rail at all: neither in the frame nor as a drawer, and no menu button to open one.
    const railNone = railMode === 'none'
    const railHidden = railMode === 'hidden' || railNone
    const [ownDrawer, setOwnDrawer] = useState(false)
    const drawer = drawerOpen ?? ownDrawer
    const setDrawer = useCallback(
        (next: boolean) => {
            if (drawerOpen === undefined) setOwnDrawer(next)
            onDrawerOpenChange?.(next)
        },
        [drawerOpen, onDrawerOpenChange],
    )
    const closeDrawer = useCallback(() => setDrawer(false), [setDrawer])
    const drawerContext = useMemo(() => ({ close: closeDrawer, label: words.close }), [closeDrawer, words.close])
    // A change of route closes the drawer, however the app navigated.
    const routeSeen = useRef(route)
    useEffect(() => {
        if (routeSeen.current === route) return
        routeSeen.current = route
        if (drawer) setDrawer(false)
    }, [route, drawer, setDrawer])
    const [footCell, setFootCell] = useState<HTMLDivElement | null>(null)
    const wide = useMedia(WIDE, true)
    const [ownOpen, setOwnOpen] = useState<boolean | null>(null)
    const heldOpen = screenPanel === undefined ? panelOpen : screenHold?.open
    const open = heldOpen ?? ownOpen ?? wide
    const roomy = useMedia(ROOMY, true)
    const crowded = hasPanel && open && wide && !roomy
    const setOpen = (next: boolean) => {
        if (heldOpen === undefined) setOwnOpen(next)
        if (screenPanel === undefined) onPanelOpenChange?.(next)
        else panelTells.current.get(screenPanel)?.(next)
    }
    // A screen's panel, or the app's back again, starts as the shell starts a panel of its own.
    const [panelSeen, setPanelSeen] = useState(screenPanel)
    if (panelSeen !== screenPanel) {
        setPanelSeen(screenPanel)
        setOwnOpen(null)
    }
    // A panel opened over a narrow window closes when the window is widened to the column, and
    // is not carried back over the content when it narrows again.
    const [wasWide, setWasWide] = useState(wide)
    if (wasWide !== wide) {
        setWasWide(wide)
        if (heldOpen === undefined) setOwnOpen(null)
    }
    // With a foot the rail's foot sits in the frame's corner cell, level with it.
    const footed = foot !== undefined
    const commandRegistry = useCommandRegistry()
    const screenGroups = commandRegistry.groups
    const groups = useMemo(() => (palette === undefined ? [] : [...screenGroups, ...palette]), [palette, screenGroups])
    const lights = useTrafficLights(desktop)
    useDesktopFullscreen(desktop)
    const [shortcutRegistry] = useState(() => createShortcutRegistry())
    const [paletteIsOpen, paletteShown, setOwnPaletteOpen] = useOpened(paletteOpen, defaultPaletteOpen)
    const [shortcutsIsOpen, shortcutsShown, setOwnShortcutsOpen] = useOpened(shortcutsOpen, defaultShortcutsOpen)
    const held = {
        palette: paletteOpen !== undefined,
        isOpen: paletteIsOpen,
        onPaletteOpenChange,
        mayOpenPalette,
        shortcuts: shortcutsOpen !== undefined,
        onShortcutsOpenChange,
    }
    const latest = useRef(held)
    useEffect(() => {
        latest.current = held
    })
    // Opening asks `mayOpenPalette` with the layer on top, or else opens where nothing but a search's results stands over the page.
    const setPalette = useCallback(
        (next: boolean) => {
            if (next) {
                if (latest.current.isOpen) return
                if (!paletteMayOpen(shortcutRegistry, latest.current.mayOpenPalette)) return
            }
            if (!latest.current.palette) setOwnPaletteOpen(next)
            latest.current.onPaletteOpenChange?.(next)
        },
        [shortcutRegistry],
    )
    const openPalette = useCallback(() => setPalette(true), [setPalette])
    // The keys close an open palette and open a closed one.
    const togglePalette = useCallback(() => setPalette(!latest.current.isOpen), [setPalette])
    // After the first paint, as the menus load. Otherwise what is typed right after the first opening goes to the field below.
    const hasPalette = palette !== undefined
    useEffect(() => {
        if (hasPalette) loadPalette().catch(() => undefined)
    }, [hasPalette])
    const commands = palette !== undefined && paletteShown && (
        <Suspense fallback={null}>
            <CommandPalette
                open={paletteIsOpen}
                onOpenChange={setPalette}
                groups={groups}
                search={paletteSearch}
                filter={paletteFilter}
                foot={paletteFoot}
                width={paletteWidth}
                words={paletteWords}
            />
        </Suspense>
    )
    const setShortcuts = useCallback((next: boolean) => {
        if (!latest.current.shortcuts) setOwnShortcutsOpen(next)
        latest.current.onShortcutsOpenChange?.(next)
    }, [])
    const openShortcuts = useCallback(() => setShortcuts(true), [setShortcuts])
    const keys = shortcuts !== undefined && shortcutsShown && (
        <Suspense fallback={null}>
            <ShortcutsDialog open={shortcutsIsOpen} onOpenChange={setShortcuts} groups={shortcuts} words={shortcutsWords} />
        </Suspense>
    )
    useEffect(() => shortcutRegistry.listen(window), [shortcutRegistry])
    useEffect(() => {
        shortcutRegistry.surface('palette', paletteIsOpen)
        shortcutRegistry.surface('shortcuts', shortcutsIsOpen)
    }, [shortcutRegistry, paletteIsOpen, shortcutsIsOpen])
    const hasShortcuts = shortcuts !== undefined
    useEffect(() => {
        const own: KeyBinding[] = []
        if (hasPalette)
            own.push({
                id: 'palette',
                key: 'k',
                mod: true,
                alsoCtrl: true,
                inFields: true,
                inDialogs: true,
                label: words.openPalette,
                run: togglePalette,
            })
        if (hasShortcuts) own.push({ id: 'shortcuts', key: '?', label: words.openShortcuts, run: openShortcuts })
        shortcutRegistry.set('shell', own, { fallback: true })
    }, [shortcutRegistry, hasPalette, hasShortcuts, words.openPalette, words.openShortcuts, togglePalette, openShortcuts])
    const mobile = useIsMobile()
    // The rail's groups, handed up by the rail for the phone's tab bar.
    const [places, setPlaces] = useState<readonly RailGroup[]>([])
    const publishPlaces = useCallback((groups: readonly RailGroup[]) => setPlaces((now) => (samePlaces(now, groups) ? now : groups)), [])
    const tabbing = phoneNav === 'tabs' && mobile && !railNone && places.length > 0
    // The side panel's tabs, handed up for the strip, and the ids the strip and the panel share.
    const [stripTabs, setStripTabs] = useState<PanelTabs | null>(null)
    const stripBase = useId()
    const stripping = panelStrip && hasPanel && mobile && stripTabs !== null && stripTabs.tabs.length > 0
    const stripContext = useMemo<PanelStrip | undefined>(
        () =>
            panelStrip
                ? { publish: setStripTabs, shown: stripping, tabId: (id) => `${stripBase}-tab-${id}`, panelId: `${stripBase}-panel` }
                : undefined,
        [panelStrip, stripping, stripBase],
    )
    // A hidden rail opens as the drawer at every width.
    const drawerRef = useOverlay(drawer && !railNone && (mobile || railHidden), { onClose: closeDrawer })
    const panelRef = useOverlay(hasPanel && !wide && open, { onClose: () => setOpen(false), inert: false })
    const [main, setMain] = useState<HTMLElement | null>(null)
    const mainStop = useScrollStop(main)
    // The page's area, its head and its scroller, where its heading is looked for.
    const [page, setPage] = useState<HTMLElement | null>(null)
    // The headings shown as the route changes are read before the new page draws, so none is taken for the new one's.
    useEffect(watchInput, [])
    useKeepFocus()
    // So is what has the focus, so a part of the new page that takes it before the heading shows keeps it.
    const [moved, setMoved] = useState<[Key | undefined, HeadingMarks?, (Element | null)?]>([routeKey])
    if (moved[0] !== routeKey) setMoved([routeKey, headingMarks(page), focusedNow()])
    useEffect(() => {
        if (!page || !moved[1]) return undefined
        // The heading of the new page gets the focus, not the control nearest to the one that opened it.
        forgetFocus()
        return awaitHeading(page, moved[1], undefined, moved[2])
    }, [moved, page])

    const toggle = hasPanel && !stripping && (
        <button
            type="button"
            aria-label={open ? hidePanel : showPanel}
            aria-pressed={open}
            title={open ? hidePanel : showPanel}
            data-window-no-drag
            className={cn(
                'absolute top-[calc(env(safe-area-inset-top)+(var(--spacing-shell-top)-var(--density-control))/2)] right-[calc(env(safe-area-inset-right)+0.5rem)] z-dialog flex size-(--density-control) items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-hover hover:text-foreground focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid',
                open && 'text-foreground',
            )}
            onClick={() => setOpen(!open)}
        >
            <PanelRight className="size-4" aria-hidden />
        </button>
    )
    const drawn = drawer && !railNone && (
        <div ref={drawerRef} className={cn('fixed inset-0 z-drawer outline-none', !railHidden && 'md:hidden')}>
            <button type="button" aria-label={words.close} className="absolute inset-0 bg-scrim" onClick={closeDrawer} />
            <div
                data-overlay
                className="absolute inset-y-0 left-0 flex bg-sidebar pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] shadow-pop"
                onClick={(event) => {
                    if ((event.target as HTMLElement).closest('a')) closeDrawer()
                }}
            >
                <ShellDrawer value={drawerContext}>{rail}</ShellDrawer>
            </div>
        </div>
    )
    const topped = top !== undefined || topShown !== undefined
    const content = (
        <div className="flex min-w-0 flex-1 flex-col">
            {topped && (
                <header
                    data-window-drag={desktop === undefined ? undefined : ''}
                    className={cn(
                        'flex h-shell-top shrink-0 items-center gap-2 border-b border-border-strong bg-sidebar px-3 max-md:has-[[data-slot=top-bar-center]]:h-auto max-md:has-[[data-slot=top-bar-center]]:min-h-shell-top',
                        hasPanel && !(open && wide) && !stripping && 'pr-12',
                        // The room for the window's buttons is the rail's to leave where a rail shows, and
                        // the top bar's where none does or a collapsed rail or a strip is narrower than it.
                        // Beside a collapsed rail it also leaves room for the rail's button, and eases with the rail's width.
                        lights &&
                            'ps-(--spacing-traffic-lights) transition-[padding-inline-start] duration-base md:group-has-[[data-shell-rail]>aside]/shell:ps-3 md:group-has-[[data-shell-rail]>aside[data-collapsed]:not([data-under-lights])]/shell:ps-[max(0.75rem,calc(var(--spacing-traffic-lights)-3.5rem-1px))] md:group-has-[[data-shell-rail]>aside[data-collapsed][data-under-lights]]/shell:ps-[calc(var(--spacing-traffic-lights)-2.5rem-1px)] md:group-has-[[data-shell-rail]>aside[data-variant=strip]]/shell:ps-[max(0.75rem,calc(var(--spacing-traffic-lights)-4.5rem))]',
                    )}
                >
                    {!railNone && (
                        <button
                            type="button"
                            aria-label={words.menu}
                            title={words.menu}
                            aria-expanded={drawer}
                            className={cn(
                                // As the rail's sidebar button: the hover's ground and ink, and the button's own focus look.
                                'flex size-(--density-control) items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-hover hover:text-foreground focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid max-md:size-finger max-md:focus-visible:outline-offset-focus-inset',
                                !railHidden && 'md:hidden',
                            )}
                            onClick={() => setDrawer(true)}
                        >
                            <Menu className="size-4" aria-hidden />
                        </button>
                    )}
                    {/* A screen's `ShellTop` draws into this box, in place of `top`, while it is mounted. */}
                    <div ref={setTopTarget} className="contents" />
                    {topShown === undefined && <ShellTrail value={trailShown}>{top}</ShellTrail>}
                </header>
            )}
            {banner !== undefined && banner !== null && banner !== false && <div className="shrink-0">{banner}</div>}
            <div ref={setPage} className="flex min-h-0 flex-1 flex-col">
                {/* A screen's `ShellHead` draws into this box, held above the scroller, while it is mounted. */}
                <div
                    ref={setHeadTarget}
                    className="@container scroller-thin shrink-0 overflow-hidden border-border empty:hidden has-[>[data-shell-head-rule]]:border-b"
                />
                <main
                    className={cn('@container relative scroller-thin min-h-0 flex-1 overflow-y-auto', SCROLL_STOP)}
                    ref={setMain}
                    tabIndex={mainStop}
                >
                    <Fragment key={contentKey}>
                        <ErrorBoundary resetKey={routeKey} onError={onPageError} inset words={errorWords}>
                            {children}
                        </ErrorBoundary>
                    </Fragment>
                </main>
            </div>
        </div>
    )
    const panels = (
        <>
            {hasPanel && wide && (
                // The column eases between none and the panel's own width; the panel inside keeps its width throughout.
                <div
                    inert={!open}
                    aria-hidden={!open || undefined}
                    className={cn(
                        'grid min-h-0 transition-[grid-template-columns] duration-base ease-motion',
                        open ? 'grid-cols-[1fr]' : 'grid-cols-[0fr]',
                    )}
                >
                    <div className="flex min-w-0 overflow-hidden">
                        {/* A screen's `ShellPanel` draws into this box, in place of `panel`, while it is mounted. */}
                        <div ref={setPanelTarget} className="flex w-max">
                            {screenPanel === undefined && <ShellPanelToggle value>{panel}</ShellPanelToggle>}
                        </div>
                    </div>
                </div>
            )}
            {hasPanel && !wide && (
                <div
                    ref={panelRef}
                    inert={!open}
                    aria-hidden={!open || undefined}
                    className={cn(
                        'fixed inset-0 z-drawer outline-none',
                        // The sheet rises from the strip, which stays in reach under it.
                        stripping &&
                            (tabbing
                                ? 'bottom-[calc(2*var(--spacing-shell-tabs)+1px+env(safe-area-inset-bottom))] overflow-hidden'
                                : 'bottom-[calc(var(--spacing-shell-tabs)+env(safe-area-inset-bottom))] overflow-hidden'),
                        !open && 'pointer-events-none',
                    )}
                >
                    <button
                        type="button"
                        aria-label={hidePanel}
                        tabIndex={open ? undefined : -1}
                        className={cn('absolute inset-0 bg-scrim transition-opacity duration-base', open ? 'opacity-100' : 'opacity-0')}
                        onClick={() => setOpen(false)}
                    />
                    <div
                        ref={setPanelTarget}
                        data-overlay
                        className={cn(
                            'absolute flex bg-sidebar pr-[env(safe-area-inset-right)] shadow-pop transition-transform duration-base ease-motion',
                            stripping
                                ? 'inset-x-0 top-[calc(env(safe-area-inset-top)+var(--spacing-shell-top))] bottom-0 overflow-hidden rounded-t-surface pl-[env(safe-area-inset-left)]'
                                : 'inset-y-0 right-0 max-w-[calc(100vw-3rem)] pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] [&>*]:max-w-full',
                            !open && 'shadow-none',
                            open ? 'translate-0' : stripping ? 'translate-y-full' : 'translate-x-full',
                        )}
                    >
                        {screenPanel === undefined && <ShellPanelToggle value>{panel}</ShellPanelToggle>}
                    </div>
                </div>
            )}
        </>
    )

    const pressTab = (id: string) => {
        if (stripTabs === null) return
        if (open && id === stripTabs.active) {
            setOpen(false)
            return
        }
        if (id !== stripTabs.active) stripTabs.choose(id)
        if (!open) setOpen(true)
    }
    const tabStrip = stripping && stripTabs !== null && stripContext && (
        <PanelTabStrip
            {...stripTabs}
            {...stripContext}
            open={open}
            label={words.panelTabs}
            onPress={pressTab}
            className="col-span-full row-start-4"
        />
    )
    const placeTabs = tabbing && (
        // The bar reaches down through the frame's inset under the home indicator, and pads itself above it.
        <RailTabs
            groups={places}
            count={phoneTabs}
            label={words.places}
            className="col-span-full row-start-5 -mb-[env(safe-area-inset-bottom)]"
        />
    )

    // A press anywhere in the frame is handed to the window when it lands in the top strip.
    const frame = { style: trafficLightsStyle(desktop), onMouseDown: windowPressHandler(desktop) }
    const provide = (node: ReactNode) => (
        <ShortcutRegistry value={shortcutRegistry}>
            <ShellPalette value={palette === undefined ? undefined : openPalette}>
                <ShellPaletteOpen value={palette !== undefined && paletteIsOpen}>
                    <ShellShortcuts value={shortcuts === undefined ? undefined : openShortcuts}>
                        <ShellDesktop value={desktop}>
                            <ShellRailAsk value={askRail}>
                                <ShellRailMode value={railMode ?? (crowded ? 'collapsed' : undefined)}>
                                    <ShellScroller value={main}>
                                        <ShellPanelStrip value={stripContext}>
                                            <ShellPlaces value={phoneNav === 'tabs' ? publishPlaces : undefined}>
                                                <ShellPanelSlot value={panelSlot}>
                                                    <ShellTopSlot value={topSlot}>
                                                        <ShellHeadSlot value={headSlot}>
                                                            <ShellTrailAsk value={stateTrail}>
                                                                <CommandRegistry value={commandRegistry.registry}>{node}</CommandRegistry>
                                                            </ShellTrailAsk>
                                                        </ShellHeadSlot>
                                                    </ShellTopSlot>
                                                </ShellPanelSlot>
                                            </ShellPlaces>
                                        </ShellPanelStrip>
                                    </ShellScroller>
                                </ShellRailMode>
                            </ShellRailAsk>
                        </ShellDesktop>
                    </ShellShortcuts>
                </ShellPaletteOpen>
                {commands}
                {keys}
            </ShellPalette>
        </ShortcutRegistry>
    )

    // One tree with a foot or without, so a foot shown on some pages never remounts the page. The
    // rail's column is as wide as the rail, so the foot cell under the bottom strip follows the
    // rail's width as it is dragged or collapsed; the cell hides while the rail has no foot in it.
    // With no foot there is no foot row: the rail keeps its foot and stands on the bottom strip, or
    // on the window's bottom edge beside the content.
    return provide(
        <div
            {...frame}
            className="group/shell relative grid h-svh min-h-0 grid-cols-[auto_minmax(0,1fr)] grid-rows-[minmax(0,1fr)_auto_auto_auto_auto] overflow-hidden bg-background pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] text-foreground"
        >
            {toggle}
            {!railHidden && (
                <div data-shell-rail className="col-start-1 row-start-1 hidden min-h-0 md:flex">
                    <ShellTopBar value={topped}>
                        <ShellFootCell value={footed ? footCell : null}>{rail}</ShellFootCell>
                    </ShellTopBar>
                </div>
            )}
            {drawn}
            <div className="col-start-2 row-start-1 flex min-h-0 min-w-0">
                {content}
                {panels}
            </div>
            {bottom !== undefined && <div className="col-span-full row-start-2 min-w-0">{bottom}</div>}
            {footed && <div ref={setFootCell} className="peer col-start-1 row-start-3 hidden w-0 min-w-full md:flex md:empty:hidden" />}
            {/* The foot's room; the status line in it draws the strip. */}
            {footed && <footer className="col-start-2 row-start-3 flex min-w-0 shrink-0 peer-empty:col-span-full">{foot}</footer>}
            {tabStrip}
            {placeTabs}
        </div>,
    )
}

/** How a phone shows the app's places: only the drawer, or also a tab bar of the first places. */
export type PhoneNav = 'drawer' | 'tabs'

export interface ShellWords {
    menu: string
    close: string
    showPanel: string
    hidePanel: string
    /** The name of the strip with the panel's tabs on a phone. */
    panelTabs: string
    /** What ⌘K or Ctrl+K does, in the list of the shortcuts dialog. */
    openPalette: string
    /** What `?` does, in the list of the shortcuts dialog. */
    openShortcuts: string
    /** The name of the tab bar of places on a phone. */
    places: string
}

/** The parts of the shell that a screen inside a `Shell` can open. */
export interface ShellControls {
    /** Opens the command palette, if `mayOpenPalette` allows it, as for its keys. Undefined where the shell has no palette. */
    openPalette: (() => void) | undefined
    /** Opens the keyboard shortcuts dialog. Undefined where the shell has none. */
    openShortcuts: (() => void) | undefined
}

/**
 * The controls of the shell around a screen. A button or a command of the screen can open the command
 * palette and the keyboard shortcuts with them. Outside a `Shell`, both are undefined.
 */
export function useShell(): ShellControls {
    const openPalette = useContext(ShellPalette)
    const openShortcuts = useContext(ShellShortcuts)
    return useMemo(() => ({ openPalette, openShortcuts }), [openPalette, openShortcuts])
}

/**
 * A dialog of the shell's, open as `held` says or else as the shell keeps it, and whether it is
 * drawn: from its first opening on, so it can close with its own animation.
 */
function useOpened(held: boolean | undefined, initial: boolean) {
    const [own, setOwn] = useState(initial)
    const open = held ?? own
    const [shown, setShown] = useState(initial)
    if (open && !shown) setShown(true)
    return [open, shown, setOwn] as const
}

/** A box one screen at a time fills: who has claimed it (the latest mounted drawn) and the element it is drawn into. */
function useSlot(): [ShellSlot, (target: HTMLDivElement | null) => void] {
    const [claims, setClaims] = useState<readonly string[]>([])
    const claim = useCallback((id: string) => {
        setClaims((now) => [...now.filter((one) => one !== id), id])
        return () => setClaims((now) => now.filter((one) => one !== id))
    }, [])
    const [target, setTarget] = useState<HTMLDivElement | null>(null)
    const shown = claims.at(-1)
    return [useMemo(() => ({ target, shown, claim }), [target, shown, claim]), setTarget]
}

/** A layout effect in the browser, so an asked rail is drawn before the page paints; a plain one on a server. */
const useBeforePaint = typeof document === 'undefined' ? useEffect : useLayoutEffect

/**
 * Shows only the icons of the shell's rail (`collapsed`) or hides the rail (`hidden`) while the calling
 * screen is mounted. Use it for a work page with its own list and detail panes. Undefined makes no request.
 * When the screen unmounts, the rail has the state from the app again. The latest screen has priority over
 * an earlier one and over `railMode` of `Shell`. Outside a `Shell`, this hook does nothing.
 */
export function useRailMode(mode: RailMode | undefined): void {
    const ask = useContext(ShellRailAsk)
    const id = useId()
    useBeforePaint(() => {
        if (ask === undefined || mode === undefined) return
        return ask(id, mode)
    }, [ask, id, mode])
}

/** The `lg` breakpoint, from which the panel is a column rather than a sheet. */
const WIDE = '(min-width: 64rem)'

/** The `xl` breakpoint, from which the rail stays open beside an open panel. */
const ROOMY = '(min-width: 80rem)'

export interface PageProps {
    children: ReactNode
    className?: string
}

/**
 * The padding around the content of a page, which is the page inset of the density. The inset is the wide
 * one where the shell's content (or the window, outside a shell) is 40rem or wider. Below that, it is the
 * inset for a phone.
 */
export function Page({ children, className }: PageProps) {
    return (
        <div className={cn('flex flex-col gap-(--density-page-gap) px-(--density-page-inset) pt-(--density-page-top) pb-10', className)}>
            {children}
        </div>
    )
}

export interface ShellTopProps {
    /** The content of the top bar, such as a `TopBar` with the trail and actions of the screen. */
    children: ReactNode
}

/**
 * Puts a screen's own top bar in the shell, in place of `top` of `Shell`, while the screen is mounted. The
 * screen thus keeps its head together with its state, such as a trail with the name of the shown record. It
 * does not have to move the head up to the place that makes the shell. If several screens have one, the
 * latest one shows. `top` returns when none is mounted. Outside a `Shell`, it shows nothing.
 */
export function ShellTop({ children }: ShellTopProps) {
    const slot = useContext(ShellTopSlot)
    const claim = slot?.claim
    const id = useId()
    useBeforePaint(() => claim?.(id), [claim, id])
    return slot?.target && slot.shown === id ? createPortal(children, slot.target) : null
}

export interface ShellPanelProps {
    /** The side panel of the screen: a `SidePanel` with its detail. */
    children: ReactNode
    /** Whether the panel is open, when the screen controls it with `onOpenChange`. */
    open?: boolean
    /**
     * Whether the panel starts open when there is no `open`. Without both, the shell controls it as its own
     * panel: open on a wide window, closed on a narrow one.
     */
    defaultOpen?: boolean
    /** Called when the panel's toggle, a press beside its sheet, Escape or a tab of the strip opens or closes it. */
    onOpenChange?: (open: boolean) => void
    /** The words of the panel's toggle. They name what is in the panel, in place of the shell's words. */
    words?: Partial<ShellPanelWords>
}

export interface ShellPanelWords {
    /** The name of the toggle while the panel is closed. */
    show: string
    /** The name of the toggle while the panel is open, and of the press area beside its sheet. */
    hide: string
}

/**
 * Gives the side panel of a screen to the shell while the screen is mounted, as `ShellTop` does for the top
 * bar. It replaces `panel` of `Shell`. The screen thus keeps its detail together with its state.
 *
 * The shell shows the panel as its right column on a wide window, and as its sheet on a narrow one. It has
 * the toggle in the corner of the window (with its name from `words`) and the strip of `panelStrip`.
 *
 * With `open` and `onOpenChange`, the screen controls whether the panel shows. A list can then open it for
 * the selected row, and the screen can close it when the row goes. `defaultOpen` sets only the state at the
 * start. Without these, the shell controls it, and it is open on a wide window.
 *
 * If several screens have a panel, the latest one shows. `panel` returns when none is mounted. Outside a
 * `Shell`, it shows nothing.
 */
export function ShellPanel({ children, open, defaultOpen, onOpenChange, words: given }: ShellPanelProps) {
    const slot = useContext(ShellPanelSlot)
    const words = useWords(SHELL_PANEL_PART, given)
    const [own, setOwn] = useState(defaultOpen)
    const held = open ?? own
    const tell = useRef((next: boolean) => onOpenChange?.(next))
    useEffect(() => {
        tell.current = (next) => {
            if (open === undefined && own !== undefined) setOwn(next)
            onOpenChange?.(next)
        }
    })
    const answer = useCallback((next: boolean) => tell.current(next), [])
    const claim = slot?.claim
    const hold = slot?.hold
    const id = useId()
    useBeforePaint(() => claim?.(id), [claim, id])
    useBeforePaint(
        () => hold?.(id, { open: held, show: words.show, hide: words.hide }, answer),
        [hold, id, held, words.show, words.hide, answer],
    )
    return slot?.target && slot.shown === id ? createPortal(<ShellPanelToggle value>{children}</ShellPanelToggle>, slot.target) : null
}

export interface ShellHeadProps {
    /** The head of the screen, such as its `PageHeader` and the tabs under it. */
    children: ReactNode
    /**
     * Whether the head is in the inset of the page above a line (the default), aligned with a `Page` under
     * it. With false, it goes from edge to edge without a line, for a head that draws its own edges.
     */
    inset?: boolean
}

/**
 * Keeps the head of a screen above the scroll area of the shell while the screen is mounted. Its title, its
 * actions and its tabs thus stay in view while the content under them scrolls. The content is still the
 * only scroll area of the shell.
 *
 * The head is in the inset of the page above a line. It ends at the right edge of the content, and keeps
 * the space of the scroll bar. If several screens have a head, the latest one shows. Outside a `Shell`, the
 * head shows in its own place.
 */
export function ShellHead({ children, inset = true }: ShellHeadProps) {
    const slot = useContext(ShellHeadSlot)
    const claim = slot?.claim
    const id = useId()
    useBeforePaint(() => claim?.(id), [claim, id])
    // In the shell the rule is the box's, so it runs on under the scroll bar's room.
    const head = inset ? (
        <div
            data-shell-head-rule
            className={cn(
                'flex flex-col gap-(--density-page-gap) px-(--density-page-inset) pt-(--density-page-top) pb-(--density-page-gap)',
                slot === undefined && 'border-b border-border',
            )}
        >
            {children}
        </div>
    ) : (
        children
    )
    if (slot === undefined) return <>{head}</>
    return slot.target && slot.shown === id ? createPortal(head, slot.target) : null
}

export { useShellTrail, type ShellTrailOptions } from './shell-context'

'use client'

import { ChevronLeft, ChevronRight, Ellipsis, X, type LucideIcon } from 'lucide-react'
import {
    createContext,
    Fragment,
    useCallback,
    useContext,
    useEffect,
    useId,
    useLayoutEffect,
    useRef,
    useState,
    type ComponentPropsWithRef,
    type KeyboardEvent,
    type MouseEvent,
    type ReactElement,
    type ReactNode,
    type RefObject,
} from 'react'
import { createPortal } from 'react-dom'

import { useWords } from '../lib/words'
import { cn } from '../lib/cn'
import { hasTrafficLights, useTrafficLights } from '../lib/desktop'
import { usePanelSize } from '../hooks/use-panel-size'
import { DragPartsContext } from './drag-parts'
import {
    RailCollapsed,
    RailStripFoot,
    ShellDesktop,
    ShellDrawer,
    ShellFootCell,
    ShellPlaces,
    ShellRailMode,
    ShellTopBar,
} from './shell-context'
import { SidebarButton } from './SidebarButton'
import { HEAD_BUTTON } from './SidebarButton.shared'
import { ResizeHandle } from './ResizeHandle'
import { Count } from './Count'
import { Dot } from './Dot'
import { GroupLabel } from './GroupLabel'
import { Link, type LinkProps } from './Link'
import { RowMenuItems } from './row-menu'
import { Button } from './ui/button'
import { ContextMenu, ContextMenuContent, ContextMenuTrigger } from './ui/context-menu'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from './ui/dropdown-menu'
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover'
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip'
import type { DataAction } from './DataTable'
import type { DragData } from './DragDrop'
import { RAIL_PART, RAIL_SIZE, placeShown, railShows, railTabs, railViewAfter, unfoldReached } from './Rail.shared'

export { RAIL_MESSAGES, RAIL_PART, RAIL_SIZE, RAIL_WORDS, railShows, railViewAfter, unfoldReached } from './Rail.shared'

/**
 * The settings of an entry on which a person can drop things from the page, such as a track on a
 * playlist. They are the things that the entry takes, and the action for a dropped thing. The entry
 * takes drops inside a `RailDrops` that the app draws around the shell. That is the drag area that
 * the page's parts share with the rail.
 */
export interface RailDrop {
    accepts: (drag: DragData) => boolean
    onDrop: (drag: DragData) => void
}

/** One place in the rail. */
export interface RailEntry {
    id: string
    label: string
    /**
     * A second line under the label in the expanded rail that tells what is at the place, such as
     * "Every run, newest first" under Runs. The tooltip of the collapsed rail shows it after the
     * label. `placeCommands` gives it to the palette as the row's hint.
     */
    description?: string
    /** The entry's icon. Entries without an icon are text, with their labels aligned at the row's start. */
    icon?: LucideIcon
    /**
     * The icon of a parent in place of `icon` while its entries are unfolded, such as an open
     * folder. With it, the parent has no chevron, because its icon shows whether it is folded. If
     * the parent has its own page, the icon is the button that folds it. A collapsed rail and a
     * strip always show `icon`.
     */
    openIcon?: LucideIcon
    /** The address of the entry. A parent can have none, and its row then folds and unfolds its entries. */
    href?: string
    /**
     * Makes the entry a button and not a place. It has the look and tooltip of an entry, is pressed
     * (`aria-pressed`) while `active`, and does not change the address. An example is the ribbon of
     * an editor that changes the column beside it. Give it in place of `href`. `placeCommands` runs
     * it.
     *
     * While it is pressed, only its icon has the accent. It never has the light tint of the shown
     * place, so that a button and a place can both be on. In a `ribbon`, the pressed button has the
     * light tint and the place has none.
     */
    onSelect?: () => void
    active?: boolean
    /** The number of waiting items, such as unread messages. It is at the row's end, or over the icon in a collapsed rail or a strip. */
    count?: number
    /**
     * How the count looks over the icon, in a collapsed rail and a strip. `quiet`, the default, is a gray badge, for a
     * total and for things that wait. `critical` is for something wrong that a person must look at, such as open alerts.
     */
    countTone?: 'quiet' | 'critical'
    /**
     * A short reading of the place at the end of its row, such as `75%` or `315 KB/s`. The app writes it as text. An
     * entry that has a count shows the count. A collapsed rail and a strip leave the value out.
     */
    value?: string
    /** There is something new without a number. A small dot shows in the place of a count. If there is a count, the count shows. */
    unread?: boolean
    /** The color of a dot that replaces the icon, for a label or a tag. It is a CSS color, such as a token. */
    dot?: string
    /** More words, beside the label, with which the palette finds the place through `placeCommands`. They never show. */
    keywords?: readonly string[]
    /**
     * The entries under this one, only one level deep. In an expanded rail, the row folds them
     * under it with a chevron at its end. In a collapsed rail or a strip, the entry opens them in a
     * small flyout.
     */
    entries?: RailEntry[]
    /** Lets a person drop things from the page on the entry's row, inside a `RailDrops`. */
    drop?: RailDrop
}

/** A group of entries with a title. Put a group without a title at the top. */
export interface RailGroup {
    id: string
    title?: string
    /**
     * The look of the title. `caps` is small, in upper case and with wide spacing, for the app's
     * sections. `sentence` shows it as written, at the size of an entry's label. Use it for a list
     * of the app's own things, such as pinned items or projects. In a collapsed rail, both are a
     * line.
     */
    titleStyle?: 'caps' | 'sentence'
    entries: RailEntry[]
    /**
     * Lets the reader change the order of the group's entries inside a `RailDrops`, such as
     * dashboards or playlists. A person drags an entry's row to another place, and a finger must
     * first hold it for a moment. Alt (Option) with the up and down arrow keys moves the entry with
     * the focus by one place. The callback gets the old and the new place of the entry in
     * `entries`. The rail always draws the given order.
     */
    onReorder?: (from: number, to: number) => void
}

/**
 * Content of the expanded rail in place of its places, such as a music library's tree of artists
 * and albums. A row above it goes back to the places.
 */
export interface RailBody {
    /** The content of the body. The rail scrolls it between the search and the foot. */
    content: ReactNode
    /** A heading under the row that goes back to the places. It names the content of the body. */
    title?: string
    /** Content above the body that does not scroll with it, such as the search field for a tree. */
    search?: ReactNode
    /**
     * Where the places are while the body shows. With `behind`, the default, a row at the top shows
     * the places in place of the body. With `above`, the places are above the body and both show at
     * once, for an app with a few places.
     */
    places?: 'behind' | 'above'
}

/** The content of the expanded rail between its head and its foot: its places, or its `body`. */
export type RailView = 'places' | 'body'

/** Whether a rail has a body and whether it is collapsed. The two decide what it shows. */
export interface RailState {
    body: boolean
    collapsed: boolean
}

/**
 * The words of the rail. `unread` names the dot of an entry that has something new and no count.
 * `places` is the row above a body that goes back to the places.
 */
export interface RailWords {
    collapse: string
    expand: string
    resize: string
    unread: string
    places: string
    /** The button at an entry's end that opens its menu. The entry's label is part of its name. */
    actions: (item: string) => string
}

/** The expanded rail's width in pixels: at the start, and the minimum and maximum for a drag of its edge. */
export interface RailSize {
    default: number
    /** At the start in a desktop window that has the system's buttons over the rail. */
    desktop: number
    min: number
    max: number
}

export interface RailProps {
    /** The mark of the workspace or the app, in the tile at the top of a strip. A `nav` rail does not show it. */
    mark?: ReactNode
    /** The app's name, in the head of the expanded rail. In a strip, it is the name of the workspace's tile. */
    name: string
    /**
     * The address of the app's home. The name in the expanded rail, and the tile of a strip (with
     * or without labels), are links to it.
     */
    markHref?: string
    groups: RailGroup[]
    /** `nav` is the app's navigation, expanded or collapsed. `strip` is a narrow column of icons with labels, as in a team chat. */
    variant?: 'nav' | 'strip'
    /**
     * Whether a strip shows each entry's short label under its icon. Without labels, the strip has
     * the size of the collapsed rail, and each entry is only its icon with its name in a tooltip.
     * The strip keeps its foot, and its tile stays a link home. It still does not collapse or
     * resize. A `nav` rail ignores this prop.
     */
    labels?: boolean
    /** Whether the rail shows only its icons. The app controls it with `onCollapsedChange`. */
    collapsed?: boolean
    /** Called when a person collapses or expands the rail. Without it, the rail has no button for that. */
    onCollapsedChange?: (collapsed: boolean) => void
    /** The content of the rail's foot cell, usually the account control. In a strip, it is the items one above the other at its foot. */
    foot?: ReactNode
    /** The expanded width in pixels, when the app controls it with `onSizeChange`. */
    size?: number
    onSizeChange?: (size: number) => void
    /** Whether a person can drag the edge of the expanded rail to resize it, and that of a collapsed rail to expand it. */
    resizable?: boolean
    /** The minimum width for a drag of the edge. The default is `RAIL_SIZE.min`. */
    minSize?: number
    /** The maximum width for a drag of the edge. The default is `RAIL_SIZE.max`. */
    maxSize?: number
    /**
     * The expanded width that the rail starts at. A double click on the edge returns to it. The default is
     * `RAIL_SIZE.default`, or `RAIL_SIZE.desktop` in a desktop window with `trafficLights`.
     */
    defaultSize?: number
    words?: Partial<RailWords>
    /** The ids of the unfolded parents, when the app controls them with `onExpandedChange`. */
    expanded?: string[]
    /** Called when a parent folds or unfolds, by the reader or because the active entry reaches it. */
    onExpandedChange?: (expanded: string[]) => void
    /** The parents that are unfolded at the start, together with those that are or contain the active entry. */
    defaultExpanded?: string[]
    /** The parent whose flyout is open at the start in a collapsed rail or a strip. */
    defaultFlyout?: string
    /**
     * Content of the expanded rail in place of `groups`, such as a music library's tree of artists
     * and albums with its search. A row above it goes back to the places. The groups are still the
     * app's places: the collapsed rail shows their icons, and the palette lists them.
     */
    body?: RailBody
    /** Whether the expanded rail shows its places or its `body`, when the app controls it with `onViewChange`. */
    view?: RailView
    onViewChange?: (view: RailView) => void
    /**
     * How the expanded rail marks the shown place. `bar` is a thin accent bar at the entry's start
     * over a light tint. `wash` is only the tint, with four round corners, for a list of the app's
     * own things.
     */
    activeStyle?: 'bar' | 'wash'
    /**
     * Makes the rail an editor's ribbon. It is a strip, usually without labels. Its buttons
     * (`onSelect` with `active`), such as Pages, Search and Tags, change a sidebar beside it. It
     * can also have one or two places, such as Home.
     *
     * In a ribbon, the buttons show the selection. An active button has the light tint, and in the
     * expanded rail also the bar, that otherwise mark the shown place. No place has a mark, and no
     * parent that contains the shown place. Thus with the sidebar folded, nothing has a mark. The
     * shown place keeps `aria-current="page"`, which a screen reader reads differently from the
     * `aria-pressed` of a button. Do not use it for a rail of places, or for one with only one or
     * two buttons beside its places.
     */
    ribbon?: boolean
    /**
     * The items of an entry's menu in the expanded rail (rename, move, delete). A more button at
     * the entry's end opens it. The button shows while the pointer is on the entry or the entry has
     * the keyboard focus. A right-click on the entry also opens the menu. The button is a separate
     * tab stop after the entry, with a name from `words.actions`. An entry for which this returns
     * nothing has no menu.
     */
    actions?: (entry: RailEntry) => DataAction[] | undefined
}

/**
 * The app's left navigation. It has a head with the sidebar button and the app's name, the
 * groups, and a foot cell. The foot cell aligns with the foot strip of the shell. In a shell with a
 * `foot`, the foot cell is in the shell's foot row, as wide as the rail. It is level with the
 * status line, under a `bottom` strip if there is one. In a shell without a `foot`, it is at the
 * rail's own foot.
 *
 * In the expanded rail, an entry is its icon and its label. If it has a `description`, that is on a
 * quieter line under the label. The active entry has a thin accent bar on its left edge over a
 * light tint.
 *
 * The sidebar button is first in the head. It collapses and expands the rail, and it is at the same
 * place in both states. Mod+B presses it, also while the user types in an input. An app's own
 * binding for these keys wins, and an editor of rich text keeps them. The tooltip shows the name of
 * the button and its keys. A rail without `onCollapsedChange` has no button. A `nav` rail shows no
 * mark.
 *
 * The collapsed rail shows only icons. The entry's label names each link and shows in a tooltip at
 * its right. A line divides the groups, and only the sidebar button is in the head.
 *
 * A `strip` is the narrow column at the far left of a team chat, beside the chat's own list of
 * channels. Each entry is an icon with its short label under it, and the icon of the active one has
 * a light tint. A count or an unread dot is at the icon's upper corner, away from the icon and from
 * the column's edge. The mark, if there is one, is the workspace's tile at the top.
 *
 * `foot` puts its items at the bottom of the strip, such as an add button and the account. An
 * `AccountMenu` there has its compact look, which is only the avatar on a tile of the strip's size.
 * A strip does not collapse or resize.
 *
 * With `labels={false}`, the strip has the size of the collapsed rail. Use it as an icon strip
 * beside the app's own sidebar. Its tile has the size of the head's tile, 32. Each entry is the
 * icon tile of the collapsed rail, with its label in the tooltip. The line between the groups and
 * the flyout of a parent are also those of the collapsed rail. The tile stays the link home, and
 * the foot items stay at the bottom.
 *
 * A person can drag the right edge of the expanded rail to resize it, and a double click on the
 * edge resets the width. Without `size`, the rail keeps its own width and starts at `defaultSize`.
 * With `size` and `onSizeChange`, the app controls the width. `resizable={false}` keeps it fixed.
 *
 * With `onCollapsedChange`, a drag of the collapsed rail's edge outward expands the rail under the
 * pointer and keeps the width at the release. Enter, Space or the right arrow key on the edge also
 * expands it.
 *
 * `markHref` makes the name of the expanded rail, and the tile of a strip, a link to the app's home.
 *
 * In the shell's drawer on a narrow window, the rail is always expanded, also when the app gives
 * `collapsed`. Its edge does not show. Its head has the name, and a button at the end that closes the
 * drawer.
 * Below `md`, its rows have the height of a touch target (`--spacing-finger`). On a desktop, they
 * have the row height of the density.
 *
 * An entry with `entries` is a parent. In the expanded rail, a chevron at the row's end folds and
 * unfolds its entries. They are indented under it and align with its label. If a parent has no
 * `href`, a press anywhere on its row folds it. The right and left arrow keys unfold and fold it.
 *
 * In a collapsed rail or a strip, a parent opens its entries in a small flyout beside it.
 * `defaultFlyout` names one that is open at the start.
 *
 * A parent that is or contains the active entry starts unfolded. Its label looks different when it
 * contains the active entry, and it has the accent itself while it is folded. If the active entry
 * later moves to a parent or into it, that parent also unfolds. The cause can be a link, the
 * palette or the address. The other parents do not change.
 *
 * The rail keeps which parents are unfolded, from `defaultExpanded`. With `expanded` and
 * `onExpandedChange`, the app controls them, and the callback also runs for a parent that the
 * active entry reaches.
 *
 * The link of each entry, and that of the mark, is a `Link`, which the app's `LinkProvider` draws.
 * Thus an app sets its router's link once at its root.
 *
 * An entry with `onSelect` in place of `href` is a button, such as an editor's toggle that shows a
 * column beside the rail. While it is `active`, it is pressed and only its icon has the accent,
 * beside the mark of the shown place. Use `ribbon` for an editor's strip of such buttons (Pages,
 * Search, Tags) with one or two places (Home). The buttons then show the selection: the active one
 * has the light tint, and no place has a mark. Thus with the column folded, nothing has a mark.
 *
 * A screen in a `Shell` can narrow the rail to its icons while the screen is shown (`useRailMode`,
 * or the shell's `railMode`). The rail is then collapsed, whatever the app gives. The reader can
 * still expand it with its button and its edge, until the request changes. The app's own `collapsed`
 * does not change.
 *
 * In a `Shell` with `desktop`, the rail's head is part of the window's title strip and drags the
 * window. With `trafficLights`, the sidebar button is just after the window's buttons in both
 * states, and the name is after it. The icons of the rail are centered under the window's buttons,
 * collapsed or not. The button of a collapsed rail is then beside the rail, over the start of the
 * top bar, which leaves room for it. In a shell without a top bar, the button and the name are in a
 * row just below the head in both states. A strip is narrower than the window's buttons, and its
 * edge does not show between them.
 *
 * With a `body`, the expanded rail shows the app's own content in place of its groups. An example
 * is a music library's tree of artists and albums. It keeps its head, width, edge and foot. A row
 * at the top ("All places", `words.places`) shows the places. The body's `title` is under that row,
 * and its `search` stays above the content while the content scrolls.
 *
 * While the places show, the choice of a place brings the body back. A new body also shows
 * immediately, for example when a person reaches a page with a body again.
 *
 * With `places: 'above'`, the places are above the body and both show at once, with no row between
 * them. Use it for an app with a few places beside one tree.
 *
 * A collapsed rail shows the icons of the places, because a body has no icon form, and shows the
 * body when it expands. The body stays mounted while the places or the icons show. Thus it comes
 * back unchanged, with the open levels of a tree and its scroll position. The shell's drawer shows
 * the body, because the rail is expanded there.
 *
 * Without `view`, the rail keeps the view itself. With `view` and `onViewChange`, the app controls
 * it. A strip shows no body.
 *
 * Inside a `RailDrops`, the reader can change the order of a group with `onReorder`. A person drags
 * an entry's row to another place in its group, and the other rows move aside. A press that does
 * not move still follows the link. Alt (Option) with the up and down arrow keys moves the entry
 * with the focus by one place, and the entry keeps the focus. A rail outside a `RailDrops` never
 * loads the drag engine.
 */
export function Rail({
    mark,
    name,
    markHref,
    groups,
    variant = 'nav',
    labels = true,
    collapsed: kept = false,
    onCollapsedChange,
    foot,
    size,
    onSizeChange,
    resizable = true,
    minSize = RAIL_SIZE.min,
    maxSize = RAIL_SIZE.max,
    defaultSize,
    words: given,
    expanded,
    onExpandedChange,
    defaultExpanded = [],
    defaultFlyout,
    body,
    view,
    onViewChange,
    activeStyle = 'bar',
    ribbon = false,
    actions,
}: RailProps) {
    const aside = useRef<HTMLElement>(null)
    // A shell drawing the places as a phone's tab bar is handed them.
    const publishPlaces = useContext(ShellPlaces)
    useEffect(() => publishPlaces?.(groups), [publishPlaces, groups])
    const footCell = useContext(ShellFootCell)
    const desktop = useContext(ShellDesktop)
    const topped = useContext(ShellTopBar)
    const drawer = useContext(ShellDrawer)
    // A screen narrowing the rail through the shell holds it in place of the app, until the reader widens it.
    const narrowed = useContext(ShellRailMode) === 'collapsed' && drawer === undefined
    const [widened, setWidened] = useState(false)
    const [narrowedBefore, setNarrowedBefore] = useState(narrowed)
    if (narrowedBefore !== narrowed) {
        setNarrowedBefore(narrowed)
        setWidened(false)
    }
    const folded = narrowed ? !widened : kept && drawer === undefined
    // While the width eases the rail holds still what it drew expanded, its edge passing over it.
    const moving = useEasing(aside, folded)
    const collapsed = folded && !moving
    const setCollapsed = (next: boolean) => {
        if (narrowed) setWidened(!next)
        else onCollapsedChange?.(next)
    }
    const collapsible = narrowed || onCollapsedChange !== undefined
    const state = { body: body !== undefined, collapsed }
    const [ownView, setOwnView] = useState<RailView>('body')
    const [stateBefore, setStateBefore] = useState(state)
    if (stateBefore.body !== state.body || stateBefore.collapsed !== state.collapsed) {
        setStateBefore(state)
        setOwnView(railViewAfter(ownView, stateBefore, state))
    }
    const shows = railShows(state, view ?? ownView)
    const places = useRef<HTMLDivElement>(null)
    const settle = useShownInView(places, groups)
    const backPressed = useRef(false)
    const setView = (next: RailView) => {
        backPressed.current = next === 'places'
        if (view === undefined) setOwnView(next)
        onViewChange?.(next)
    }
    // The back row goes as it is pressed, so the focus moves to the place shown, or else the first.
    useEffect(() => {
        const list = places.current
        if (!backPressed.current || list === null) return
        backPressed.current = false
        const target = list.querySelector<HTMLElement>('[aria-current="page"]') ?? list.querySelector<HTMLElement>('a, button')
        target?.focus()
    })
    const words = useWords(RAIL_PART, given)
    const rows: RailRowsValue = {
        wash: activeStyle === 'wash',
        ribbon,
        menu: (entry) => menuOf(actions, entry),
        actionsWord: words.actions,
    }
    const above = body?.places === 'above'
    // Places above a body show with it whenever the rail is expanded.
    const both = above && shows !== 'icons'
    // Kept while the places or the icons show, so the body comes back as it was left.
    const bodyView = body !== undefined && (
        <div data-rail-body="" hidden={shows !== 'body' && !both} className="flex min-h-0 flex-1 flex-col">
            <div className="flex shrink-0 flex-col px-2 pb-2">
                {!above && (
                    <button type="button" className={rowClass('idle', 'none', false, rows.wash)} onClick={() => setView('places')}>
                        <ChevronLeft className="size-4 shrink-0" aria-hidden />
                        <span className="truncate">{words.places}</span>
                    </button>
                )}
                {body.title !== undefined && (
                    <GroupLabel as="h2" className="truncate px-2 pt-4 pb-1.5">
                        {body.title}
                    </GroupLabel>
                )}
                {body.search !== undefined && <div className="pt-1">{body.search}</div>}
            </div>
            {/* Positioned, so a tall list inside counts in this box's overflow and not in the shell's. */}
            <div className="relative min-h-0 flex-1 overflow-y-auto px-2 pb-3">{body.content}</div>
        </div>
    )
    const lights = useTrafficLights(desktop)
    // The window's buttons and the sidebar button come before the name. The same in full screen, so that the page keeps its width.
    const rest =
        defaultSize ??
        Math.min(maxSize, hasTrafficLights({ trafficLights: desktop?.trafficLights }) ? RAIL_SIZE.desktop : RAIL_SIZE.default)
    const drag = desktop === undefined ? undefined : ''
    const SortGroup = useContext(DragPartsContext).railGroup
    const unread = words.unread
    const reached = groups
        .flatMap((group) => group.entries)
        .filter(reachedParent)
        .map((entry) => entry.id)
    const [ownOpen, setOwnOpen] = useState<string[]>(() => [...new Set([...defaultExpanded, ...reached])])
    const unfolded = expanded ?? ownOpen
    const fold = (id: string, next: boolean) => {
        settle()
        const rest = unfolded.filter((other) => other !== id)
        const list = next ? [...rest, id] : rest
        if (expanded === undefined) setOwnOpen(list)
        onExpandedChange?.(list)
    }
    // A parent the shown place moves to or into unfolds, however the place was reached; the rest stay as the reader left them.
    const reachedKey = reached.join('\n')
    const [reachedBefore, setReachedBefore] = useState(reachedKey)
    const [toReport, setToReport] = useState<string[] | null>(null)
    if (reachedKey !== reachedBefore) {
        setReachedBefore(reachedKey)
        const next = unfoldReached(unfolded, reachedBefore === '' ? [] : reachedBefore.split('\n'), reached)
        if (next !== unfolded) {
            if (expanded === undefined) setOwnOpen(next)
            if (onExpandedChange !== undefined) setToReport(next)
        }
    }
    useEffect(() => {
        if (toReport === null) return
        setToReport(null)
        onExpandedChange?.(toReport)
    }, [toReport, onExpandedChange])
    const held = usePanelSize({
        size,
        onSizeChange,
        rest,
        fallback: rest,
        min: minSize,
        max: maxSize,
    })
    if (variant === 'strip')
        return (
            <RailRows value={rows}>
                <Strip
                    mark={mark}
                    name={name}
                    markHref={markHref}
                    groups={groups}
                    labels={labels}
                    foot={foot}
                    unread={unread}
                    flyout={defaultFlyout}
                    drag={drag}
                    lights={lights}
                />
            </RailRows>
        )
    const toggles = collapsible && drawer === undefined
    // What a rail that collapses under the window's buttons holds stands centered under them in both states.
    const under = lights && toggles
    // With no top bar to stand on beside the collapsed rail, the button has a row of its own under the head, in both states.
    const ownRow = under && !topped
    // Without the button, and with no window's buttons, the name is level with the entries' icons.
    const level = !toggles && !lights && 'ps-2'
    const title = 'truncate text-title font-semibold tracking-tight'
    const named = !collapsed && (
        <>
            {/* The button's room: it is drawn over the head, in the place that it keeps. */}
            {toggles && <span aria-hidden className="size-8 shrink-0" />}
            {markHref === undefined ? (
                <span className={cn(title, level)}>{name}</span>
            ) : (
                renderLink(
                    { id: 'home', label: name, href: markHref },
                    <span className={title}>{name}</span>,
                    cn('flex min-w-0 items-center rounded-md pe-1.5', level, FOCUS),
                )
            )}
        </>
    )
    const footPad = under && (folded ? 'px-3' : 'ps-3')
    return (
        <RailCollapsed value={narrowed ? folded : undefined}>
            <RailRows value={rows}>
                <aside
                    ref={aside}
                    data-collapsed={folded || undefined}
                    data-under-lights={under || undefined}
                    style={folded ? undefined : { width: held.style }}
                    className={cn(
                        'relative flex h-full shrink-0 flex-col border-r border-border-strong bg-sidebar text-sidebar-foreground transition-[width] duration-base',
                        folded && (under ? UNDER_WIDTH : COLLAPSED_WIDTH),
                    )}
                >
                    {/* One button for both states, outside the box that clips while the width eases: it keeps its place and the focus. */}
                    {toggles && (
                        <SidebarButton
                            open={!folded}
                            onOpenChange={(open) => setCollapsed(!open)}
                            label={folded ? words.expand : words.collapse}
                            className={cn(
                                // over the rail's edge, which a collapsed rail has under the button's start
                                'absolute z-20',
                                ownRow
                                    ? 'start-6 top-[calc(var(--spacing-shell-top)+0.25rem)]'
                                    : 'top-[calc((var(--spacing-shell-top)-2rem)/2)]',
                                !ownRow && (lights ? 'start-(--spacing-traffic-lights)' : 'start-3'),
                            )}
                        />
                    )}
                    {/* The window's buttons stand across the edge of a rail as narrow as this. */}
                    {lights && !under && folded && <span aria-hidden className="absolute top-0 -right-px h-shell-top w-px bg-sidebar" />}
                    <div className={cn('flex min-h-0 flex-1 flex-col', moving && 'overflow-x-clip')}>
                        <div
                            className="flex min-h-0 flex-1 flex-col"
                            style={
                                moving
                                    ? { width: `calc(${typeof held.style === 'number' ? `${String(held.style)}px` : held.style} - 1px)` }
                                    : undefined
                            }
                        >
                            <div
                                data-window-drag={drag}
                                className={cn(
                                    'flex h-shell-top shrink-0 items-center gap-2 px-3',
                                    lights && 'ps-(--spacing-traffic-lights)',
                                )}
                            >
                                {!ownRow && named}
                                {drawer !== undefined && (
                                    <button
                                        type="button"
                                        aria-label={drawer.label}
                                        title={drawer.label}
                                        className={cn(HEAD_BUTTON, 'ms-auto')}
                                        onClick={drawer.close}
                                    >
                                        <X className="size-4" aria-hidden />
                                    </button>
                                )}
                            </div>
                            {ownRow && <div className="flex h-10 shrink-0 items-center gap-2 ps-6 pe-3">{named}</div>}
                            {!above && bodyView}
                            <div
                                ref={places}
                                data-rail-places=""
                                hidden={shows === 'body' && !both}
                                className={cn(
                                    'overflow-y-auto',
                                    under && (collapsed ? 'mx-3' : 'ms-3'),
                                    collapsed && STRIP_SCROLL,
                                    both ? 'max-h-1/2 shrink-0 pb-1' : 'min-h-0 flex-1 pb-3',
                                )}
                                // A place chosen while a body waits brings the body back, as the page that holds it is reached again.
                                onClick={
                                    body === undefined
                                        ? undefined
                                        : (event) => {
                                              if ((event.target as HTMLElement).closest('a') !== null) setView('body')
                                          }
                                }
                            >
                                {groups.map((group, index) => (
                                    <nav key={group.id} aria-label={group.title ?? name} className={groupClass(group, index)}>
                                        {group.title !== undefined &&
                                            (collapsed ? (
                                                <GroupRule />
                                            ) : group.titleStyle === 'sentence' ? (
                                                <p className="truncate px-3 pt-4 pb-1.5 text-label text-muted-foreground">{group.title}</p>
                                            ) : (
                                                <GroupLabel className="px-2 pt-4 pb-1.5">{group.title}</GroupLabel>
                                            ))}
                                        <SortGroup group={group}>
                                            {group.entries.map((entry) =>
                                                entry.entries !== undefined && entry.entries.length > 0 ? (
                                                    collapsed ? (
                                                        <RailFlyout
                                                            key={entry.id}
                                                            entry={entry}
                                                            unread={unread}
                                                            defaultOpen={defaultFlyout === entry.id}
                                                        />
                                                    ) : (
                                                        <RailParent
                                                            key={entry.id}
                                                            entry={entry}
                                                            open={unfolded.includes(entry.id)}
                                                            onOpen={(next) => fold(entry.id, next)}
                                                            unread={unread}
                                                        />
                                                    )
                                                ) : (
                                                    <RailLink key={entry.id} entry={entry} collapsed={collapsed} unread={unread} />
                                                ),
                                            )}
                                        </SortGroup>
                                    </nav>
                                ))}
                            </div>
                            {above && bodyView}
                            {foot !== undefined && footCell === null && (
                                <div className={cn('flex h-shell-foot shrink-0 items-stretch border-t border-border-strong', footPad)}>
                                    {foot}
                                </div>
                            )}
                        </div>
                    </div>
                </aside>
                {/* The corner cell is the foot strip's start, so it stands on the foot's ground. */}
                {foot !== undefined &&
                    footCell !== null &&
                    createPortal(
                        <div
                            className={cn(
                                'flex h-shell-foot w-full items-stretch border-t border-r border-t-page-foot-line border-r-border-strong bg-page-foot-ground text-sidebar-foreground',
                                footPad,
                            )}
                        >
                            {foot}
                        </div>,
                        footCell,
                    )}
                {resizable && held.changeable && (!collapsed || collapsible) && (
                    // One handle through the change, so a drag that expands a collapsed rail goes on sizing it.
                    <ResizeHandle
                        target={aside}
                        size={held.size}
                        onSize={held.set}
                        onReset={held.reset}
                        min={minSize}
                        max={maxSize}
                        label={collapsed ? words.expand : words.resize}
                        onExpand={collapsed ? () => setCollapsed(false) : undefined}
                    />
                )}
            </RailRows>
        </RailCollapsed>
    )
}

/**
 * Whether the rail's width is easing to what `folded` asks. False at once where nothing eases:
 * with motion reduced, while the rail is hidden, and on the server.
 */
function useEasing(rail: RefObject<HTMLElement | null>, folded: boolean): boolean {
    const [before, setBefore] = useState(folded)
    const [moving, setMoving] = useState(false)
    if (before !== folded) {
        setBefore(folded)
        setMoving(true)
    }
    useLayoutEffect(() => {
        if (!moving) return
        const easing = (rail.current?.getAnimations() ?? []).filter((animation) => animation.playState !== 'finished')
        if (easing.length === 0) {
            setMoving(false)
            return
        }
        let current = true
        void Promise.allSettled(easing.map((animation) => animation.finished)).then(() => {
            if (current) setMoving(false)
        })
        return () => {
            current = false
        }
    }, [rail, moving, folded])
    return moving
}

/** An entry's link, holding `children`. */
const renderLink = (entry: RailEntry, children: ReactNode, className: string) => (
    <Droppable entry={entry}>
        {entry.onSelect !== undefined && entry.href === undefined ? (
            <button type="button" onClick={entry.onSelect} aria-pressed={entry.active === true} className={className}>
                {children}
            </button>
        ) : (
            <Link href={entry.href} className={className} aria-current={entry.active ? 'page' : undefined}>
                {children}
            </Link>
        )}
    </Droppable>
)

/** An entry's row, as a drop target when it has a `drop` and stands inside a `RailDrops`. */
function Droppable({ entry, children }: { entry: RailEntry; children: ReactElement }) {
    const Row = useContext(DragPartsContext).railRow
    if (entry.drop === undefined || Row === undefined) return children
    return (
        <Row label={entry.label} drop={entry.drop}>
            {children}
        </Row>
    )
}

/**
 * What every row reads: whether the place shown wears the wash alone, whether the rail is a ribbon
 * (its presses marked, its places not), each entry's menu, and the menu button's name.
 */
interface RailRowsValue {
    wash: boolean
    ribbon: boolean
    menu: (entry: RailEntry) => DataAction[] | undefined
    actionsWord: (item: string) => string
}

const RailRows = createContext<RailRowsValue>({ wash: false, ribbon: false, menu: () => undefined, actionsWord: (item) => item })

/** An entry's menu items, or undefined where the app gives it none, or only separators. */
function menuOf(actions: RailProps['actions'], entry: RailEntry): DataAction[] | undefined {
    const items = actions?.(entry)
    return items === undefined || items.every((item) => 'separator' in item) ? undefined : items
}

/** The collapsed rail's width, its icons' column and its 1px edge; a strip without labels is as wide. */
const COLLAPSED_WIDTH = 'w-[calc(3.5rem+1px)]'

/** Under a window's buttons a collapsed rail is as wide as they are, 12 more at each side of its icons. */
const UNDER_WIDTH = 'w-[calc(3.5rem+1.5rem+1px)]'

/**
 * A narrow column's scrolling, collapsed or a strip: no scroll bar to take its width, never sideways,
 * its edges faded where more waits above or below, and an entry reached by keyboard brought clear of the fade.
 */
const STRIP_SCROLL = 'no-scrollbar overflow-x-hidden scroll-fade-y scroll-py-10'

/** A group's column; one without a title at the top keeps room above its first entry for the entry's focus look. */
const groupClass = (group: RailGroup, index: number) => cn('flex flex-col gap-1 px-2', index === 0 && group.title === undefined && 'pt-1')

/** A collapsed rail's rule in a group title's place, centered in the title's line. */
function GroupRule() {
    return (
        <div className="flex items-center px-2 pt-4 pb-1.5" aria-hidden>
            <span className="flex h-(--text-xs--line-height) w-full items-center">
                <span className="h-px w-full bg-border-strong" />
            </span>
        </div>
    )
}

/** The button's own focus look (`ui/button`), which every control of the rail wears: a ring outline 2 off, on keyboard focus. */
const FOCUS =
    'outline-none focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid'

/** Covers the rail's edge along its head, where the window's buttons straddle it, in the rail's own ground. */
const UNDRAWN_EDGE = 'relative after:absolute after:inset-y-0 after:-right-px after:w-px after:bg-sidebar'

/**
 * How an entry is marked: `current` the place shown (the accent wash), `pressed` a press that is on
 * (the accent on its icon alone, so it never reads as a second place), `idle` neither. In a ribbon
 * a press that is on is marked `current` and a place never is.
 */
type EntryLook = 'current' | 'pressed' | 'idle'

function lookOf(entry: RailEntry, ribbon: boolean): EntryLook {
    if (entry.active !== true) return 'idle'
    const press = entry.onSelect !== undefined && entry.href === undefined
    if (ribbon) return press ? 'current' : 'idle'
    return press ? 'pressed' : 'current'
}

/** Whether a parent is marked for the place shown it is or holds: never in a ribbon, where the presses alone are marked. */
const parentMarked = (entry: RailEntry, ribbon: boolean) => !ribbon && (entry.active === true || holdsActive(entry))

/** A pressed entry's icon: the accent on the mark alone. */
const PRESSED_MARK = 'text-sidebar-primary'

/** Whether one of a parent's entries is the active one. */
function holdsActive(entry: RailEntry): boolean {
    return entry.entries?.some((child) => child.active === true) === true
}

/** Whether a parent is the place shown or holds it. */
function reachedParent(entry: RailEntry): boolean {
    return entry.entries !== undefined && entry.entries.length > 0 && (entry.active === true || holdsActive(entry))
}

/** What tells the place shown from each other place: the ids of its group, its parent and itself. Not for a press that is on. */
function shownPath(groups: RailGroup[]): string | undefined {
    const place = (entry: RailEntry) => entry.active === true && (entry.href !== undefined || entry.onSelect === undefined)
    for (const group of groups)
        for (const entry of group.entries) {
            const child = entry.entries?.find(place)
            if (child !== undefined) return [group.id, entry.id, child.id].join('\n')
            if (place(entry)) return [group.id, entry.id].join('\n')
        }
    return undefined
}

/** Scrolls `list` as little as possible to show `row`, clear of the list's fades. A row in view does not move. */
function bringIntoView(list: HTMLElement, row: HTMLElement) {
    const view = list.getBoundingClientRect()
    const own = row.getBoundingClientRect()
    if (own.top >= view.top && own.bottom <= view.bottom) return
    const clear = Math.min(view.height * 0.12, 40)
    list.scrollTop += own.top < view.top ? own.top - view.top - clear : own.bottom - view.bottom + clear
}

/**
 * Brings the place shown into view in `list` each time that it changes, and when the rail is first drawn. A
 * place in a folded parent brings the parent, and then the place if the app unfolds the parent for it.
 * After that the list stays where a person scrolls it. Call the function that this returns when a person
 * folds a parent, so that nothing moves under the pointer.
 */
function useShownInView(list: RefObject<HTMLElement | null>, groups: RailGroup[]): () => void {
    const place = shownPath(groups)
    const sought = useRef<{ place?: string; still: 'place' | 'unfolding' | 'done' }>({ still: 'done' })
    useLayoutEffect(() => {
        if (sought.current.place !== place) sought.current = { place, still: place === undefined ? 'done' : 'place' }
        const at = list.current
        // places that are hidden for a body wait until they show
        if (sought.current.still === 'done' || at === null || at.clientHeight === 0) return
        const row = at.querySelector<HTMLElement>('[aria-current="page"]')
        const parent = row ?? at.querySelector<HTMLElement>('[data-rail-holds]')
        if (parent !== null && (row !== null || sought.current.still === 'place')) bringIntoView(at, parent)
        sought.current.still = row === null ? 'unfolding' : 'done'
    })
    return useCallback(() => {
        sought.current.still = 'done'
    }, [])
}

/** The dot of an entry with something new and no count, ringed in the rail's ground so it reads as cut out. */
function UnreadDot({ label, className }: { label: string; className?: string }) {
    return (
        <span role="img" aria-label={label} className={cn('size-2 shrink-0 rounded-full bg-foreground ring-2 ring-sidebar', className)} />
    )
}

/** The name of an entry drawn as its icon: its label and what is at its corner, where `Count` stops at 99. */
function iconName(entry: RailEntry, unread: string): string {
    if (entry.count !== undefined && entry.count > 0) return `${entry.label} ${entry.count > 99 ? '99+' : String(entry.count)}`
    return entry.unread === true ? `${entry.label} ${unread}` : entry.label
}

/** An entry's mark: its color dot, its icon, or, where a mark must stand and it has neither, its initial. */
function EntryMark({ entry, initial = false, className = 'size-4' }: { entry: RailEntry; initial?: boolean; className?: string }) {
    if (entry.dot !== undefined)
        return (
            <span className={cn('flex shrink-0 items-center justify-center', className)} aria-hidden>
                <Dot color={entry.dot} />
            </span>
        )
    const Icon = entry.icon
    if (Icon !== undefined) return <Icon className={cn('shrink-0', className)} aria-hidden />
    if (!initial) return null
    return (
        <span className={cn('flex shrink-0 items-center justify-center text-xs font-semibold', className)} aria-hidden>
            {[...entry.label][0]}
        </span>
    )
}

/** An entry's words in an expanded row: its label, and its description on a quieter line under it. */
function EntryText({ entry, active = false, className }: { entry: RailEntry; active?: boolean; className?: string }) {
    if (entry.description === undefined) return <span className={cn('truncate', className)}>{entry.label}</span>
    return (
        <span className={cn('flex min-w-0 flex-col', className)}>
            <span className="truncate">{entry.label}</span>
            <span
                className={cn('text-help text-pretty break-words', active ? 'text-sidebar-accent-foreground/75' : 'text-muted-foreground')}
            >
                {entry.description}
            </span>
        </span>
    )
}

/**
 * An expanded row's contents: the entry's mark, its words, and what waits at its end. `icon` draws
 * another icon in the mark's place (a parent's open icon), or with `null` keeps the mark's room empty
 * for a button drawn over it. With a `menu`, the words fade and the end hides under the more button.
 */
function RowFace({
    entry,
    active,
    unread,
    end = true,
    icon,
    menu = false,
}: {
    entry: RailEntry
    active: boolean
    unread: string
    end?: boolean
    icon?: LucideIcon | null
    menu?: boolean
}) {
    const { ribbon } = useContext(RailRows)
    const described = entry.description !== undefined
    const mark = cn('size-4', described && 'mt-0.75', lookOf(entry, ribbon) === 'pressed' && PRESSED_MARK)
    return (
        <>
            {icon === null ? (
                <span className={cn('shrink-0', mark)} aria-hidden />
            ) : (
                <EntryMark entry={icon === undefined ? entry : { ...entry, icon }} className={mark} />
            )}
            <EntryText entry={entry} active={active} className={cn(menu && cn('flex-1', MENU_FADE))} />
            {end && <RowEnd entry={entry} unread={unread} menu={menu} />}
        </>
    )
}

/** An expanded row's words fade out at their end while its more button shows (`--rail-menu` is 1 then, set by the row's menu). */
const MENU_FADE =
    '[mask-image:linear-gradient(to_right,black_calc(100%-var(--rail-menu,0)*32px),transparent_calc(100%-var(--rail-menu,0)*20px))]'

/** A row's count or dot, hidden under the more button while it shows. */
const MENU_HIDES = 'opacity-[calc(1-var(--rail-menu,0))]'

/**
 * An expanded row with the app's menu: a more button at its end (before a chevron, with `chevron`),
 * drawn while the row is pointed at, holds keyboard focus or its menu is open (`--rail-menu` is 1
 * then, so the row's words fade and its count hides under the button), and a Tab stop either way;
 * and the same menu on a right-click anywhere on the row. Without items, the row alone.
 */
function WithMenu({
    entry,
    items,
    chevron = false,
    children,
}: {
    entry: RailEntry
    items: DataAction[] | undefined
    chevron?: boolean
    children: ReactNode
}) {
    const { actionsWord } = useContext(RailRows)
    if (items === undefined) return children
    return (
        <ContextMenu>
            <ContextMenuTrigger
                render={
                    <div
                        data-rail-menu=""
                        className="relative flex flex-col [&:is(:hover,[data-popup-open],:has(:focus-visible),:has([data-popup-open]))]:[--rail-menu:1]"
                    />
                }
            >
                {children}
                <DropdownMenu>
                    <DropdownMenuTrigger
                        render={
                            <Button
                                variant="ghost"
                                size="xs"
                                square
                                aria-label={actionsWord(entry.label)}
                                className={cn(
                                    'absolute text-muted-foreground opacity-[var(--rail-menu,0)] hover:text-foreground',
                                    chevron ? 'right-8' : 'right-1',
                                    entry.description === undefined ? 'inset-y-0 my-auto' : 'top-2',
                                )}
                            />
                        }
                    >
                        <Ellipsis aria-hidden />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                        <RowMenuItems actions={items} kind="dropdown" />
                    </DropdownMenuContent>
                </DropdownMenu>
            </ContextMenuTrigger>
            <ContextMenuContent className="w-48">
                <RowMenuItems actions={items} kind="context" />
            </ContextMenuContent>
        </ContextMenu>
    )
}

/** A collapsed rail's tooltip for an entry, the library's own, beside it: its label, then its description, quieter. */
function Tip({ entry }: { entry: RailEntry }) {
    return (
        <TooltipContent side="right" sideOffset={8}>
            <span>
                {entry.label}
                {entry.description !== undefined && <span className="text-background/70"> {entry.description}</span>}
            </span>
        </TooltipContent>
    )
}

/** What stands at an icon's corner: the entry's count, or else its unread dot, placed by `dot`. */
function Corner({ entry, unread, dot = 'top-1 right-1' }: { entry: RailEntry; unread: string; dot?: string }) {
    return entry.count !== undefined && entry.count > 0 ? (
        <Count
            value={entry.count}
            size="sm"
            shape="round"
            tone={entry.countTone ?? 'quiet'}
            // The own gray of the quiet tone is almost the ground of the rail.
            className={cn(
                'absolute -top-1 -right-1.5 ring-2 ring-sidebar',
                entry.countTone !== 'critical' && 'bg-muted-foreground font-semibold text-sidebar',
            )}
        />
    ) : (
        entry.unread === true && <UnreadDot label={unread} className={cn('absolute', dot)} />
    )
}

/** A collapsed rail's icon entry: a square tile, washed while its place is shown, its icon in the accent while pressed. */
function iconClass(look: EntryLook | boolean, extra?: string): string {
    const shown = look === true ? 'current' : look === false ? 'idle' : look
    return cn(
        'relative mx-auto flex h-(--density-row) w-9 items-center justify-center rounded-md',
        FOCUS,
        shown === 'current'
            ? 'bg-sidebar-accent text-sidebar-accent-foreground'
            : shown === 'pressed'
              ? cn(PRESSED_MARK, 'hover:bg-hover', extra)
              : cn('text-muted-foreground hover:bg-hover hover:text-foreground', extra),
    )
}

/**
 * An expanded row's look: `active` wears the accent bar over a wash, `holding` sets a parent's label
 * apart. A `described` row grows to hold the description under its label, its icon level with the label.
 */
function rowClass(
    state: 'active' | 'pressed' | 'holding' | 'idle',
    inset: 'none' | 'icon' | 'text' = 'none',
    described = false,
    wash = false,
): string {
    return cn(
        'flex w-full gap-3 border-l-2 pr-3 text-left text-sm',
        wash ? 'rounded-md' : 'rounded-l-sm rounded-r-md',
        FOCUS,
        described ? 'min-h-(--density-row) items-start py-1.5 max-md:min-h-finger' : 'h-(--density-row) items-center max-md:h-finger',
        inset === 'none' ? 'pl-2.5' : inset === 'icon' ? 'pl-9.5' : 'pl-5.5',
        state === 'active'
            ? cn(wash ? 'border-transparent' : 'border-sidebar-primary', 'bg-sidebar-accent font-medium text-sidebar-accent-foreground')
            : state === 'holding' || state === 'pressed'
              ? 'border-transparent font-medium text-foreground hover:bg-hover'
              : 'border-transparent text-muted-foreground hover:bg-hover hover:text-foreground',
    )
}

/** An entry's expanded row state from its look. */
function lookState(entry: RailEntry, ribbon: boolean): 'active' | 'pressed' | 'idle' {
    const look = lookOf(entry, ribbon)
    return look === 'current' ? 'active' : look
}

/** What is at an expanded row's end: its count, its value, or its unread dot; with a `menu`, hidden while the more button shows. */
function RowEnd({ entry, unread, menu = false }: { entry: RailEntry; unread: string; menu?: boolean }) {
    const described = entry.description !== undefined
    if (entry.count !== undefined && entry.count > 0)
        return (
            <span className={cn('ml-auto text-xs font-semibold text-foreground tabular-nums', described && 'mt-px', menu && MENU_HIDES)}>
                {entry.count}
            </span>
        )
    if (entry.value !== undefined && entry.value !== '')
        return (
            <span
                className={cn(
                    'ml-auto shrink-0 text-xs font-normal text-muted-foreground tabular-nums',
                    described && 'mt-px',
                    menu && MENU_HIDES,
                )}
            >
                {entry.value}
            </span>
        )
    if (entry.unread === true)
        return <UnreadDot label={unread} className={cn('ml-auto ring-0', described && 'mt-1.75', menu && MENU_HIDES)} />
    return null
}

/**
 * A parent in the expanded rail: its row with the chevron at its end, and its entries folded under
 * it. With an `openIcon` there is no chevron: the icon turns to the open one while unfolded, and on
 * a parent with a page of its own the icon is the button that folds it.
 */
function RailParent({ entry, open, onOpen, unread }: { entry: RailEntry; open: boolean; onOpen: (open: boolean) => void; unread: string }) {
    const id = useId()
    const control = useRef<HTMLButtonElement>(null)
    const { wash, ribbon, menu } = useContext(RailRows)
    const holds = !ribbon && holdsActive(entry)
    const state = (!ribbon && entry.active === true) || (holds && !open) ? 'active' : holds ? 'holding' : 'idle'
    const marked = entry.icon !== undefined || entry.dot !== undefined
    const described = entry.description !== undefined
    const opens = entry.openIcon !== undefined
    const icon = opens && open ? entry.openIcon : undefined
    const items = menu(entry)
    const chevron = (
        <ChevronRight className={cn('size-4 shrink-0 text-muted-foreground transition-transform', open && 'rotate-90')} aria-hidden />
    )
    const keys = (event: KeyboardEvent<HTMLDivElement>) => {
        const inside = (event.target as HTMLElement).closest('[data-rail-children]') !== null
        if (event.key === 'ArrowRight' && !inside && !open) {
            event.preventDefault()
            onOpen(true)
        } else if (event.key === 'ArrowLeft' && (open || inside)) {
            event.preventDefault()
            onOpen(false)
            if (inside) control.current?.focus()
        }
    }
    const toggle = (event: MouseEvent) => {
        event.preventDefault()
        onOpen(!open)
    }
    const fold = {
        ref: control,
        type: 'button' as const,
        'aria-label': entry.label,
        'aria-expanded': open,
        'aria-controls': id,
        onClick: toggle,
    }
    return (
        <div data-rail-holds={(!open && holdsActive(entry)) || undefined} className="flex flex-col gap-1" onKeyDown={keys}>
            <WithMenu entry={entry} items={items} chevron={!opens}>
                {entry.href === undefined ? (
                    <button
                        ref={control}
                        type="button"
                        aria-expanded={open}
                        aria-controls={id}
                        className={rowClass(state, 'none', described, wash)}
                        onClick={toggle}
                    >
                        <RowFace
                            entry={entry}
                            active={state === 'active'}
                            unread={unread}
                            end={opens}
                            icon={icon}
                            menu={items !== undefined}
                        />
                        {!opens && (
                            <span className={cn('ml-auto flex items-center gap-2', described && 'mt-0.75')}>
                                <RowEnd entry={entry} unread={unread} menu={items !== undefined} />
                                {chevron}
                            </span>
                        )}
                    </button>
                ) : opens ? (
                    <div className="relative">
                        {renderLink(
                            entry,
                            <RowFace entry={entry} active={state === 'active'} unread={unread} icon={null} menu={items !== undefined} />,
                            rowClass(state, 'none', described, wash),
                        )}
                        {/* The icon folds the parent, standing over the room the link keeps for it. */}
                        <button
                            {...fold}
                            className={cn(
                                'absolute left-1.5 flex size-7 items-center justify-center rounded-md hover:bg-hover hover:text-foreground',
                                FOCUS,
                                described ? 'top-1' : 'inset-y-0 my-auto',
                                state === 'active'
                                    ? 'text-sidebar-accent-foreground'
                                    : state === 'holding'
                                      ? 'text-foreground'
                                      : 'text-muted-foreground',
                            )}
                        >
                            <EntryMark entry={icon === undefined ? entry : { ...entry, icon }} />
                        </button>
                    </div>
                ) : (
                    <div className="relative">
                        {renderLink(
                            entry,
                            <RowFace entry={entry} active={state === 'active'} unread={unread} menu={items !== undefined} />,
                            cn(rowClass(state, 'none', described, wash), 'pr-9'),
                        )}
                        <button
                            {...fold}
                            className={cn(
                                'absolute right-1 flex size-7 items-center justify-center rounded-md hover:bg-hover',
                                FOCUS,
                                described ? 'top-1' : 'inset-y-0 my-auto',
                            )}
                        >
                            {chevron}
                        </button>
                    </div>
                )}
            </WithMenu>
            <div id={id} role="group" aria-label={entry.label} data-rail-children="" hidden={!open} className="flex flex-col gap-1">
                {open &&
                    (entry.entries ?? []).map((child) => {
                        const childItems = menu(child)
                        return (
                            <WithMenu key={child.id} entry={child} items={childItems}>
                                {renderLink(
                                    child,
                                    <RowFace
                                        entry={child}
                                        active={lookOf(child, ribbon) === 'current'}
                                        unread={unread}
                                        menu={childItems !== undefined}
                                    />,
                                    rowClass(lookState(child, ribbon), marked ? 'icon' : 'text', child.description !== undefined, wash),
                                )}
                            </WithMenu>
                        )
                    })}
            </div>
        </div>
    )
}

/** A parent's entries in a small flyout beside it, as a collapsed rail and a strip open them; a link chosen there closes it. */
function Flyout({
    entry,
    trigger,
    unread,
    defaultOpen,
    sideOffset,
}: {
    entry: RailEntry
    trigger: (props: ComponentPropsWithRef<'button'>) => ReactElement
    unread: string
    defaultOpen: boolean
    sideOffset: number
}) {
    const [open, setOpen] = useState(defaultOpen)
    const { wash, ribbon } = useContext(RailRows)
    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger render={(props) => trigger(props as ComponentPropsWithRef<'button'>)} />
            <PopoverContent
                side="right"
                align="start"
                sideOffset={sideOffset}
                aria-label={entry.label}
                initialFocus={(type) => type === 'keyboard'}
                className="w-auto min-w-44 gap-1 p-1"
                onClick={(event) => {
                    if ((event.target as HTMLElement).closest('a') !== null) setOpen(false)
                }}
            >
                <GroupLabel className="px-2.5 pt-1 pb-0.5">{entry.label}</GroupLabel>
                {(entry.entries ?? []).map((child) => (
                    <Fragment key={child.id}>
                        {renderLink(
                            child,
                            <RowFace entry={child} active={lookOf(child, ribbon) === 'current'} unread={unread} />,
                            rowClass(lookState(child, ribbon), 'none', child.description !== undefined, wash),
                        )}
                    </Fragment>
                ))}
            </PopoverContent>
        </Popover>
    )
}

/** A parent in the collapsed rail: its icon opens its entries in a flyout, and its tooltip names it. */
function RailFlyout({ entry, unread, defaultOpen }: { entry: RailEntry; unread: string; defaultOpen: boolean }) {
    const { ribbon } = useContext(RailRows)
    return (
        <Flyout
            entry={entry}
            unread={unread}
            defaultOpen={defaultOpen}
            sideOffset={12}
            trigger={(props) => (
                <Tooltip>
                    <TooltipTrigger
                        render={
                            <button
                                {...props}
                                type="button"
                                data-rail-holds={reachedParent(entry) || undefined}
                                aria-label={iconName(entry, unread)}
                                className={iconClass(parentMarked(entry, ribbon), 'data-popup-open:bg-hover')}
                            />
                        }
                    >
                        <EntryMark entry={entry} initial />
                        <Corner entry={entry} unread={unread} />
                    </TooltipTrigger>
                    <Tip entry={entry} />
                </Tooltip>
            )}
        />
    )
}

function Strip({
    mark,
    name,
    markHref,
    groups,
    labels,
    foot,
    unread,
    flyout,
    drag,
    lights,
}: {
    mark?: ReactNode
    name: string
    markHref?: string
    groups: RailGroup[]
    labels: boolean
    foot?: ReactNode
    unread: string
    flyout?: string
    drag?: string
    lights: boolean
}) {
    const { ribbon } = useContext(RailRows)
    const places = useRef<HTMLDivElement>(null)
    useShownInView(places, groups)
    const face = mark !== undefined && (
        <span
            title={name}
            className={cn('flex items-center justify-center rounded-md bg-primary text-primary-foreground', labels ? 'size-9' : 'size-8')}
        >
            {mark}
        </span>
    )
    const tile =
        face !== false && markHref !== undefined
            ? renderLink({ id: 'home', label: name, href: markHref }, face, cn('rounded-md', FOCUS))
            : face
    return (
        <aside
            data-variant="strip"
            className={cn(
                'flex h-full shrink-0 flex-col border-r border-border-strong bg-sidebar text-sidebar-foreground [--avatar-ring:var(--color-sidebar)]',
                labels ? 'w-18' : COLLAPSED_WIDTH,
            )}
        >
            {(mark !== undefined || lights) && (
                <div
                    data-window-drag={drag}
                    className={cn('flex h-shell-top shrink-0 items-center justify-center', lights && UNDRAWN_EDGE)}
                >
                    {!lights && tile}
                </div>
            )}
            {lights && tile !== false && <div className="flex shrink-0 justify-center py-1">{tile}</div>}
            {labels ? (
                <div ref={places} className={cn('flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-1 py-2', STRIP_SCROLL)}>
                    {groups.map((group, index) => (
                        <nav key={group.id} aria-label={group.title ?? name} className="flex flex-col gap-3">
                            {index > 0 && <span className="mx-auto h-px w-8 shrink-0 bg-border-strong" aria-hidden />}
                            {group.entries.map((entry) =>
                                entry.entries !== undefined && entry.entries.length > 0 ? (
                                    <Flyout
                                        key={entry.id}
                                        entry={entry}
                                        unread={unread}
                                        defaultOpen={flyout === entry.id}
                                        sideOffset={8}
                                        trigger={(props) => (
                                            <button
                                                {...props}
                                                type="button"
                                                data-rail-holds={reachedParent(entry) || undefined}
                                                className={stripClass(parentMarked(entry, ribbon))}
                                            >
                                                <StripFace entry={entry} active={parentMarked(entry, ribbon)} unread={unread} />
                                            </button>
                                        )}
                                    />
                                ) : (
                                    <StripLink key={entry.id} entry={entry} unread={unread} />
                                ),
                            )}
                        </nav>
                    ))}
                </div>
            ) : (
                <div ref={places} className={cn('min-h-0 flex-1 overflow-y-auto pb-3', STRIP_SCROLL)}>
                    {groups.map((group, index) => (
                        <nav key={group.id} aria-label={group.title ?? name} className={groupClass(group, index)}>
                            {(index > 0 || group.title !== undefined) && <GroupRule />}
                            {group.entries.map((entry) =>
                                entry.entries !== undefined && entry.entries.length > 0 ? (
                                    <RailFlyout key={entry.id} entry={entry} unread={unread} defaultOpen={flyout === entry.id} />
                                ) : (
                                    <RailLink key={entry.id} entry={entry} collapsed unread={unread} />
                                ),
                            )}
                        </nav>
                    ))}
                </div>
            )}
            {foot !== undefined && (
                <div className={cn('flex shrink-0 flex-col items-center', labels ? 'gap-3 px-1 pt-2 pb-3' : 'gap-1 px-2 pt-2 pb-3')}>
                    <RailStripFoot value={labels ? 'labels' : 'icons'}>{foot}</RailStripFoot>
                </div>
            )}
        </aside>
    )
}

function stripClass(look: EntryLook | boolean): string {
    const shown = look === true ? 'current' : look === false ? 'idle' : look
    return cn(
        'group/entry flex flex-col items-center gap-0.5 rounded-md',
        FOCUS,
        shown === 'idle' ? 'text-muted-foreground hover:text-foreground' : 'font-medium text-foreground',
    )
}

/** A strip entry's face: its icon on a tile, a count or dot at the tile's corner, and its short label under it. */
function StripFace({ entry, active, unread }: { entry: RailEntry; active: EntryLook | boolean; unread: string }) {
    const shown = active === true ? 'current' : active === false ? 'idle' : active
    return (
        <>
            <span
                className={cn(
                    'relative flex size-9 items-center justify-center rounded-md transition-colors',
                    shown === 'current'
                        ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                        : cn(shown === 'pressed' && PRESSED_MARK, 'group-hover/entry:bg-hover group-data-popup-open/entry:bg-hover'),
                )}
            >
                {entry.dot === undefined ? <EntryMark entry={entry} initial className="size-5" /> : <Dot color={entry.dot} />}
                <Corner entry={entry} unread={unread} dot="top-0.5 right-0.5" />
            </span>
            <span className="max-w-full truncate px-0.5 text-2xs">{entry.label}</span>
        </>
    )
}

function StripLink({ entry, unread }: { entry: RailEntry; unread: string }) {
    const look = lookOf(entry, useContext(RailRows).ribbon)
    return renderLink(entry, <StripFace entry={entry} active={look} unread={unread} />, stripClass(look))
}

function RailLink({ entry, collapsed, unread }: { entry: RailEntry; collapsed: boolean; unread: string }) {
    const { ribbon } = useContext(RailRows)
    if (collapsed) {
        return (
            <Tooltip>
                {/* The link names itself, its icon being all it draws; the tooltip shows the name to the eye. */}
                <TooltipTrigger
                    render={(props) => (
                        <Droppable entry={entry}>
                            {entry.onSelect !== undefined && entry.href === undefined ? (
                                <button
                                    {...(props as ComponentPropsWithRef<'button'>)}
                                    type="button"
                                    onClick={entry.onSelect}
                                    aria-label={iconName(entry, unread)}
                                    aria-pressed={entry.active === true}
                                    className={iconClass(lookOf(entry, ribbon))}
                                >
                                    <EntryMark entry={entry} initial />
                                    <Corner entry={entry} unread={unread} />
                                </button>
                            ) : (
                                <Link
                                    {...(props as LinkProps)}
                                    href={entry.href}
                                    aria-label={iconName(entry, unread)}
                                    aria-current={entry.active ? 'page' : undefined}
                                    className={iconClass(lookOf(entry, ribbon))}
                                >
                                    <EntryMark entry={entry} initial />
                                    <Corner entry={entry} unread={unread} />
                                </Link>
                            )}
                        </Droppable>
                    )}
                />
                <Tip entry={entry} />
            </Tooltip>
        )
    }
    return <ExpandedLink entry={entry} unread={unread} />
}

/** An entry's row in the expanded rail, with its menu when the app gives one. */
function ExpandedLink({ entry, unread }: { entry: RailEntry; unread: string }) {
    const { wash, ribbon, menu } = useContext(RailRows)
    const items = menu(entry)
    return (
        <WithMenu entry={entry} items={items}>
            {renderLink(
                entry,
                <RowFace entry={entry} active={lookOf(entry, ribbon) === 'current'} unread={unread} menu={items !== undefined} />,
                rowClass(lookState(entry, ribbon), 'none', entry.description !== undefined, wash),
            )}
        </WithMenu>
    )
}

export interface RailTabsProps {
    /** The rail's groups. The bar shows their first places that have an icon. */
    groups: readonly RailGroup[]
    /** The maximum number of places in the bar. */
    count?: number
    /** The bar's name, for a screen reader. */
    label: string
    className?: string
    words?: Partial<RailWords>
}

/**
 * The rail's first places as a phone's tab bar along the bottom of the window. Each tab is an icon
 * above its label, with at least the height of a touch target. The shown place has the accent's
 * light tint on its icon and `aria-current`, and a parent has the mark while it contains the shown
 * place. A count or an unread dot is at the icon's corner. The bar's background continues under the
 * home indicator, and its tabs are above the safe-area inset. `Shell` draws the bar from the rail's
 * own groups with `phoneNav="tabs"`.
 */
export function RailTabs({ groups, count = 4, label, className, words: given }: RailTabsProps) {
    const words = useWords(RAIL_PART, given)
    const entries = railTabs(groups, count)
    return (
        <nav
            data-slot="rail-tabs"
            aria-label={label}
            className={cn('shrink-0 border-t border-border-strong bg-sidebar pb-[env(safe-area-inset-bottom)]', className)}
        >
            <div className="flex h-shell-tabs items-stretch gap-1 px-2 py-1">
                {entries.map((entry) => {
                    const shown = placeShown(entry)
                    const press = entry.onSelect !== undefined && entry.href === undefined
                    const look = press ? (entry.active === true ? 'pressed' : 'idle') : shown ? 'current' : 'idle'
                    const face = (
                        <>
                            <span
                                className={cn(
                                    'relative flex h-7 w-12 items-center justify-center rounded-md transition-colors',
                                    look === 'current'
                                        ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                                        : cn(look === 'pressed' && PRESSED_MARK, 'group-hover/entry:bg-hover'),
                                )}
                            >
                                <EntryMark entry={entry} className="size-5" />
                                <Corner entry={entry} unread={words.unread} dot="top-0.5 right-2.5" />
                            </span>
                            <span className="max-w-full truncate px-0.5 text-xs">{entry.label}</span>
                        </>
                    )
                    const className = cn(
                        'group/entry flex min-h-finger min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-md',
                        FOCUS,
                        look === 'idle' ? 'text-muted-foreground hover:text-foreground' : 'font-medium text-foreground',
                    )
                    return press ? (
                        <button
                            key={entry.id}
                            type="button"
                            onClick={entry.onSelect}
                            aria-pressed={entry.active === true}
                            className={className}
                        >
                            {face}
                        </button>
                    ) : (
                        <Link key={entry.id} href={entry.href} className={className} aria-current={shown ? 'page' : undefined}>
                            {face}
                        </Link>
                    )
                })}
            </div>
        </nav>
    )
}

'use client'

import { ChevronLeft, ChevronRight, Ellipsis, PanelLeftClose, PanelLeftOpen, X, type LucideIcon } from 'lucide-react'
import {
    createContext,
    Fragment,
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
import { useTrafficLights } from '../lib/desktop'
import { usePanelSize } from '../hooks/use-panel-size'
import { DragPartsContext } from './drag-parts'
import { RailCollapsed, RailStripFoot, ShellDesktop, ShellDrawer, ShellFootCell, ShellPlaces, ShellRailMode } from './shell-context'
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
 * An entry as a place things dragged from the page are dropped on, such as a track onto a playlist:
 * which things it takes, and what to do with one let go on it. It takes drops inside a `RailDrops`
 * the app draws around the shell, which is the drag scope the page's parts share with the rail.
 */
export interface RailDrop {
    accepts: (drag: DragData) => boolean
    onDrop: (drag: DragData) => void
}

/** One place the rail leads to. */
export interface RailEntry {
    id: string
    label: string
    /**
     * A second line under the label in the expanded rail, saying what the place holds: "Every run,
     * newest first" under Runs. The collapsed rail's tooltip says it after the label, and
     * `placeCommands` gives it to the palette as the row's hint.
     */
    description?: string
    /** The entry's icon. Entries without one read as text, their labels lined up at the row's start. */
    icon?: LucideIcon
    /**
     * The icon a parent shows in place of `icon` while its entries are unfolded, such as an open
     * folder. Given, the parent draws no chevron: its icon is the fold mark, and on a parent with a
     * page of its own the icon is the button that folds it. Collapsed or in a strip, `icon` stands.
     */
    openIcon?: LucideIcon
    /** Where the entry leads. A parent may have none; then its row folds and unfolds its entries. */
    href?: string
    /**
     * Makes the entry a press instead of a place: drawn as a button with the entry's face and
     * tooltip, pressed (`aria-pressed`) while `active`, that changes no address, such as an editor's
     * ribbon switching the column beside it. While pressed it wears the accent on its icon alone, never
     * the wash of the place shown, so a press and a place can both be on at once; in a `ribbon` it
     * wears the wash, and the place none. Give it in place of `href`; `placeCommands` runs it.
     */
    onSelect?: () => void
    active?: boolean
    /** How many wait there, such as unread messages: at the row's end, or over the icon when the rail is collapsed or a strip. */
    count?: number
    /** Something new there without a number: a small dot where a count would stand. A count, when given, wins. */
    unread?: boolean
    /** A color drawn as a dot in place of the icon, for a label or a tag: a CSS color such as a token. */
    dot?: string
    /** More words the palette finds the place by, beyond its label, through `placeCommands`; never drawn. */
    keywords?: readonly string[]
    /**
     * The entries under this one, one level deep. Expanded, the row folds them under it behind a
     * chevron at its end; collapsed or in a strip, the entry opens them in a small flyout.
     */
    entries?: RailEntry[]
    /** Makes the entry's row a place things dragged from the page land on, inside a `RailDrops`. */
    drop?: RailDrop
}

/** A titled group of entries; a group with no title stands at the top. */
export interface RailGroup {
    id: string
    title?: string
    /**
     * How the title is drawn: `caps`, small, upper case and tracked, over the app's sections; or
     * `sentence`, as written at the size of an entry's label, over a list of the app's own things,
     * such as pinned items or projects. Collapsed, either is a rule.
     */
    titleStyle?: 'caps' | 'sentence'
    entries: RailEntry[]
    /**
     * Lets the reader put the group's entries in order inside a `RailDrops`, such as dashboards or
     * playlists: an entry's row drags to another place (a finger holds it a moment first), and Alt
     * (Option) with the up and down arrows moves the focused entry a place. Hears where the entry at
     * `from` goes, both places among `entries`; the rail draws the order it is given.
     */
    onReorder?: (from: number, to: number) => void
}

/**
 * Content the expanded rail holds in place of its places, such as a music library's tree of artists
 * and albums, drawn under a row back to the places.
 */
export interface RailBody {
    /** What the body holds, scrolled by the rail between its search and its foot. */
    content: ReactNode
    /** A heading under the row back to the places, naming what the body holds. */
    title?: string
    /** What stands over the content without scrolling with it, such as the search over a tree. */
    search?: ReactNode
    /**
     * Where the places are while the body shows: `behind` a row at the top that shows them in its
     * place (the default), or `above` the body, both shown at once, for an app with a few places.
     */
    places?: 'behind' | 'above'
}

/** What the expanded rail shows between its head and its foot: its places, or its `body`. */
export type RailView = 'places' | 'body'

/** Whether a rail has a body and whether it is drawn collapsed, which decide what it shows. */
export interface RailState {
    body: boolean
    collapsed: boolean
}

/**
 * The words the rail says; `unread` names the dot of an entry with something new and no count,
 * and `places` is the row over a body that goes back to the places.
 */
export interface RailWords {
    collapse: string
    expand: string
    resize: string
    unread: string
    places: string
    /** The button at an entry's end that opens its menu, named by the entry's label. */
    actions: (item: string) => string
}

/** The expanded rail's width in pixels: where it starts, and how narrow and how wide its edge drags. */
export interface RailSize {
    default: number
    min: number
    max: number
}

export interface RailProps {
    /** The app's mark, drawn in a small tile; in a strip, the workspace's tile at the top. */
    mark?: ReactNode
    /** The app's name beside the mark; in a strip, the workspace tile's name. */
    name: string
    /**
     * Where the mark leads, the app's home: the expanded rail's mark and name, and a strip's tile
     * (with or without its labels), are a link there; with `collapseWith="mark"` the name alone, the mark being the toggle. A collapsed
     * rail's mark stays the control that expands it.
     */
    markHref?: string
    groups: RailGroup[]
    /** `nav` is the app's navigation, expanded or collapsed; `strip` is a team chat's narrow column of labeled icons. */
    variant?: 'nav' | 'strip'
    /**
     * Whether a strip draws each entry's short label under its icon. Without, the strip is the
     * collapsed rail's size, each entry its icon alone named in a tooltip, while keeping its foot and
     * its tile as a link home; it still neither collapses nor resizes. A `nav` rail ignores it.
     */
    labels?: boolean
    collapsed?: boolean
    onCollapsedChange?: (collapsed: boolean) => void
    /**
     * What collapses the expanded rail: `button`, a control at the head's end, the mark and the name
     * one link home; or `mark`, the mark's tile, the toggle in both states, with the name alone the
     * link home. A rail with no mark, and the drawer's, keep the button.
     */
    collapseWith?: 'button' | 'mark'
    /** What stands in the rail's foot cell, normally the account control; in a strip, the items stacked at its foot. */
    foot?: ReactNode
    /** The expanded width in pixels, held from outside with `onSizeChange`. */
    size?: number
    onSizeChange?: (size: number) => void
    /** Whether the expanded rail's edge drags to resize it, and a collapsed rail's to expand it. */
    resizable?: boolean
    /** The narrowest the edge drags the rail, `RAIL_SIZE.min` by default. */
    minSize?: number
    /** The widest the edge drags the rail, `RAIL_SIZE.max` by default. */
    maxSize?: number
    /** The expanded width the rail starts at and a double click on the edge returns to, `RAIL_SIZE.default` by default. */
    defaultSize?: number
    words?: Partial<RailWords>
    /** The ids of the unfolded parents, held from outside with `onExpandedChange`. */
    expanded?: string[]
    /** Hears a parent folded or unfolded, by the reader or by the active entry reaching it. */
    onExpandedChange?: (expanded: string[]) => void
    /** The parents unfolded at the start, beside those that are or hold the active entry. */
    defaultExpanded?: string[]
    /** The parent whose flyout stands open at the start in a collapsed rail or a strip. */
    defaultFlyout?: string
    /**
     * Content the expanded rail holds in place of `groups`, such as a music library's tree of
     * artists and albums with its search, under a row back to the places. The groups are still the
     * app's places: the collapsed rail draws their icons, and the palette lists them.
     */
    body?: RailBody
    /** Whether the expanded rail shows its places or its `body`, held from outside with `onViewChange`. */
    view?: RailView
    onViewChange?: (view: RailView) => void
    /**
     * How the expanded rail marks the place shown: `bar`, a slim accent bar at the entry's start
     * over a wash; or `wash`, the wash alone, its corners all round, for a list of the app's own things.
     */
    activeStyle?: 'bar' | 'wash'
    /**
     * An editor's ribbon: a strip, most often without labels, whose presses (`onSelect` with
     * `active`) switch a sidebar beside it, such as Pages, Search and Tags, with a place or two among
     * them, such as Home. The presses carry the selection: an active press wears the wash (and in the
     * expanded rail the bar) that marks the place shown elsewhere, and no place is marked, nor a
     * parent holding it, so with the sidebar folded nothing is. The place shown keeps
     * `aria-current="page"`, which a screen reader says apart from a press's `aria-pressed`. Leave it
     * off for a rail of places, or one with a press or two beside its places.
     */
    ribbon?: boolean
    /**
     * What an entry's menu offers in the expanded rail (rename, move, delete), opened from a more
     * button at its end, shown while the entry is pointed at or has keyboard focus, and by a
     * right-click on the entry. The button is a stop of its own after the entry, named by
     * `words.actions`. An entry it gives nothing for has no menu.
     */
    actions?: (entry: RailEntry) => DataAction[] | undefined
}

/**
 * The app's left navigation: a head with the app's mark and the collapse control, the groups,
 * and a foot cell the shell's foot strip lines up with. In a shell with a `foot`, the foot cell is
 * drawn in the shell's foot row, level with the status line under any `bottom` strip, as wide as the
 * rail; in a shell with none it stays at the rail's own foot.
 *
 * Expanded, an entry is its icon and its label, with its `description` on a quieter line under the
 * label when it has one, and the active one wears a slim accent bar on its left edge over a faint wash. Collapsed, the rail is icons alone, each link named by
 * its entry's label and showing it in a tooltip at its right, the groups divided by a rule, and the
 * mark itself is the control that expands it. Expanded, a button at the head's end collapses it; with
 * `collapseWith="mark"` the mark's tile does instead, the one toggle in both states, showing the
 * panel's icon under the pointer, and the button is gone. A rail with no mark keeps the button.
 *
 * As a `strip`, it is the narrow column a team chat keeps on its far left, beside its own list of
 * channels: each entry an icon with its short label under it, the active one's icon on a soft
 * wash, a count or an unread dot at the icon's upper corner, clear of the icon and of the column's
 * edge. The mark, when given, is the workspace's tile at the top, and `foot` stacks its items at
 * the bottom, such as an add button and the account; an `AccountMenu` there draws its compact face,
 * the avatar alone on a tile the strip's size. A strip neither collapses nor resizes.
 * With `labels={false}` the strip is drawn at the collapsed rail's size, as an icon strip beside a
 * sidebar of the app's own: its tile the head's 32, each entry the collapsed rail's icon tile with
 * its label in the tooltip, the groups divided by the collapsed rail's rule, a parent's flyout as
 * the collapsed rail opens it; its tile stays the link home and its foot stays stacked at the bottom.
 *
 * Expanded, its right edge drags to resize it, and a double click on the edge puts it back. Left
 * to itself it holds its own width, starting at `defaultSize`; `size` with `onSizeChange` holds
 * it from outside, and `resizable={false}` keeps it fixed. Collapsed, with `onCollapsedChange`,
 * its edge pulled outward expands it under the pointer, the width at release kept, and Enter, Space
 * or the right arrow on the edge expand it too.
 *
 * `markHref` makes the expanded rail's mark and name, and a strip's tile, a link to the app's home;
 * where the mark is the toggle, the name alone.
 *
 * In the shell's drawer on a narrow window the rail is drawn expanded, even where the app holds it
 * `collapsed`, its edge is not drawn, and the control at its head's end closes the drawer. Below
 * `md` its rows are a finger tall (`--spacing-finger`); on a desktop they keep the density's row.
 *
 * An entry with `entries` is a parent. Expanded, a chevron at its row's end folds and unfolds its
 * entries, indented under it and lined up under its label; a parent without an `href` of its own
 * folds on a press anywhere on its row, and the keyboard's right and left arrows unfold and fold
 * it. A parent that is or holds the active entry starts unfolded, its label set apart when it holds
 * it, and wears the accent itself while folded. A parent the active entry moves to or into later
 * unfolds too, however it was reached (a link, the palette, the address), the others staying as
 * the reader left them. The rail holds which parents are unfolded, starting from
 * `defaultExpanded`; `expanded` with `onExpandedChange` holds them from outside, and hears a parent
 * the active entry reaches. Collapsed or as a strip, a parent opens its
 * entries in a small flyout beside it; `defaultFlyout` names one that starts open.
 *
 * Each entry's link, and the mark's, is a `Link`, drawn as the app's `LinkProvider` says, so an app
 * sets its router's link once at its root.
 *
 * An entry with `onSelect` in place of `href` is a press, such as an editor's toggle that shows a
 * column beside the rail: pressed while `active`, it wears the accent on its icon alone beside the
 * place shown. With `ribbon`, for an editor's strip of such presses (Pages, Search, Tags) with a
 * place or two among them (Home), the presses carry the selection: the active one wears the wash,
 * and no place is marked, so with the column folded nothing is.
 *
 * A screen in a `Shell` may narrow the rail to its icons while it is shown (`useRailMode`, or the
 * shell's `railMode`): the rail draws collapsed whatever the app holds, its mark and its edge still
 * widen it for the reader until the ask changes, and the app's own `collapsed` is left as it was.
 *
 * In a `Shell` with `desktop`, the rail's head is part of the window's title strip and drags the
 * window. With `trafficLights` the head holds the window's buttons alone, the mark and name standing
 * in a row just below it, so a long name keeps the rail's width. The mark of a rail that collapses
 * is then its toggle in both states, as with `collapseWith="mark"`, and what the rail holds stands
 * centered under the buttons, collapsed or not. A strip, narrower than the buttons, leaves its edge
 * undrawn between them.
 *
 * With a `body`, the expanded rail holds the app's own content in place of its groups, such as a
 * music library's tree of artists and albums, keeping its head, width, edge and foot: a row at the
 * top ("All places", `words.places`) shows the places, its `title` under that row, its `search`
 * standing still over the content as the content scrolls. Shown the places, a place chosen there
 * brings the body back, and so does a body given anew, as a page that holds one is reached again.
 * With `places: 'above'` the places stand over the body instead, both shown at once with no row
 * between them, for an app with a few places beside one tree.
 * Collapsed, the rail draws the places' icons, since a body has no icon form, and expanding it
 * shows the body. The body stays mounted while the places or the icons show, so it comes back as
 * it was left, a tree's open levels and its scroll with it. The shell's drawer draws the body, as
 * it draws the rail expanded. Left to itself the rail holds which it shows; `view` with
 * `onViewChange` holds it from outside. A strip draws no body.
 *
 * Inside a `RailDrops`, a group with `onReorder` is put in order by the reader: an entry's row drags
 * to another place in its group, the others moving aside, while a press that does not move still
 * follows the link, and Alt (Option) with the up and down arrows moves the focused entry a place,
 * the focus staying on it. A rail outside a `RailDrops` never loads the drag engine.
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
    collapseWith = 'button',
    foot,
    size,
    onSizeChange,
    resizable = true,
    minSize = RAIL_SIZE.min,
    maxSize = RAIL_SIZE.max,
    defaultSize = RAIL_SIZE.default,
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
        rest: defaultSize,
        fallback: defaultSize,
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
    // A rail that collapses under a window's buttons is collapsed by its mark, and what it holds
    // stands centered under them in both states.
    const under = lights && drawer === undefined && collapsible
    // Otherwise with collapseWith="mark", in the frame, the mark's tile is the toggle and the name alone leads home.
    const markToggles = under || (collapseWith === 'mark' && drawer === undefined && collapsible && mark !== undefined)
    // The mark's tile expands a collapsed rail, and as the toggle collapses an expanded one, showing
    // the panel's icon under the pointer. A press while the width eases turns it back.
    const toggle = () => {
        const Icon = folded ? PanelLeftOpen : PanelLeftClose
        return (
            <Tooltip>
                <TooltipTrigger
                    render={
                        <button
                            type="button"
                            aria-label={folded ? words.expand : words.collapse}
                            className={cn(
                                'group/mark relative flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground',
                                collapsed && !under && 'mx-auto',
                                FOCUS,
                            )}
                            onClick={() => setCollapsed(!folded)}
                        />
                    }
                >
                    {mark !== undefined && <span className="group-hover/mark:opacity-0">{mark}</span>}
                    <Icon className={cn('absolute size-4', mark !== undefined && 'opacity-0 group-hover/mark:opacity-100')} aria-hidden />
                </TooltipTrigger>
                <TooltipContent side="right" sideOffset={8}>
                    {folded ? words.expand : words.collapse}
                </TooltipContent>
            </Tooltip>
        )
    }
    const head = (
        <>
            {mark !== undefined && !markToggles && (
                <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
                    {mark}
                </span>
            )}
            <span className="truncate text-title font-semibold tracking-tight">{name}</span>
        </>
    )
    const brand = (
        <>
            {markToggles && toggle()}
            {collapsed
                ? null
                : markHref === undefined
                  ? head
                  : renderLink(
                        { id: 'home', label: name, href: markHref },
                        head,
                        cn('flex min-w-0 items-center gap-2 rounded-md pe-1.5', FOCUS),
                    )}
        </>
    )
    const footPad = under && (folded ? 'px-3' : 'ps-3')
    // In the drawer it closes the drawer; in the frame it narrows the rail.
    const end = (drawer !== undefined || (collapsible && !markToggles)) && (
        <button
            type="button"
            aria-label={drawer?.label ?? words.collapse}
            title={drawer?.label ?? words.collapse}
            className={HEAD_BUTTON}
            onClick={drawer?.close ?? (() => setCollapsed(true))}
        >
            {drawer ? <X className="size-4" aria-hidden /> : <PanelLeftClose className="size-4" aria-hidden />}
        </button>
    )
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
                                    lights && !collapsed && 'ps-(--spacing-traffic-lights)',
                                )}
                            >
                                {collapsed ? (
                                    !lights && toggle()
                                ) : (
                                    <>
                                        {!lights && brand}
                                        {end}
                                    </>
                                )}
                            </div>
                            {lights && (
                                <div className={cn('flex h-10 shrink-0 items-center gap-2 px-3', under && 'ps-6')}>
                                    {collapsed && !markToggles ? toggle() : brand}
                                </div>
                            )}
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

/** The control at the end of the expanded rail's head: collapse, or close in the shell's drawer. */
const HEAD_BUTTON = cn(
    'ml-auto flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-hover hover:text-foreground',
    FOCUS,
)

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

/** The dot of an entry with something new and no count, ringed in the rail's ground so it reads as cut out. */
function UnreadDot({ label, className }: { label: string; className?: string }) {
    return (
        <span role="img" aria-label={label} className={cn('size-2 shrink-0 rounded-full bg-foreground ring-2 ring-sidebar', className)} />
    )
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
        <Count value={entry.count} size="sm" shape="round" className="absolute -top-1 -right-1.5 ring-2 ring-sidebar" />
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

/** What waits at an expanded row's end: its count, or its unread dot; with a `menu`, hidden while the more button shows. */
function RowEnd({ entry, unread, menu = false }: { entry: RailEntry; unread: string; menu?: boolean }) {
    const described = entry.description !== undefined
    if (entry.count !== undefined && entry.count > 0)
        return (
            <span className={cn('ml-auto text-xs font-semibold text-foreground tabular-nums', described && 'mt-px', menu && MENU_HIDES)}>
                {entry.count}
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
        <div className="flex flex-col gap-1" onKeyDown={keys}>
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
                                aria-label={entry.label}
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
                <div className={cn('flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-1 py-2', STRIP_SCROLL)}>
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
                                            <button {...props} type="button" className={stripClass(parentMarked(entry, ribbon))}>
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
                <div className={cn('min-h-0 flex-1 overflow-y-auto pb-3', STRIP_SCROLL)}>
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
                                    aria-label={entry.label}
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
                                    aria-label={entry.label}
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
    /** The rail's groups; the bar holds their first places that have an icon. */
    groups: readonly RailGroup[]
    /** How many places the bar holds at most. */
    count?: number
    /** The bar's name, as a screen reader hears it. */
    label: string
    className?: string
    words?: Partial<RailWords>
}

/**
 * The rail's first places as a phone's tab bar along the window's foot: each its icon over its
 * label, a finger tall or more, the place shown marked with the accent's wash on its icon and
 * `aria-current`, a parent marked while it holds the place shown, and a count or an unread dot at
 * the icon's corner. Its ground runs on under the home indicator, its tabs standing above the
 * safe-area inset. `Shell` draws it from the rail's own groups with `phoneNav="tabs"`.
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

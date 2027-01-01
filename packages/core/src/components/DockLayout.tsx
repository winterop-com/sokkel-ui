'use client'

import type { DragEndEvent } from '@dnd-kit/core'
import {
    Maximize2,
    Minimize2,
    PanelBottomClose,
    PanelBottomOpen,
    PanelLeftClose,
    PanelLeftOpen,
    PanelRightClose,
    PanelRightOpen,
    type LucideIcon,
} from 'lucide-react'
import {
    useCallback,
    useEffect,
    useId,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
    useSyncExternalStore,
    type ReactElement,
    type ReactNode,
} from 'react'

import { useIsMobile } from '../hooks/use-mobile'
import { cn } from '../lib/cn'
import { readStored, subscribeStored, writeStored } from '../lib/stored'
import { useWords } from '../lib/words'
import { DragDrop, useDragItem, useDropTarget, type DragData } from './DragDrop'
import { dragData, fromKeyboard } from './DragDrop.shared'
import { PaneTabs, type PaneSide } from './PaneTabs'
import { ResizeHandle } from './ResizeHandle'
import { Button } from './ui/button'
import { DropdownMenuItem, DropdownMenuSeparator } from './ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip'
import {
    DOCK_LAYOUT_PART,
    DOCK_PANE_MIN,
    DOCK_PANE_SIZE,
    DOCK_SIDES,
    dockLayout,
    dockLayoutKey,
    dockLayoutReduce,
    parseDockLayout,
} from './DockLayout.shared'

export {
    DOCK_LAYOUT_MESSAGES,
    DOCK_LAYOUT_PART,
    DOCK_LAYOUT_WORDS,
    DOCK_PANE_MIN,
    DOCK_PANE_SIZE,
    DOCK_SIDES,
    dockLayout,
    dockLayoutKey,
    dockLayoutReduce,
    dockPlace,
    isDockLayout,
    parseDockLayout,
} from './DockLayout.shared'

/** A side of the workspace that has a pane. */
export type DockSide = PaneSide

/** How wide a dock layout's bottom pane is: under the documents only, or across the full workspace. */
export type DockBottomSpan = 'documents' | 'full'

/** One panel that a dock layout can have: its tab's title and icon, and its content. */
export interface DockPanel {
    id: string
    title: string
    /** Represents the panel in the strip of a folded pane. Its tab also shows it when the titles do not fit. */
    icon?: LucideIcon
    content: ReactNode
    /** Buttons that act on the panel. They are in the pane's header while the panel is shown, before the pane's own buttons. */
    actions?: ReactNode
}

/** One pane of a layout: its panels in order, the shown one, its size and whether it is folded. */
export interface DockPane {
    /** The panels' ids, in the order of their tabs. */
    panels: string[]
    /** The shown panel, or null while the pane is empty. */
    active: string | null
    /** A side pane's width, or the bottom pane's height, in pixels. */
    size: number
    /** Whether the pane is folded to a strip at its edge. */
    folded: boolean
}

/** A layout as plain JSON that an app can store: its three panes, the maximized pane and the closed panels. */
export interface DockLayoutValue {
    left: DockPane
    right: DockPane
    bottom: DockPane
    /** The pane that has the full workspace, or null. */
    maximized: DockSide | null
    /** The closed panels, which the add button brings back. */
    closed: string[]
}

/** A layout as an app gives it. Each pane or field that is not given takes its default. */
export type DockLayoutInput = { [S in DockSide]?: Partial<DockPane> } & { maximized?: DockSide | null; closed?: string[] }

/** One change that a person makes to a layout, for `dockLayoutReduce`. */
export type DockAction =
    | { type: 'show'; panel: string }
    | { type: 'move'; panel: string; to: DockSide; at?: number }
    | { type: 'reopen'; panel: string; to: DockSide; at?: number }
    | { type: 'fold'; side: DockSide; folded?: boolean }
    | { type: 'open'; side: DockSide; panel?: string }
    | { type: 'maximize'; side: DockSide | null }
    | { type: 'close'; panel: string }
    | { type: 'resize'; side: DockSide; size: number }

/** The words of a dock layout. */
export interface DockLayoutWords {
    /** The left pane's name, for its tabs and its strip. */
    left: string
    right: string
    bottom: string
    /** A folded pane's open button. */
    openLeft: string
    openRight: string
    openBottom: string
    /** The fold button and the pane menu's entry. */
    fold: string
    maximize: string
    /** Ends the maximized state. It names the button that replaces the fold button during that state, and the menu's entry. */
    restore: string
    moveLeft: (panel: string) => string
    moveRight: (panel: string) => string
    moveBottom: (panel: string) => string
    close: (panel: string) => string
    /** The add button, which lists the closed panels. */
    reopen: string
    /** The text in the add button's list while no panel is closed. */
    noneClosed: string
    /** The edge of an empty pane while a person drags a tab. */
    drop: string
    /** The edge that resizes a pane. */
    resize: string
}

export interface DockLayoutProps {
    /** All the panels that the layout can have, in a pane or closed. */
    panels: readonly DockPanel[]
    /** The layout, when the app controls it with `onValueChange`. */
    value?: DockLayoutInput
    /** The layout at the start when `value` is not given and nothing is stored under `id`. Without it, all panels are in the left pane. */
    defaultValue?: DockLayoutInput
    /** Runs at each change of the layout, from any source, with the complete layout. */
    onValueChange?: (value: DockLayoutValue) => void
    /**
     * Stores the layout under this name in the browser's storage, so that a reload keeps it. It has
     * no effect while the app gives `value`.
     */
    id?: string
    /**
     * How wide the bottom pane is. `documents`, the default, puts it under the documents only,
     * between the side panes. `full` puts it across the full workspace, also under the side panes,
     * as the timeline or console of a video or 3D editor.
     */
    bottomSpan?: DockBottomSpan
    /**
     * The sides whose fold button and open button the app draws in another place, such as `['left']`
     * with `sidebar` of `TopBar`. The layout then does not draw those two buttons for the side. The
     * strip of the folded pane keeps a button for each panel, and the pane menu keeps its fold entry.
     * On a phone, a side pane opens over the documents and keeps its own buttons.
     */
    toggleOutside?: readonly DockSide[]
    /** The documents, with the panes around them. */
    children?: ReactNode
    className?: string
    words?: Partial<DockLayoutWords>
}

/** The layout a dock holds itself: kept in storage under `id` when it has one, in state otherwise. */
function useOwnLayout(id: string | undefined): [DockLayoutInput | undefined, (layout: DockLayoutValue) => void] {
    const key = id === undefined ? null : dockLayoutKey(id)
    const subscribe = useCallback((listener: () => void) => (key === null ? () => undefined : subscribeStored(key, listener)), [key])
    const raw = useSyncExternalStore(
        subscribe,
        () => (key === null ? null : readStored(key)),
        () => null,
    )
    const [own, setOwn] = useState<DockLayoutInput | undefined>(undefined)
    const kept = useMemo(() => parseDockLayout(raw), [raw])
    const set = (layout: DockLayoutValue) => {
        if (key === null) setOwn(layout)
        else writeStored(key, JSON.stringify(layout))
    }
    return [key === null ? own : kept, set]
}

export interface DockLayoutOptions {
    /** The ids of all the panels that the layout can have. */
    panels: readonly string[]
    /** The layout at the start when nothing is stored under `id`. Without it, all panels are in the left pane. */
    defaultValue?: DockLayoutInput
    /** Stores the layout under this name in the browser's storage, as `id` of `DockLayout`. */
    id?: string
}

/** Whether a pane shows, and the change of that, in the shape that `sidebar` of `TopBar` takes. */
export interface DockToggle {
    open: boolean
    onOpenChange: (open: boolean) => void
}

/** A layout that an app holds: the two props of `DockLayout`, and the button of each pane. */
export interface DockLayoutState {
    value: DockLayoutValue
    onValueChange: (value: DockLayoutValue) => void
    /**
     * Opens and folds the pane of a side from outside the layout. While another pane is maximized, this
     * one is not open, and opening it restores the other. An empty pane has no toggle.
     */
    toggle: (side: DockSide) => DockToggle | undefined
}

/**
 * Holds a layout for an app that folds a pane from outside `DockLayout`, such as an editor with its
 * sidebar button in the top bar. Give `value` and `onValueChange` to `DockLayout`, and `toggle('left')`
 * to `sidebar` of `TopBar`. Also give `toggleOutside={['left']}` to `DockLayout`, so that the button is
 * there only once. With an `id`, the browser keeps the layout, as `DockLayout` does itself.
 */
export function useDockLayout({ panels, defaultValue, id }: DockLayoutOptions): DockLayoutState {
    const [own, setOwn] = useOwnLayout(id)
    const value = dockLayout(own ?? defaultValue, panels)
    const toggle = (side: DockSide): DockToggle | undefined => {
        if (value[side].panels.length === 0) return undefined
        return {
            open: !value[side].folded && (value.maximized === null || value.maximized === side),
            onOpenChange: (open) => {
                const clear = open && value.maximized !== side ? dockLayoutReduce(value, { type: 'maximize', side: null }) : value
                setOwn(dockLayoutReduce(clear, { type: 'fold', side, folded: !open }))
            },
        }
    }
    return { value, onValueChange: setOwn, toggle }
}

/** The layout's own size in pixels, measured as it is drawn and again whenever it resizes. */
function useRoom() {
    const root = useRef<HTMLDivElement>(null)
    const [room, setRoom] = useState({ width: 0, height: 0 })
    useLayoutEffect(() => {
        const element = root.current
        if (element === null) return
        const measure = () => {
            const width = element.clientWidth
            const height = element.clientHeight
            setRoom((previous) => (previous.width === width && previous.height === height ? previous : { width, height }))
        }
        measure()
        if (typeof ResizeObserver === 'undefined') return
        const observer = new ResizeObserver(measure)
        observer.observe(element)
        return () => observer.disconnect()
    }, [])
    return { root, room }
}

const FOLD_ICON: Record<DockSide, LucideIcon> = { left: PanelLeftClose, right: PanelRightClose, bottom: PanelBottomClose }
const OPEN_ICON: Record<DockSide, LucideIcon> = { left: PanelLeftOpen, right: PanelRightOpen, bottom: PanelBottomOpen }

/** What a dragged tab carries, and what a place it lands on stands for. */
interface Carried {
    panel?: string
    side?: DockSide
    /** The place among the pane's panels a drop lands at; the end without it. */
    at?: number
}

/** A side pane's least room left to the documents, in pixels, as its width is held to the layout's. */
const DOCUMENTS_MIN = 160

/**
 * An editor's workspace, with panes on the left, the right and the bottom around the documents
 * (`children`). Each pane is a `PaneTabs` strip of `panels`. Its header shows the shown panel's own
 * `actions` before the pane's add, menu and fold buttons.
 *
 * A person can change the layout in these ways:
 * - Fold a pane to a strip of its tabs' icons at its edge. A press on an icon opens the pane at
 *   that tab.
 * - Drag a tab onto the tabs of another pane, or onto the edge of an empty pane. That edge shows
 *   while a person drags a tab.
 * - Double-click a tab to give its pane the full workspace. Escape or the restore button restores
 *   the pane.
 * - Drag a pane's edge to resize it.
 * - Close a panel. The add button brings it back.
 *
 * The pane menu does all the moves without a drag: to another side, fold, maximize and close.
 *
 * The layout is plain JSON (`DockLayoutValue`). It records which panel is in which pane and in what
 * order, and each pane's shown panel, size and folded state. It also records the maximized pane and
 * the closed panels. Without `value`, the part keeps its own layout from `defaultValue`, and with
 * an `id` it stores the layout in the browser's storage. With `value` and `onValueChange`, the app
 * controls the layout. `dockLayoutReduce` applies the same steps that a person makes.
 *
 * Tabs drag through the library's drag engine. A press that moves starts a drag, and a finger must
 * first hold still. On a shown tab, Space or Enter picks the tab up, and the arrow keys then move
 * it to another pane.
 *
 * `bottomSpan="full"` puts the bottom pane across the full workspace, under the side panes. The
 * side panes are then beside the documents only, as in a video editor with a timeline.
 *
 * `toggleOutside` leaves out the fold button and the open button of a side that the app folds from
 * another place. An editor does this for the left pane, with `sidebar` of `TopBar` and
 * `useDockLayout`, which holds the layout for both.
 *
 * On a phone, the side panes are folded at their edges, whatever the layout contains. An open pane
 * covers the documents, so the page never scrolls sideways. Escape or a press beside the pane folds
 * it again.
 */
export function DockLayout({
    panels,
    value,
    defaultValue,
    onValueChange,
    id,
    bottomSpan = 'documents',
    toggleOutside,
    children,
    className,
    words: given,
}: DockLayoutProps) {
    const words = useWords(DOCK_LAYOUT_PART, given)
    const held = value !== undefined
    const [own, setOwn] = useOwnLayout(held ? undefined : id)
    const ids = useMemo(() => panels.map((panel) => panel.id), [panels])
    const layout = useMemo(() => dockLayout(held ? value : (own ?? defaultValue), ids), [held, value, own, defaultValue, ids])
    const byId = useMemo(() => new Map(panels.map((panel) => [panel.id, panel])), [panels])
    const latest = useRef(layout)
    latest.current = layout
    const dispatch = (action: DockAction) => {
        const next = dockLayoutReduce(latest.current, action)
        if (next === latest.current) return
        latest.current = next
        if (!held) setOwn(next)
        onValueChange?.(next)
    }

    const phone = useIsMobile()
    const [over, setOver] = useState<DockSide | null>(null)
    const [dragging, setDragging] = useState(false)
    const { root, room } = useRoom()
    const scope = useId()
    const kind = `dock-layout${scope}`
    const maximized = layout.maximized

    // On a phone a side pane is a strip, and the one opened stands over the documents.
    const overlaid = phone && over !== null && maximized === null && layout[over].panels.length > 0 ? over : null
    const foldedNow = (side: DockSide) => (phone && side !== 'bottom' ? overlaid !== side : layout[side].folded)

    // On a phone a side pane opens over the documents, which no control outside knows of.
    const outside = (side: DockSide) => toggleOutside?.includes(side) === true && !(phone && side !== 'bottom')

    const fold = (side: DockSide) => {
        if (phone && side !== 'bottom' && maximized !== side) setOver(null)
        else dispatch({ type: 'fold', side })
    }
    const open = (side: DockSide, panel?: string) => {
        if (phone && side !== 'bottom') {
            if (panel !== undefined) dispatch({ type: 'show', panel })
            setOver(side)
        } else dispatch({ type: 'open', side, panel })
    }
    const maximize = (side: DockSide | null) => {
        setOver(null)
        dispatch({ type: 'maximize', side })
    }

    // Escape restores a maximized pane, or folds a pane open over the documents, wherever the focus is.
    const restoring = overlaid !== null || maximized !== null
    const escape = useRef<() => void>(() => undefined)
    escape.current = () => {
        if (overlaid !== null) setOver(null)
        else if (maximized !== null) maximize(null)
    }
    useEffect(() => {
        if (!restoring || dragging) return
        const onKey = (event: globalThis.KeyboardEvent) => {
            if (event.key !== 'Escape' || event.defaultPrevented) return
            if (event.target instanceof Element && event.target.closest('[role="menu"], [role="dialog"]') !== null) return
            escape.current()
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [restoring, dragging])

    // A pane is held to the room the layout has, so the documents keep theirs.
    const mostOf = (side: DockSide) =>
        Math.max(DOCK_PANE_MIN[side], side === 'bottom' ? room.height - DOCUMENTS_MIN : room.width / 2 - DOCUMENTS_MIN / 2)
    const sizeOf = (side: DockSide) => (room.width === 0 ? layout[side].size : Math.min(layout[side].size, mostOf(side)))

    const edge = (side: DockSide): ReactNode => {
        const pane = layout[side]
        const fill = maximized === side
        if (maximized !== null && !fill) return null
        if (pane.panels.length === 0) return dragging ? <DropEdge side={side} kind={kind} label={words.drop} /> : null
        const strip =
            !fill && foldedNow(side) ? (
                <FoldedStrip
                    side={side}
                    kind={kind}
                    pane={pane}
                    byId={byId}
                    name={words[side]}
                    openLabel={
                        outside(side) ? undefined : side === 'left' ? words.openLeft : side === 'right' ? words.openRight : words.openBottom
                    }
                    onOpen={(panel) => open(side, panel)}
                />
            ) : null
        if (strip !== null && !(phone && overlaid === side)) return strip
        const drawn = (
            <Pane
                key={side}
                side={side}
                kind={kind}
                layout={layout}
                byId={byId}
                words={words}
                fill={fill}
                overlay={overlaid === side}
                size={fill ? undefined : overlaid === side ? Math.min(layout[side].size, room.width - 48) : sizeOf(side)}
                most={mostOf(side)}
                phone={phone}
                foldOutside={outside(side)}
                dispatch={dispatch}
                onFold={() => fold(side)}
                onMaximize={maximize}
            />
        )
        return strip === null ? (
            drawn
        ) : (
            <>
                {strip}
                <div aria-hidden data-slot="dock-layout-scrim" className="absolute inset-0 z-20" onPointerDown={() => setOver(null)} />
                {drawn}
            </>
        )
    }

    // A tab picked up from the keyboard hands the focus to the layout while it is carried, so the
    // arrows carry it rather than move along its tablist, and takes it back once it lands.
    const refocus = (event: DragEndEvent) => {
        const panel = (dragData(event.active)?.value as Carried | undefined)?.panel
        if (!fromKeyboard(event) || panel === undefined) return
        requestAnimationFrame(() =>
            root.current
                ?.querySelector<HTMLElement>(`[data-slot="dock-layout-tab"][data-panel="${CSS.escape(panel)}"] [role="tab"]`)
                ?.focus(),
        )
    }
    const onDragEnd = (event: DragEndEvent) => {
        setDragging(false)
        refocus(event)
        const drag = dragData(event.active)
        const target = dragData(event.over)
        if (drag?.kind !== kind || target?.kind !== kind) return
        const panel = (drag.value as Carried).panel
        const to = target.value as Carried
        if (panel === undefined || to.side === undefined || to.panel === panel) return
        if (phone && to.side !== 'bottom') setOver(to.side)
        dispatch({ type: 'move', panel, to: to.side, at: to.at })
    }

    const full = bottomSpan === 'full'
    const documents = (
        <div
            data-slot="dock-layout-documents"
            className={cn('flex min-h-0 min-w-0 flex-1 flex-col overflow-auto', maximized !== null && 'hidden')}
        >
            {children}
        </div>
    )

    return (
        <DragDrop
            onDragStart={(event) => {
                if (dragData(event.active)?.kind !== kind) return
                setDragging(true)
                if (fromKeyboard(event)) root.current?.focus({ preventScroll: true })
            }}
            onDragEnd={onDragEnd}
            onDragCancel={(event) => {
                setDragging(false)
                refocus(event)
            }}
        >
            <div
                ref={root}
                data-slot="dock-layout"
                data-maximized={maximized ?? undefined}
                data-bottom-span={bottomSpan}
                tabIndex={-1}
                className={cn(
                    'relative flex h-full min-h-0 w-full min-w-0 flex-1 overflow-hidden bg-background outline-none',
                    full && 'flex-col',
                    className,
                )}
            >
                {full ? (
                    <>
                        <div
                            data-slot="dock-layout-row"
                            className={cn('relative flex min-h-0 min-w-0 flex-1', maximized === 'bottom' && 'hidden')}
                        >
                            {edge('left')}
                            {documents}
                            {edge('right')}
                        </div>
                        {edge('bottom')}
                    </>
                ) : (
                    <>
                        {edge('left')}
                        <div
                            className={cn(
                                'flex min-h-0 min-w-0 flex-col',
                                maximized === null || maximized === 'bottom' ? 'flex-1' : 'hidden',
                            )}
                        >
                            {documents}
                            {edge('bottom')}
                        </div>
                        {edge('right')}
                    </>
                )}
            </div>
        </DragDrop>
    )
}

interface PaneProps {
    side: DockSide
    kind: string
    layout: DockLayoutValue
    byId: Map<string, DockPanel>
    words: DockLayoutWords
    /** Whether the pane is maximized, filling the workspace. */
    fill: boolean
    /** Whether the pane stands over the documents, as a phone opens a side pane. */
    overlay: boolean
    size: number | undefined
    /** The most size the pane's edge drags it to. */
    most: number
    phone: boolean
    /** Whether the app draws the fold button elsewhere. */
    foldOutside: boolean
    dispatch: (action: DockAction) => void
    onFold: () => void
    onMaximize: (side: DockSide | null) => void
}

/** One open pane: its tab strip with the add, menu and fold or restore buttons, the shown panel, and its resize edge. */
function Pane({ side, kind, layout, byId, words, fill, overlay, size, most, phone, foldOutside, dispatch, onFold, onMaximize }: PaneProps) {
    const pane = layout[side]
    const element = useRef<HTMLElement | null>(null)
    const target = useDropTarget({ id: `${kind}:pane:${side}`, data: { kind, label: words[side], value: { side } satisfies Carried } })
    const active = pane.active === null ? undefined : byId.get(pane.active)
    const title = active?.title ?? ''
    const others = DOCK_SIDES.filter((other) => other !== side)
    const move = { left: words.moveLeft, right: words.moveRight, bottom: words.moveBottom }
    const FoldIcon = FOLD_ICON[side]
    const menu = (
        <>
            {fill ? (
                <DropdownMenuItem onClick={() => onMaximize(null)}>
                    <Minimize2 aria-hidden />
                    {words.restore}
                </DropdownMenuItem>
            ) : (
                <>
                    <DropdownMenuItem onClick={onFold}>
                        <FoldIcon aria-hidden />
                        {words.fold}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => onMaximize(side)}>
                        <Maximize2 aria-hidden />
                        {words.maximize}
                    </DropdownMenuItem>
                </>
            )}
            {active !== undefined && (
                <>
                    <DropdownMenuSeparator />
                    {others.map((other) => (
                        <DropdownMenuItem key={other} onClick={() => dispatch({ type: 'move', panel: active.id, to: other })}>
                            {move[other](title)}
                        </DropdownMenuItem>
                    ))}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => dispatch({ type: 'close', panel: active.id })}>{words.close(title)}</DropdownMenuItem>
                </>
            )}
        </>
    )
    const addMenu =
        layout.closed.length === 0 ? (
            <DropdownMenuItem disabled>{words.noneClosed}</DropdownMenuItem>
        ) : (
            layout.closed.map((id) => (
                <DropdownMenuItem key={id} onClick={() => dispatch({ type: 'reopen', panel: id, to: side })}>
                    {byId.get(id)?.title ?? id}
                </DropdownMenuItem>
            ))
        )
    const end = fill ? (
        <Button
            type="button"
            variant="ghost"
            size="xs"
            square
            aria-label={words.restore}
            title={words.restore}
            aria-pressed
            className="text-muted-foreground"
            onClick={() => onMaximize(null)}
        >
            <Minimize2 aria-hidden />
        </Button>
    ) : foldOutside ? undefined : (
        <Button
            type="button"
            variant="ghost"
            size="xs"
            square
            aria-label={words.fold}
            title={words.fold}
            className="text-muted-foreground"
            onClick={onFold}
        >
            <FoldIcon aria-hidden />
        </Button>
    )
    const tabs = pane.panels.flatMap((id) => {
        const panel = byId.get(id)
        return panel === undefined ? [] : [{ id, label: panel.title, icon: panel.icon, content: panel.content, actions: panel.actions }]
    })
    const box = (
        <section
            ref={(node) => {
                element.current = node
                target.ref(node)
            }}
            data-slot="dock-layout-pane"
            data-side={side}
            data-drop-over={target.over ? '' : undefined}
            aria-label={words[side]}
            style={size === undefined ? undefined : side === 'bottom' ? { height: size } : { width: size }}
            className={cn(
                'relative flex min-h-0 min-w-0 flex-col bg-sidebar',
                fill ? 'flex-1' : 'shrink-0',
                !fill &&
                    (side === 'left' ? 'border-e border-border' : side === 'right' ? 'border-s border-border' : 'border-t border-border'),
                overlay && cn('absolute inset-y-0 z-30 shadow-pop', side === 'left' ? 'start-0' : 'end-0'),
                target.over && 'bg-hover outline-2 -outline-offset-2 outline-ring outline-solid',
            )}
        >
            <PaneTabs
                tabs={tabs}
                value={pane.active ?? undefined}
                onValueChange={(panel) => dispatch({ type: 'show', panel })}
                addMenu={addMenu}
                menu={menu}
                end={end}
                side={side}
                size="sm"
                label={words[side]}
                words={{ add: words.reopen }}
                className="min-h-0 flex-1"
                renderTab={(tab, drawn) => (
                    <DockTab
                        kind={kind}
                        side={side}
                        panel={tab.id}
                        title={tab.label}
                        at={pane.panels.indexOf(tab.id)}
                        shown={tab.id === pane.active}
                        onMaximize={() => onMaximize(fill ? null : side)}
                    >
                        {drawn}
                    </DockTab>
                )}
            />
        </section>
    )
    // The pane keeps one shape as it is maximized and restored, so its tabs keep their state and the focus.
    const handle =
        fill || overlay || size === undefined || phone ? null : (
            <ResizeHandle
                target={element}
                size={size}
                onSize={(next) => dispatch({ type: 'resize', side, size: next })}
                reset={DOCK_PANE_SIZE[side]}
                min={DOCK_PANE_MIN[side]}
                max={most}
                axis={side === 'bottom' ? 'y' : 'x'}
                grows={side === 'left' ? 1 : -1}
                label={words.resize}
            />
        )
    return (
        <>
            {side !== 'left' && handle}
            {box}
            {side === 'left' && handle}
        </>
    )
}

interface DockTabProps {
    kind: string
    side: DockSide
    panel: string
    title: string
    /** The tab's place in its pane, where a tab dropped on it lands. */
    at: number
    shown: boolean
    onMaximize: () => void
    children: ReactElement
}

/** A pane's tab as a thing that drags and a place a dragged tab lands before. */
function DockTab({ kind, side, panel, title, at, shown, onMaximize, children }: DockTabProps) {
    const item = useDragItem({
        id: `${kind}:panel:${panel}`,
        data: { kind, label: title, compact: true, value: { panel } satisfies Carried },
    })
    const target = useDropTarget({ id: `${kind}:tab:${panel}`, data: { kind, label: title, value: { side, at, panel } satisfies Carried } })
    // The handle's own ref is left out: the tab inside, not this wrapper, has the focus a key starts from.
    const { ref: _activator, onKeyDown, ...handle } = item.handle
    return (
        <span
            ref={(node) => {
                item.ref(node)
                target.ref(node)
            }}
            data-slot="dock-layout-tab"
            data-panel={panel}
            data-dragging={item.dragging || undefined}
            {...handle}
            role={undefined}
            tabIndex={undefined}
            aria-pressed={undefined}
            aria-disabled={undefined}
            aria-describedby={undefined}
            aria-roledescription={undefined}
            // Heard before the tab's own keys: Space or Enter shows a tab, and on the shown one picks it up.
            onKeyDownCapture={(event) => {
                if (!shown && (event.key === 'Enter' || event.key === ' ')) return
                onKeyDown?.(event)
            }}
            onDoubleClick={onMaximize}
            className={cn('relative flex shrink-0 items-stretch', item.dragging && 'opacity-50')}
        >
            {children}
            {target.over && <span aria-hidden data-slot="dock-layout-insert" className="absolute inset-y-1 start-0 w-0.5 bg-primary" />}
        </span>
    )
}

interface FoldedStripProps {
    side: DockSide
    kind: string
    pane: DockPane
    byId: Map<string, DockPanel>
    name: string
    /** The open button's name; undefined where the app draws the button elsewhere. */
    openLabel: string | undefined
    onOpen: (panel?: string) => void
}

/** A folded pane: its open button, unless the app draws it elsewhere, and a button for each of its panels, at its edge. */
function FoldedStrip({ side, kind, pane, byId, name, openLabel, onOpen }: FoldedStripProps) {
    const target = useDropTarget({ id: `${kind}:pane:${side}`, data: { kind, label: name, value: { side } satisfies Carried } })
    const across = side === 'bottom'
    const OpenIcon = OPEN_ICON[side]
    return (
        <div
            ref={target.ref}
            role="toolbar"
            aria-label={name}
            aria-orientation={across ? 'horizontal' : 'vertical'}
            data-slot="dock-layout-strip"
            data-side={side}
            data-drop-over={target.over ? '' : undefined}
            className={cn(
                'flex shrink-0 items-center gap-0.5 bg-sidebar p-1',
                across ? 'flex-row border-t border-border' : 'flex-col',
                side === 'left' && 'border-e border-border',
                side === 'right' && 'border-s border-border',
                target.over && 'bg-hover outline-2 -outline-offset-2 outline-ring outline-solid',
            )}
        >
            {openLabel !== undefined && (
                <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    square
                    aria-label={openLabel}
                    title={openLabel}
                    className="text-muted-foreground"
                    onClick={() => onOpen()}
                >
                    <OpenIcon aria-hidden />
                </Button>
            )}
            {pane.panels.map((id) => {
                const panel = byId.get(id)
                return panel === undefined ? null : <StripTab key={id} kind={kind} side={side} panel={panel} onOpen={() => onOpen(id)} />
            })}
        </div>
    )
}

/** One panel in a folded pane's strip: its icon, or its title on its side, that opens the pane at it and drags. */
function StripTab({ kind, side, panel, onOpen }: { kind: string; side: DockSide; panel: DockPanel; onOpen: () => void }) {
    const data: DragData = { kind, label: panel.title, compact: true, value: { panel: panel.id } satisfies Carried }
    const item = useDragItem({ id: `${kind}:panel:${panel.id}`, data })
    // A strip's button drags by pointer and touch only: from the keyboard it opens the pane, whose tabs and menu move it.
    const pointerOnly = { onPointerDown: item.handle.onPointerDown, onTouchStart: item.handle.onTouchStart }
    const Icon = panel.icon
    const button = (
        <Button
            type="button"
            variant="ghost"
            size="xs"
            square={Icon !== undefined}
            aria-label={Icon === undefined ? undefined : panel.title}
            className={cn(
                'text-muted-foreground',
                Icon === undefined && side !== 'bottom' && 'h-auto px-0 py-2 text-2xs font-medium tracking-wide uppercase',
                Icon === undefined && side === 'left' && 'rotate-180',
                item.dragging && 'opacity-50',
            )}
            style={Icon === undefined && side !== 'bottom' ? { writingMode: 'vertical-rl' } : undefined}
            {...pointerOnly}
            ref={(node: HTMLElement | null) => {
                item.ref(node)
            }}
            onClick={onOpen}
        >
            {Icon === undefined ? panel.title : <Icon aria-hidden />}
        </Button>
    )
    if (Icon === undefined) return button
    return (
        <Tooltip>
            <TooltipTrigger render={button} />
            <TooltipContent side={side === 'left' ? 'right' : side === 'right' ? 'left' : 'top'}>{panel.title}</TooltipContent>
        </Tooltip>
    )
}

/** An empty pane's edge, shown while a tab is dragged, where it can be dropped to start that pane again. */
function DropEdge({ side, kind, label }: { side: DockSide; kind: string; label: string }) {
    const target = useDropTarget({ id: `${kind}:pane:${side}`, data: { kind, label, value: { side } satisfies Carried } })
    const across = side === 'bottom'
    return (
        <div
            ref={target.ref}
            data-slot="dock-layout-edge"
            data-side={side}
            data-drop-over={target.over ? '' : undefined}
            className={cn(
                'flex shrink-0 items-center justify-center bg-sidebar text-2xs text-muted-foreground',
                across ? 'h-8 border-t border-border' : 'w-8',
                side === 'left' && 'border-e border-border',
                side === 'right' && 'border-s border-border',
                target.over && 'bg-hover outline-2 -outline-offset-2 outline-ring outline-solid',
            )}
            style={across ? undefined : { writingMode: 'vertical-rl' }}
        >
            {label}
        </div>
    )
}

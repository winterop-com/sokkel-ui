'use client'

import { ChevronRight, Ellipsis, RotateCw, type LucideIcon } from 'lucide-react'
import {
    useCallback,
    useEffect,
    useId,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
    type CSSProperties,
    type PointerEvent as ReactPointerEvent,
    type ReactNode,
    type TouchEvent as ReactTouchEvent,
} from 'react'

import { cn } from '../lib/cn'
import type { DataAction } from './DataTable'
import type { DragData } from './DragDrop'
import type { TreeDropAt } from './tree-drag'
import { Button } from './ui/button'
import { Checkbox } from './ui/checkbox'
import { ContextMenu, ContextMenuContent, ContextMenuTrigger } from './ui/context-menu'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from './ui/dropdown-menu'
import { RowMenuItems } from './row-menu'
import { Spinner } from './ui/spinner'
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip'
import { TOOLTIP_DELAY } from './ui/tooltip.shared'
import { Highlight } from './Highlight'
import { composing } from '../lib/keys'
import { literalRanges } from '../lib/search'
import { useClamped } from '../hooks/use-clamped'
import { useWords } from '../lib/words'
import { pressOf, rangeSelect, type RangePress } from '../lib/range-select'
import {
    TREE_PART,
    canMoveTo,
    isBranch,
    labelTail,
    staleLoads,
    tabStop,
    tailStarts,
    treeAncestors,
    treeHolding,
    treeKeyTarget,
    treeLevel,
    treeMatches,
    visibleRows,
} from './Tree.shared'

export {
    TREE_MESSAGES,
    TREE_PART,
    TREE_WORDS,
    canMoveTo,
    childrenOf,
    dropPart,
    isBranch,
    labelTail,
    moveTreeNode,
    staleLoads,
    tabStop,
    tailStarts,
    treeAncestors,
    treeHolding,
    treeKeyTarget,
    treeLevel,
    treeMatches,
    treeNode,
    treePlace,
    treeTarget,
    treeTopTarget,
    visibleRows,
} from './Tree.shared'

/** One node of a tree: its id, its name, and the nodes under it. */
export interface TreeNode {
    id: string
    label: string
    /** A short fact at the right end of the row: a count or a code. */
    meta?: ReactNode
    /**
     * The nodes under this node. A list makes it a branch, also when the list is empty, such as an empty
     * folder. Without a list, it is a leaf.
     */
    children?: readonly TreeNode[]
    /** The node has children that are not in `children`. `loadChildren` of the tree loads them when the node first opens. */
    hasChildren?: boolean
    /** An icon before the label, such as a folder or a file. */
    icon?: LucideIcon
    /** The icon of an open branch in place of `icon`, such as an open folder. */
    openIcon?: LucideIcon
    /**
     * With false, the user cannot rename this row where `onRename` lets them rename the others. An example
     * is a group with a fixed name.
     */
    renamable?: boolean
}

/** The place of a node: the node and its ancestors, from the top level to its parent. */
export interface TreeTrail {
    node: TreeNode
    ancestors: readonly TreeNode[]
}

/**
 * The state of the load of a lazy node's children: in progress, complete or failed. After the end, it has
 * the `childrenVersion` of the request.
 */
export type TreeLoad =
    | { state: 'loading' }
    | { state: 'done'; children: readonly TreeNode[]; version?: string | number }
    | { state: 'failed'; version?: string | number }

/** The loaded children of each lazy node, by its id. */
export type TreeLoads = ReadonlyMap<string, TreeLoad>
// Defaults kept the same from render to render, so what is worked out from them is kept too.
const NO_IDS: readonly string[] = []
const NO_TRAILS: readonly TreeTrail[] = []

/**
 * A visible row: the node, its level, and its parent. A row with a `status` is under its node, for
 * children that still load or failed to load, or for an open branch without children. A row with a `trail`
 * is a search result.
 */
export interface TreeRow {
    node: TreeNode
    level: number
    parent: string | null
    status?: 'loading' | 'failed' | 'empty'
    trail?: TreeTrail
}

export interface TreeWords {
    /** The button at the end of a row that opens its menu. */
    actions: string
    loading: string
    failed: string
    retry: string
    searching: string
    searchFailed: string
    empty: string
    /** The row under an open branch without children. */
    emptyBranch: string
    /**
     * The announcement for a screen reader after a row moves from the keyboard. It gives the new branch
     * and the place, and the first place is 1.
     */
    moved: (item: string, into: string, place: number, count: number) => string
    /** The name of the top level in `moved`. */
    topLevel: string
    /** The name for a screen reader of the field that replaces a row's label during a rename. */
    rename: (item: string) => string
}

/**
 * A toggle at the end of a row, such as show or lock in the hierarchy of an editor. It is a muted button
 * with the name `label`. It has `icon` while the node's `value` is true (set), and `iconOff` (or else
 * `icon`) while it is false. It shows while the pointer is on the row or the row has the focus, and always
 * while it is set.
 */
export interface TreeRowToggle {
    id: string
    icon: LucideIcon
    iconOff?: LucideIcon
    label: string
    value: (node: TreeNode) => boolean
    onValueChange: (node: TreeNode, value: boolean) => void
}

/** The place of a dragged row relative to another row: before it, after it, or inside it (only for a branch). */
export type TreeDropPart = 'before' | 'after' | 'inside'

/**
 * The order in which an app keeps the levels of a tree, in addition to the order that the reader gives
 * them.
 *
 * `band` names the group of rows to which a node belongs in its level, such as folders before notes. A
 * node can go only among the rows of its own band. The tree does not offer a place beside a row of a
 * different band, and every place counts only among the band.
 *
 * `sorted` tells that the app itself sorts each band, by name or by date. A node can then go only into a
 * branch or to the top level. It can never go beside a row, or back into its current level.
 */
export interface TreeOrder {
    band?: (node: TreeNode) => string
    sorted?: boolean
}

/**
 * The new place of a node: the branch that it goes into (null for the top level), and its place among the
 * children there. The count leaves out the node itself.
 */
export interface TreeTarget {
    into: string | null
    index: number
}

/**
 * The direction in which a key moves a node. It is one place up or down in its level, into the branch
 * above it, or out beside its parent.
 */
export type TreeKeyMove = 'up' | 'down' | 'in' | 'out'

/** Rows beyond this many are drawn only while in view. */
const VIRTUAL_FROM = 200
/** Rows drawn above and below the view, so a quick scroll finds them ready. */
const OVERSCAN = 12

/** The nearest ancestor that scrolls, or null when the window does. */
function scroller(element: HTMLElement): HTMLElement | null {
    for (let node = element.parentElement; node !== null; node = node.parentElement) {
        const overflow = getComputedStyle(node).overflowY
        if (overflow === 'auto' || overflow === 'scroll') return node
    }
    return null
}

/** How far down the list the view starts, and how tall it is, in pixels. */
function viewOf(list: HTMLElement, box: HTMLElement | null): { start: number; height: number } {
    const top = box === null ? 0 : box.getBoundingClientRect().top
    const height = box === null ? window.innerHeight : box.clientHeight
    return { start: top - list.getBoundingClientRect().top, height }
}

/** A closed branch a row is dragged over opens after this many milliseconds, so a row can be moved deep in one drag. */
const OPEN_AFTER = 600

/** The text with every case-blind occurrence of the query marked. */
function Marked({ text, query }: { text: string; query: string }) {
    return <Highlight text={text} ranges={literalRanges(text, query)} />
}

/** Part of a label with the query's marks that fall in it. */
function MarkedPart({ text, from, to, query }: { text: string; from: number; to: number; query: string }) {
    const ranges = literalRanges(text, query)
        .map((range) => ({ start: Math.max(range.start, from) - from, end: Math.min(range.end, to) - from }))
        .filter((range) => range.end > range.start)
    return <Highlight text={text.slice(from, to)} ranges={ranges} />
}

/** The head's least room in a middle cut, in spacing steps: a row too narrow to keep the whole tail beside it cuts at the end. */
const HEAD_MIN_STEPS = 6
/**
 * The fewest characters of the head a middle cut keeps; one that would keep fewer cuts at the end, so
 * "Sc… field" never stands for a label. Kept low so a narrow series still shows the end that tells
 * its rows apart ("Harb… 147"); an app whose titles read better cut at the end passes `cut="end"`.
 */
const HEAD_MIN_CHARS = 4

function headMin(): number {
    const root = getComputedStyle(document.documentElement)
    const step = Number.parseFloat(root.getPropertyValue('--spacing')) * (Number.parseFloat(root.fontSize) || 16)
    return (Number.isFinite(step) && step > 0 ? step : 4) * HEAD_MIN_STEPS
}

let measuring: CanvasRenderingContext2D | null | undefined

/** A text's width in an element's font, or undefined where nothing can measure it. */
function textWidth(text: string, like: HTMLElement): number | undefined {
    // Only a context got is kept: where none can be had now, the next call asks again.
    if (measuring === undefined || measuring === null) {
        try {
            measuring = document.createElement('canvas').getContext('2d')
        } catch {
            measuring = null
        }
    }
    if (measuring === null) return undefined
    const style = getComputedStyle(like)
    measuring.font = style.font
    if ('letterSpacing' in measuring) measuring.letterSpacing = style.letterSpacing === 'normal' ? '0px' : style.letterSpacing
    return measuring.measureText(text).width
}

/** The most of a head, cut before its trailing spaces and given an ellipsis, that fits a width; undefined when the whole head fits or nothing can measure it. */
function headCut(head: string, room: number, like: HTMLElement): number | undefined {
    const whole = textWidth(head, like)
    if (whole === undefined || whole <= room) return undefined
    let fits = 1
    let over = head.length
    while (over - fits > 1) {
        const at = (fits + over) >> 1
        const width = textWidth(`${head.slice(0, at).trimEnd()}\u2026`, like)
        if (width !== undefined && width <= room) fits = at
        else over = at
    }
    return head.slice(0, fits).trimEnd().length || 1
}

/**
 * A row's label on one line, the query marked, cut with an ellipsis at its end or, with
 * `middle`, before its tail; a row too narrow to keep the whole tail beside `HEAD_MIN_CHARS` of the
 * head cuts at the end. A label cut short gives its whole text, and a trail's, in a tooltip under a
 * resting pointer and while its row has keyboard focus.
 */
function TreeLabel({ label, query, cut, trail }: { label: string; query: string; cut: 'end' | 'middle'; trail?: string }) {
    const [ref, clamped] = useClamped<HTMLSpanElement>()
    const [trailRef, trailClamped] = useClamped<HTMLSpanElement>()
    const split = cut === 'middle' ? labelTail(label) : 0
    // A shorter tail than the split, taken when the whole one leaves the head too little room.
    const [shorter, setShorter] = useState<{ label: string; at: number } | undefined>(undefined)
    const tail = shorter !== undefined && shorter.label === label ? shorter.at : split
    const [endCut, setEndCut] = useState(false)
    // Where the head is cut before its ellipsis, so the tail follows the ellipsis with no gap.
    const [headEnd, setHeadEnd] = useState<number | undefined>(undefined)
    const box = useRef<HTMLSpanElement>(null)
    const wrap = useRef<HTMLSpanElement | null>(null)
    const tailText = useRef<HTMLSpanElement>(null)
    const setWrap = useCallback(
        (node: HTMLSpanElement | null) => {
            wrap.current = node
            if (endCut) ref(node)
        },
        [endCut, ref],
    )
    useLayoutEffect(() => {
        const outer = box.current
        const tailNode = tailText.current
        if (split === 0 || outer === null || tailNode === null) return
        const measure = () => {
            // The room the label has, from the row and not from the label, which the cut narrows.
            const room = outer.clientWidth * (trail === undefined ? 1 : 2 / 3)
            if (room === 0) return
            // The longest tail that leaves the head its least room; measured in the tail's font, which the head shares.
            for (const at of tailStarts(label, split)) {
                const tailWidth = textWidth(label.slice(at), tailNode) ?? (at === tail ? tailNode.getBoundingClientRect().width : undefined)
                if (tailWidth === undefined || room < tailWidth + headMin()) continue
                const kept = headCut(label.slice(0, at), room - tailWidth - 0.5, tailNode)
                if (kept !== undefined && kept < HEAD_MIN_CHARS) continue
                setShorter(at === split ? undefined : { label, at })
                setEndCut(false)
                setHeadEnd(kept)
                return
            }
            setShorter(undefined)
            setEndCut(true)
            setHeadEnd(undefined)
        }
        measure()
        void document.fonts?.ready.then(measure)
        if (typeof ResizeObserver === 'undefined') return
        const observer = new ResizeObserver(measure)
        observer.observe(outer)
        return () => observer.disconnect()
    }, [split, tail, label, endCut, trail])
    const whole = trail === undefined ? label : `${label} \u2014 ${trail}`
    const cutShort = clamped || headEnd !== undefined || trailClamped
    const [hovered, setHovered] = useState(false)
    const [keyed, setKeyed] = useState(false)
    const [rowHovered, setRowHovered] = useState(false)
    // The row, not the label, takes the focus: its tooltip shows while the row has it from the keyboard.
    // A mouse resting anywhere on the row shows it too, after the tooltip's wait.
    useEffect(() => {
        const row = box.current?.closest<HTMLElement>('[role="treeitem"]')
        if (row === null || row === undefined) return
        const visible = () => {
            try {
                return row.matches(':focus-visible')
            } catch {
                return false
            }
        }
        const focus = () => setKeyed(visible())
        const blur = () => setKeyed(false)
        let wait: ReturnType<typeof setTimeout> | undefined
        const enter = (event: PointerEvent) => {
            if (event.pointerType !== 'mouse') return
            clearTimeout(wait)
            wait = setTimeout(() => setRowHovered(true), TOOLTIP_DELAY)
        }
        const leave = () => {
            clearTimeout(wait)
            setRowHovered(false)
        }
        row.addEventListener('focus', focus)
        row.addEventListener('blur', blur)
        row.addEventListener('pointerenter', enter)
        row.addEventListener('pointerleave', leave)
        return () => {
            clearTimeout(wait)
            row.removeEventListener('focus', focus)
            row.removeEventListener('blur', blur)
            row.removeEventListener('pointerenter', enter)
            row.removeEventListener('pointerleave', leave)
        }
    }, [])
    const tailPart = (
        <span ref={tailText}>
            <MarkedPart text={label} from={tail} to={label.length} query={query} />
        </span>
    )
    const text =
        tail === 0 ? (
            <span ref={ref} className="min-w-0 truncate">
                <Marked text={label} query={query} />
            </span>
        ) : endCut ? (
            <span ref={setWrap} className="min-w-0 truncate">
                <MarkedPart text={label} from={0} to={tail} query={query} />
                <span className="whitespace-pre">{tailPart}</span>
            </span>
        ) : (
            // The head is cut to the room the whole tail leaves it, its ellipsis right before the tail.
            <span ref={setWrap} className="flex min-w-0">
                <span ref={ref} className="min-w-0 truncate">
                    <MarkedPart text={label} from={0} to={headEnd ?? tail} query={query} />
                    {headEnd !== undefined && '\u2026'}
                </span>
                <span className="shrink-0 whitespace-pre">{tailPart}</span>
            </span>
        )
    return (
        <Tooltip
            disabled={!cutShort}
            open={cutShort && (hovered || rowHovered || keyed)}
            onOpenChange={(next, details) => {
                setHovered(next)
                if (next) return
                setKeyed(false)
                // Leaving the label for the rest of the row keeps the row's hover; Escape or a press ends it.
                if (details.reason !== 'trigger-hover') setRowHovered(false)
            }}
        >
            {/* `static` keeps the trigger's finger hit area off: the row is the target. */}
            <TooltipTrigger render={<span ref={box} className="static flex min-w-0 flex-1 items-baseline gap-1.5" />}>
                {/* Cut short, the row is named by its whole text, never by the cut a reader sees. */}
                {cutShort && <span className="sr-only">{whole}</span>}
                <span aria-hidden={cutShort || undefined} className="contents">
                    {trail === undefined ? text : <span className="flex max-w-2/3 min-w-0 shrink-0">{text}</span>}
                    {trail !== undefined && (
                        <span ref={trailRef} className="min-w-0 truncate text-xs text-muted-foreground">
                            {trail}
                        </span>
                    )}
                </span>
            </TooltipTrigger>
            <TooltipContent>{whole}</TooltipContent>
        </Tooltip>
    )
}

/**
 * The row's words fading out at its end, under the actions button, while the button shows: on hover,
 * on keyboard focus and while its menu is open. A row with a `meta` or toggles does not fade: these step
 * left of the button, and its words end before them.
 */
const ACTIONS_FADE =
    'in-[[role=treeitem]:is(:hover,:focus-visible,:has([data-popup-open]))]:[mask-image:linear-gradient(to_right,black_calc(100%-var(--spacing)*12),transparent_calc(100%-var(--spacing)*7))]'

/** What stands at the end of a row, its toggles or its `meta`, steps left of the actions button while it shows. */
const BESIDE_MENU = 'in-[[role=treeitem]:is(:hover,:focus-visible,:has([data-popup-open]))]:mr-6'

/** A row's label as a field while it is renamed: its text chosen, Enter or leaving keeps it, Escape drops it. */
function RenameField({
    label,
    name,
    refused,
    reasonId,
    onDone,
    onEdit,
}: {
    label: string
    name: string
    /** Why the name given was refused, which the row says under the field (at `reasonId`). */
    refused: string | null
    reasonId: string
    /** Hears the name kept, or null as it is dropped; once it settles the field closes, or stays open as the name is refused. */
    onDone: (name: string | null) => Promise<boolean>
    /** Hears the name being changed after a refusal. */
    onEdit: () => void
}) {
    const field = useRef<HTMLInputElement>(null)
    const busy = useRef(false)
    const finish = (value: string | null) => {
        if (busy.current) return
        busy.current = true
        void onDone(value).then((closed) => {
            // A kept or dropped name closes the field: it takes no more.
            if (!closed) busy.current = false
        })
    }
    return (
        <input
            ref={field}
            // The field takes the focus as it opens, as a rename does in a file manager.
            autoFocus
            data-no-drag
            aria-label={name}
            aria-invalid={refused !== null || undefined}
            aria-describedby={refused === null ? undefined : reasonId}
            defaultValue={label}
            onFocus={(event) => event.currentTarget.select()}
            onClick={(event) => event.stopPropagation()}
            onDoubleClick={(event) => event.stopPropagation()}
            onChange={onEdit}
            onKeyDown={(event) => {
                event.stopPropagation()
                if (composing(event)) return
                if (event.key === 'Enter') {
                    event.preventDefault()
                    finish(event.currentTarget.value)
                } else if (event.key === 'Escape') {
                    event.preventDefault()
                    finish(null)
                }
            }}
            onBlur={(event) => {
                // The focus handed back to the row, as a menu that started the rename closes, keeps the field open.
                const to = event.relatedTarget
                const row = event.currentTarget.closest('[role="treeitem"]')
                if (to instanceof Node && row !== null && row.contains(to)) {
                    requestAnimationFrame(() => field.current?.focus({ preventScroll: true }))
                    return
                }
                if (refused === null) finish(event.currentTarget.value)
            }}
            className={cn(
                'h-6 min-w-0 flex-1 rounded-sm border bg-field px-1 text-sm outline-none',
                refused === null ? 'border-primary' : 'border-critical',
            )}
        />
    )
}

/** The result of `onRename`: a reason that refuses the name, or nothing when the app keeps it. */
export type TreeRenameAnswer = string | null | undefined | void

/** What the menu of a row can do with its row. */
export interface TreeRowControl {
    /** Changes the label of the row to a field to rename it, as F2 does. It does nothing without `onRename`. */
    rename: () => void
}

type Found = { query: string; state: 'loading' | 'done' | 'failed'; trails: readonly TreeTrail[] }

export interface TreeProps {
    nodes: readonly TreeNode[]
    selectionMode?: 'single' | 'multiple' | 'none'
    selected?: readonly string[]
    onSelectedChange?: (ids: string[]) => void
    /**
     * How a plain press selects in `multiple` mode.
     *
     * - `toggle` (the default): each row has a checkbox, and a press adds or removes its row as the box
     *   does.
     * - `replace`: there are no boxes, and selected rows have the light tint of the single mode. A press
     *   or Enter selects only its row, as in the hierarchy of an editor.
     *
     * In both, Shift selects all rows from the last pressed row, in the shown order, and Cmd (Ctrl) adds
     * or removes one row.
     */
    selectionBehavior?: 'toggle' | 'replace'
    /**
     * Lets the user rename a row in place, with a double click, F2 or a menu item that calls `rename`.
     * Enter or a blur of the field keeps the new name, and Escape cancels it.
     *
     * To refuse the name, return a reason, at once or from a promise. A promise that rejects also refuses
     * it, with the message of its error. The field then stays open with the name and a mark, and shows the
     * reason under it.
     */
    onRename?: (id: string, name: string) => TreeRenameAnswer | Promise<TreeRenameAnswer>
    /**
     * Toggles at the end of each row, such as show and lock. They show on hover, and always while set. Tab
     * from the focused row goes to its toggles, Space or Enter changes one, and Shift+Tab goes back.
     */
    rowToggles?: readonly TreeRowToggle[]
    query?: string
    defaultExpanded?: readonly string[]
    /** Loads the children of a node with `hasChildren`. If the promise rejects, a row lets the user try again. */
    loadChildren?: (node: TreeNode) => Promise<readonly TreeNode[]>
    /**
     * The version of a node's children, such as a count or the time of their last change. When it changes,
     * the tree removes the children from `loadChildren` and loads them again. Thus a move, a rename or a
     * delete among them shows.
     */
    childrenVersion?: (node: TreeNode) => string | number | undefined
    /** Answers a query over the full hierarchy with each match and its ancestors. Without it, the query searches only the loaded nodes. */
    search?: (query: string) => Promise<readonly TreeTrail[]>
    /** The places of selected nodes that are not loaded yet, so that the parents above them show that they contain a selected node. */
    trails?: readonly TreeTrail[]
    /**
     * The items of a row's menu: rename, move, delete. A button at the end of the row or a right-click
     * opens it. With `onRename`, the row's `rename` changes its label to a field, so that a Rename item
     * renames in place.
     */
    actions?: (node: TreeNode, row: TreeRowControl) => DataAction[] | undefined
    /**
     * Lets the user move a row. A person can drag it into a branch, or beside any row to change the order
     * of a level. From the keyboard, Alt (Option) with the arrow keys moves it.
     *
     * The callback gets the node, the branch that it goes into (null for the top level), and its place
     * among the children there. The count leaves out the node itself. For an app that keeps its full tree,
     * `moveTreeNode` applies the move.
     */
    onMove?: (id: string, into: string | null, index: number) => void
    /**
     * Whether a node can go into a branch or the top level. This is in addition to the tree's own rule
     * that a node never goes into itself.
     */
    canMove?: (id: string, into: string | null) => boolean
    /**
     * Takes things that a person drags from another part inside the same `DragDrop`, such as the rows of a
     * list. The drop can be into a branch or beside a row. The callback gets the data of the thing, the
     * branch (null for the top level) and the place among its children.
     */
    onDrop?: (drag: DragData, into: string | null, index: number) => void
    /** The things from outside the tree that `onDrop` and `nodeOf` take. Without it, they take every one. */
    accepts?: (drag: DragData) => boolean
    /**
     * The node of the tree that a thing from another part represents, such as a note in a list beside the
     * tree. A drop on the tree then moves that node through `onMove`, and does not call `onDrop`. The
     * count of the place leaves out the node, as for a dragged row.
     */
    nodeOf?: (drag: DragData) => string | undefined
    /**
     * The order in which the app keeps each level, such as folders before notes (`band`) or sorted by name
     * (`sorted`). `onMove` then counts a place among the band of the node, and the tree never offers a
     * place that this order would change.
     */
    order?: TreeOrder
    /**
     * Why the user cannot select a node, or `undefined` when they can. An example is a place outside the
     * assignment of a form. Such a row is disabled: it is muted, with the reason at its end. A branch
     * still opens to show the rows under it.
     */
    unavailable?: (node: TreeNode) => string | undefined
    /**
     * Opens a closed branch when the user selects it with a press or Enter, as a file tree opens the
     * folder that it shows. The arrow of the branch still closes it. With false, only its arrow and the
     * right arrow key open a branch.
     */
    openOnChoose?: boolean
    /**
     * Where to cut a label that is too long for its row. `end` puts an ellipsis at its end. `middle` puts
     * it before the tail, which is the part from its last separator (": ", " - ", " / ", ", ") or its last
     * words. Thus the user can tell the labels of a series apart ("Survey: Sheet 170", "Survey: Sheet
     * 95"). A cut label shows its full text on hover.
     */
    cut?: 'end' | 'middle'
    words?: Partial<TreeWords>
    /** The name of the tree for a screen reader. */
    label: string
    className?: string
}

/**
 * A hierarchy that a reader opens one level at a time: regions, folders, teams. The up and down arrow keys
 * move through the visible rows. The right arrow key opens a branch, and the left one closes it or goes to
 * the parent. Enter or Space selects. With a `query`, every match shows under its ancestors, with the
 * matching text marked.
 *
 * `selectionMode` is `single` (select one row), `multiple` (several), or `none`. In `multiple` mode, Shift
 * with a press or the up and down arrow keys selects all rows from the last pressed row. This uses the
 * shown order. Cmd (Ctrl) with a press adds or removes one row, and Space does this from the keyboard.
 *
 * Each row has a checkbox, and a plain press changes it. With `selectionBehavior="replace"`, a plain press
 * or Enter selects only that row, as in the hierarchy of an editor.
 *
 * `onRename` lets the user rename a row in place, with a double click, F2 or a menu item that calls the
 * row's `rename`. A reason that it returns refuses the name and shows under the field. `rowToggles` adds
 * toggles such as show and lock at the end of each row. They show on hover and while set, and Tab from the
 * focused row goes to them.
 *
 * If a hierarchy is too large to give at once, mark a node with `hasChildren` and leave out `children`.
 * `loadChildren` then loads them when the node first opens. A loading row shows under it during the load,
 * and a row to try again if the load fails.
 *
 * `search` answers a query over the full hierarchy, loaded or not. Each match shows with its path, and a
 * selected match opens the tree down to it.
 *
 * With more than a few hundred visible rows, the tree draws only those in view of the nearest scrolling
 * box. Tens of thousands of rows thus stay smooth.
 *
 * A single selection can come from outside the tree, such as a place on a map beside it. The tree then
 * opens down to the selected node and scrolls to it.
 *
 * As a file tree, each node takes an `icon` (and an open branch its `openIcon`). `actions` gives each row
 * a menu, which a button at its end or a right-click opens. `onMove` lets a person drag a row into a
 * branch (on its middle) or beside a row (on its upper or lower edge). A line shows where it will go, and
 * a closed branch opens while a row is held over it.
 *
 * From the keyboard, Alt (Option) with an arrow key moves the focused row. The up and down keys move it by
 * one place in its level. The right key moves it into the branch above it, and the left key moves it out
 * beside its parent.
 *
 * A node never goes into itself or below itself, and `canMove` can refuse more places. Inside a `DragDrop`
 * around other parts, `onDrop` takes the things of those parts, such as files from a list into a folder.
 * `nodeOf` moves the node that a thing from another part represents. If an app has its own order in each
 * level, such as folders before files or every level by name, give it in `order`. The places then count in
 * that order, and the tree never offers a drop that the order would change.
 *
 * `unavailable` disables the rows that a reader cannot select and shows why on each one, such as the
 * places outside the assignment of a form. Their branches still open to show the rows under them.
 * `openOnChoose` opens a closed branch when the user selects it, as a file tree opens the folder that it
 * shows.
 *
 * An ellipsis cuts a label that is too long for its row, and the full text shows on hover. With `cut` as
 * `middle`, the end of the label stays in view, for a series of pages whose names are different only at
 * the end.
 */
export function Tree({
    nodes,
    selectionMode = 'single',
    selected = NO_IDS,
    onSelectedChange,
    selectionBehavior = 'toggle',
    onRename,
    rowToggles,
    query = '',
    defaultExpanded = NO_IDS,
    loadChildren,
    childrenVersion,
    search,
    trails = NO_TRAILS,
    actions,
    onMove,
    canMove,
    onDrop,
    accepts,
    nodeOf,
    order,
    unavailable,
    openOnChoose = false,
    cut = 'end',
    words: given,
    label,
    className,
}: TreeProps) {
    const words = useWords(TREE_PART, given)
    const [open, setOpen] = useState<Set<string>>(() => new Set(defaultExpanded))
    const [loads, setLoads] = useState<Map<string, TreeLoad>>(() => new Map())
    const asked = useRef(new Set<string>())
    const loader = useRef(loadChildren)
    const versioner = useRef(childrenVersion)
    const searcher = useRef(search)
    useEffect(() => {
        loader.current = loadChildren
        versioner.current = childrenVersion
        searcher.current = search
    })

    const needle = query.trim()
    const remote = search !== undefined && needle !== ''
    const [found, setFound] = useState<Found | null>(null)
    const [attempt, setAttempt] = useState(0)
    const [seen, setSeen] = useState<ReadonlyMap<string, TreeTrail>>(() => new Map())
    useEffect(() => {
        const ask = searcher.current
        if (!remote || ask === undefined) return
        let current = true
        setFound((before) => ({ query: needle, state: 'loading', trails: before?.trails ?? [] }))
        // A search that throws at once fails like one that rejects later.
        Promise.resolve()
            .then(() => ask(needle))
            .then(
                (answer) => {
                    if (current) setFound({ query: needle, state: 'done', trails: answer })
                },
                () => {
                    if (current) setFound((before) => ({ query: needle, state: 'failed', trails: before?.trails ?? [] }))
                },
            )
        return () => {
            current = false
        }
    }, [remote, needle, attempt])

    const matches = useMemo(() => (needle === '' || remote ? null : treeMatches(nodes, needle, loads)), [nodes, needle, remote, loads])
    const rows = useMemo<TreeRow[]>(
        () =>
            remote
                ? (found?.trails ?? []).map((trail) => ({ node: trail.node, level: 1, parent: null, trail }))
                : visibleRows(nodes, open, matches, loads),
        [remote, found, nodes, open, matches, loads],
    )
    const items = useMemo(() => rows.filter((row) => row.status === undefined), [rows])

    // Every open lazy node in view asks for its children once; a retry clears the refusal and asks again.
    useEffect(() => {
        const load = loader.current
        if (load === undefined) return
        for (const row of rows) {
            if (row.status !== 'loading' || asked.current.has(row.node.id)) continue
            const node = row.node
            asked.current.add(node.id)
            const version = versioner.current?.(node)
            setLoads((now) => new Map(now).set(node.id, { state: 'loading' }))
            // A load that throws at once fails like one that rejects later.
            Promise.resolve()
                .then(() => load(node))
                .then(
                    (children) => setLoads((now) => new Map(now).set(node.id, { state: 'done', children, version })),
                    () => setLoads((now) => new Map(now).set(node.id, { state: 'failed', version })),
                )
        }
    }, [rows])
    // Children loaded at a version the node has since moved on from are dropped, and load again.
    useEffect(() => {
        if (childrenVersion === undefined) return
        const stale = staleLoads(rows, loads, childrenVersion)
        if (stale.length === 0) return
        for (const id of stale) asked.current.delete(id)
        setLoads((now) => {
            const next = new Map(now)
            for (const id of stale) next.delete(id)
            return next
        })
    }, [rows, loads, childrenVersion])
    const retry = (id: string) => {
        asked.current.delete(id)
        setLoads((now) => {
            const next = new Map(now)
            next.delete(id)
            return next
        })
    }

    const [focus, setFocus] = useState<string | null>(null)
    // Whether a row holds the DOM focus, which keeps it drawn while scrolled out of the drawn rows.
    const [focused, setFocused] = useState(false)
    const list = useRef<HTMLUListElement>(null)
    const chosen = new Set(selected)
    const holding = useMemo(() => {
        if (selectionMode !== 'multiple') return new Set<string>()
        const picked = new Set(selected)
        const out = treeHolding(nodes, picked, loads)
        for (const trail of [...trails, ...seen.values()]) {
            if (picked.has(trail.node.id)) for (const ancestor of trail.ancestors) out.add(ancestor.id)
        }
        return out
    }, [nodes, selected, selectionMode, loads, trails, seen])
    const current = items.find((row) => row.node.id === focus) ?? items[0]

    // Only the rows in view are drawn once there are many, measured against the nearest scrolling box.
    const virtual = rows.length > VIRTUAL_FROM
    const [rowHeight, setRowHeight] = useState(32)
    const [view, setView] = useState({ start: 0, height: 800 })
    useLayoutEffect(() => {
        const element = list.current
        if (!virtual || element === null) return
        const box = scroller(element)
        const measure = () => {
            const row = element.querySelector<HTMLElement>('[role="treeitem"]')
            if (row !== null && row.offsetHeight > 0) setRowHeight(row.offsetHeight)
            const next = viewOf(element, box)
            setView((now) => (now.start === next.start && now.height === next.height ? now : next))
        }
        let frame = 0
        const later = () => {
            cancelAnimationFrame(frame)
            frame = requestAnimationFrame(measure)
        }
        measure()
        const target = box ?? window
        target.addEventListener('scroll', later, { passive: true })
        const observer = new ResizeObserver(later)
        observer.observe(box ?? document.documentElement)
        return () => {
            cancelAnimationFrame(frame)
            target.removeEventListener('scroll', later)
            observer.disconnect()
        }
    }, [virtual])
    const first = virtual ? Math.max(0, Math.floor(view.start / rowHeight) - OVERSCAN) : 0
    const last = virtual ? Math.min(rows.length, Math.ceil((view.start + view.height) / rowHeight) + OVERSCAN) : rows.length
    const shown = virtual ? rows.slice(first, Math.max(first, last)) : rows
    // The focused row scrolled out of the drawn rows stays drawn at its place, so the focus stays on it.
    const kept = virtual && focused && current !== undefined && !shown.includes(current) ? current : undefined
    const tabbed = kept ?? tabStop(shown, current)
    // The kept row stays in the rows' order, before or after those drawn, so it is never moved and never loses the focus.
    const keptAt = kept === undefined ? -1 : rows.indexOf(kept)
    const drawnRows = kept === undefined ? shown : keptAt < first ? [kept, ...shown] : [...shown, kept]

    /** Scrolls the nearest scrolling box until the row at `index` is in view. */
    const bringIntoView = useCallback(
        (index: number) => {
            const element = list.current
            if (!virtual || element === null) return
            const box = scroller(element)
            const { start, height } = viewOf(element, box)
            const top = index * rowHeight
            const by = top < start ? top - start : top + rowHeight > start + height ? top + rowHeight - start - height : 0
            if (by === 0) return
            if (box === null) window.scrollBy(0, by)
            else box.scrollTop += by
        },
        [virtual, rowHeight],
    )

    // Focus waits for its row to be drawn, which in a long tree comes after the scroll that reaches it.
    const pendingFocus = useRef<string | null>(null)
    useEffect(() => {
        const id = pendingFocus.current
        if (id === null) return
        const element = list.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`)
        if (element === null || element === undefined) return
        pendingFocus.current = null
        element.focus({ preventScroll: true })
    })

    // The choice is scrolled to once its row is drawn, and so is a search result chosen, once the
    // search is cleared and the tree has opened down to it.
    const [reveal, setReveal] = useState<string | null>(selectionMode === 'single' ? (selected[0] ?? null) : null)
    useEffect(() => {
        if (reveal === null || remote) return
        const index = rows.findIndex((row) => row.status === undefined && row.node.id === reveal)
        if (index === -1) return
        setReveal(null)
        setFocus(reveal)
        // Only a scrolling box around the tree moves, never the page it stands on.
        const element = list.current
        const box = element === null ? null : scroller(element)
        if (element === null || box === null) return
        const { start, height } = viewOf(element, box)
        const drawn = element.querySelector<HTMLElement>(`[data-id="${CSS.escape(reveal)}"]`)
        const top = drawn === null ? index * rowHeight : drawn.getBoundingClientRect().top - element.getBoundingClientRect().top
        const tall = drawn?.offsetHeight ?? rowHeight
        if (top < start || top + tall > start + height) box.scrollTop += top - start - (height - tall) / 2
    }, [reveal, remote, rows, rowHeight])

    // The first choice, and one that changes from outside, opens the levels above it and is scrolled
    // to, once the tree holds the node: a choice not loaded yet is opened to when it arrives.
    const choice = selectionMode === 'single' ? (selected[0] ?? null) : null
    const lastChoice = useRef<string | null>(null)
    useEffect(() => {
        if (choice === lastChoice.current) return
        if (choice === null) {
            lastChoice.current = null
            return
        }
        const above = treeAncestors(nodes, choice, loads)
        if (above === null) return
        lastChoice.current = choice
        setOpen((now) => (above.every((id) => now.has(id)) ? now : new Set([...now, ...above])))
        setReveal(choice)
    }, [choice, nodes, loads])

    // A level that did not load, once closed, forgets the refusal and asks again when opened.
    const toggle = (id: string, to?: boolean) => {
        if (!(to ?? !open.has(id)) && loads.get(id)?.state === 'failed') retry(id)
        setOpen((now) => {
            const next = new Set(now)
            if (to ?? !next.has(id)) next.add(id)
            else next.delete(id)
            return next
        })
    }
    const [dropAt, setDropAt] = useState<TreeDropAt | undefined>(undefined)
    const show = useCallback(
        (at: TreeDropAt | undefined) => setDropAt((now) => (now?.id === at?.id && now?.part === at?.part ? now : at)),
        [],
    )
    const opening = useRef<{ id: string; timer: number } | null>(null)
    const stopOpening = () => {
        if (opening.current !== null) window.clearTimeout(opening.current.timer)
        opening.current = null
    }
    useEffect(() => stopOpening, [])
    /** A closed branch a row is held inside opens after a moment; null lets go of it. */
    const hold = (id: string | null) => {
        if (id === null || matches !== null || open.has(id)) return stopOpening()
        if (opening.current?.id === id) return
        stopOpening()
        opening.current = { id, timer: window.setTimeout(() => toggle(id, true), OPEN_AFTER) }
    }
    const drag = useTreeDrag(onMove !== undefined || onDrop !== undefined)
    const [said, setSaid] = useState('')
    /** Moves the focused row by a key, the focus staying on it. */
    const keyMove = (row: TreeRow, by: TreeKeyMove) => {
        if (onMove === undefined || row.trail !== undefined || matches !== null) return false
        const id = row.node.id
        const target = treeKeyTarget(nodes, id, by, loads, order)
        if (target === undefined || !canMoveTo(nodes, id, target, loads, order) || canMove?.(id, target.into) === false) return true
        if (target.into !== null) toggle(target.into, true)
        pendingFocus.current = id
        onMove(id, target.into, target.index)
        const band = order?.band?.(row.node)
        const level = (treeLevel(nodes, target.into, loads) ?? []).filter((node) => band === undefined || order?.band?.(node) === band)
        const count = level.some((node) => node.id === id) ? level.length : level.length + 1
        const parent =
            target.into === null ? words.topLevel : (items.find((each) => each.node.id === target.into)?.node.label ?? target.into)
        setSaid(words.moved(row.node.label, parent, target.index + 1, count))
        return true
    }

    // The row a Shift press counts its run from.
    const anchor = useRef<string | null>(null)
    const boxed = selectionMode === 'multiple' && selectionBehavior === 'toggle'
    /** Chooses a row by a press: with checkboxes a plain press flips its box, Shift adds the run to the choice. */
    const pick = (row: TreeRow, press: RangePress) => {
        const id = row.node.id
        if (selectionMode === 'none' || onSelectedChange === undefined) return
        if (unavailable?.(row.node) !== undefined && !chosen.has(id)) return
        if (selectionMode === 'single') {
            onSelectedChange([id])
            return
        }
        const order = items.map((each) => each.node.id)
        const next = rangeSelect(
            order,
            { selected: [...selected], anchor: anchor.current },
            id,
            boxed ? { range: press.range, toggle: true } : press,
        )
        anchor.current = next.anchor
        // A run passes over the rows that cannot be chosen.
        const shut = new Set(items.filter((each) => unavailable?.(each.node) !== undefined).map((each) => each.node.id))
        onSelectedChange(next.selected.filter((each) => !shut.has(each) || chosen.has(each)))
    }
    /** Moves the focus a row up or down with Shift, the run from the anchor following it. */
    const extend = (from: TreeRow, to: TreeRow) => {
        if (anchor.current === null || !items.some((each) => each.node.id === anchor.current)) anchor.current = from.node.id
        move(to)
        pick(to, { range: true })
    }
    const [renaming, setRenaming] = useState<string | null>(null)
    const [refusal, setRefusal] = useState<string | null>(null)
    const refusalId = useId()
    const rename = (row: TreeRow) => {
        if (onRename !== undefined && row.trail === undefined && row.node.renamable !== false) {
            setRefusal(null)
            setRenaming(row.node.id)
        }
    }
    /** Ends a rename: false while the name is refused and the field stays open. */
    const renamed = async (row: TreeRow, name: string | null): Promise<boolean> => {
        const next = name?.trim() ?? ''
        if (next !== '' && next !== row.node.label && onRename !== undefined) {
            let answer: TreeRenameAnswer
            try {
                answer = await onRename(row.node.id, next)
            } catch (error) {
                answer = error instanceof Error ? error.message : String(error)
            }
            if (typeof answer === 'string' && answer !== '') {
                setRefusal(answer)
                return false
            }
        }
        setRenaming(null)
        setRefusal(null)
        pendingFocus.current = row.node.id
        return true
    }

    const choose = (row: TreeRow, press: RangePress = {}) => {
        const id = row.node.id
        if (row.trail !== undefined) {
            const trail = row.trail
            setSeen((now) => new Map(now).set(id, trail))
            setOpen((now) => new Set([...now, ...trail.ancestors.map((ancestor) => ancestor.id)]))
            setReveal(id)
        }
        if (openOnChoose && matches === null && row.trail === undefined && isBranch(row.node, loads) && !open.has(id)) toggle(id, true)
        pick(row, press)
    }
    const move = (row: TreeRow) => {
        setFocus(row.node.id)
        pendingFocus.current = row.node.id
        bringIntoView(rows.indexOf(row))
        list.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(row.node.id)}"]`)?.focus()
    }
    const parentRow = (row: TreeRow) => items.find((each) => each.node.id === row.parent)

    const note = remote
        ? found === null || (found.state === 'loading' && found.trails.length === 0)
            ? 'searching'
            : found.state === 'failed'
              ? 'searchFailed'
              : found.state === 'done' && found.trails.length === 0
                ? 'empty'
                : null
        : needle !== '' && rows.length === 0
          ? 'empty'
          : null

    /** A row as drawn: a status row under a level still loading or refused, or a node; `place` sets it apart, at its place. */
    const rowFor = (row: TreeRow, place?: CSSProperties) => {
        const indent = { paddingLeft: `calc(${row.level - 1} * 1rem + 0.25rem)` }
        if (row.status !== undefined) {
            return (
                <li
                    key={`${row.node.id}:status`}
                    role="none"
                    style={indent}
                    className="flex h-8 shrink-0 items-center gap-1.5 pr-2 text-muted-foreground select-none"
                >
                    {row.status === 'loading' ? (
                        <>
                            <span className="flex size-5 shrink-0 items-center justify-center">
                                <Spinner className="size-3.5" aria-label={words.loading} />
                            </span>
                            <span className="truncate">{words.loading}</span>
                        </>
                    ) : row.status === 'failed' ? (
                        <>
                            <span className="size-5 shrink-0" aria-hidden />
                            <span className="min-w-0 flex-1 truncate text-critical">{words.failed}</span>
                            <button
                                type="button"
                                onClick={() => retry(row.node.id)}
                                className="flex shrink-0 items-center gap-1 rounded-sm text-xs text-foreground hover:underline focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid"
                            >
                                <RotateCw className="size-3.5" aria-hidden />
                                {words.retry}
                            </button>
                        </>
                    ) : (
                        <>
                            <span className="size-5 shrink-0" aria-hidden />
                            <span className="truncate">{words.emptyBranch}</span>
                        </>
                    )}
                </li>
            )
        }
        const branch = row.trail === undefined && isBranch(row.node, loads)
        const expanded = matches !== null || open.has(row.node.id)
        const isChosen = chosen.has(row.node.id)
        const shut = unavailable?.(row.node)
        const menu = actions?.(row.node, { rename: () => rename(row) })
        const Icon = branch && expanded ? (row.node.openIcon ?? row.node.icon) : row.node.icon
        const toggled = rowToggles !== undefined && rowToggles.length > 0 && row.trail === undefined
        const movable = onMove !== undefined && row.trail === undefined
        const at = dropAt?.id === row.node.id ? dropAt.part : undefined
        const draw = (dragProps: TreeRowDragProps = {}) => (
            <li
                key={row.node.id}
                {...dragProps}
                data-id={row.node.id}
                data-drop={at}
                role="treeitem"
                aria-level={row.level}
                aria-expanded={branch ? expanded : undefined}
                aria-selected={selectionMode === 'none' ? undefined : isChosen}
                aria-disabled={shut !== undefined || undefined}
                tabIndex={row === tabbed ? 0 : -1}
                onFocus={() => {
                    setFocus(row.node.id)
                    setFocused(true)
                }}
                onBlur={() => setFocused(false)}
                onClick={(event) => {
                    // A press on the row's checkbox flips it, as Cmd (Ctrl) does.
                    const box = event.target instanceof Element && event.target.closest('[data-slot="tree-check"]') !== null
                    choose(row, box ? { toggle: true } : pressOf(event))
                }}
                onDoubleClick={(event) => {
                    if (event.target instanceof Element && event.target.closest('button, input') !== null) return
                    rename(row)
                }}
                style={place === undefined ? indent : { ...indent, ...place }}
                className={cn(
                    'group/row relative flex h-8 shrink-0 cursor-default items-center gap-1.5 rounded-md pr-2 outline-none select-none hover:bg-hover focus-visible:ring-focus focus-visible:ring-ring focus-visible:ring-inset',
                    (selectionMode === 'single' || (selectionMode === 'multiple' && !boxed)) &&
                        isChosen &&
                        'bg-primary/12 font-medium text-primary-ink hover:bg-primary/18',
                    at === 'inside' && 'ring-2 ring-ring ring-inset',
                    dragProps['data-dragging'] === true && 'opacity-40',
                    shut !== undefined && !isChosen && 'text-muted-foreground',
                )}
            >
                {(at === 'before' || at === 'after') && (
                    <span
                        aria-hidden
                        style={{ left: indent.paddingLeft }}
                        className={cn(
                            'pointer-events-none absolute right-0 h-0.5 rounded-full bg-primary',
                            at === 'before' ? '-top-px' : '-bottom-px',
                        )}
                    />
                )}
                {branch ? (
                    <button
                        type="button"
                        tabIndex={-1}
                        aria-hidden
                        onClick={(event) => {
                            event.stopPropagation()
                            if (matches === null) toggle(row.node.id)
                        }}
                        className="flex size-5 shrink-0 items-center justify-center rounded-sm text-muted-foreground hover:text-foreground"
                    >
                        <ChevronRight className={cn('size-3.5 transition-transform', expanded && 'rotate-90')} />
                    </button>
                ) : (
                    <span className="size-5 shrink-0" aria-hidden />
                )}
                {Icon !== undefined && <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />}
                {boxed && (
                    <span data-slot="tree-check" className="flex shrink-0">
                        <Checkbox
                            checked={isChosen}
                            indeterminate={!isChosen && holding.has(row.node.id)}
                            disabled={shut !== undefined && !isChosen}
                            tabIndex={-1}
                            aria-hidden
                            className="pointer-events-none"
                        />
                    </span>
                )}
                {/* With actions, the row's end fades out under the menu button while it shows, so the label keeps the whole width otherwise. */}
                <span
                    className={cn(
                        'flex min-w-0 flex-1 items-center gap-1.5',
                        menu !== undefined && !toggled && row.node.meta === undefined && ACTIONS_FADE,
                    )}
                >
                    {renaming === row.node.id ? (
                        <RenameField
                            label={row.node.label}
                            name={words.rename(row.node.label)}
                            refused={refusal}
                            reasonId={refusalId}
                            onDone={(name) => renamed(row, name)}
                            onEdit={() => setRefusal(null)}
                        />
                    ) : (
                        <TreeLabel
                            label={row.node.label}
                            query={needle}
                            cut={cut}
                            trail={row.trail?.ancestors.map((ancestor) => ancestor.label).join(' / ')}
                        />
                    )}
                    {shut !== undefined && (
                        <span title={shut} className="max-w-1/2 min-w-0 shrink truncate text-xs text-muted-foreground">
                            {shut}
                        </span>
                    )}
                </span>
                {row.node.meta !== undefined && (
                    <span
                        className={cn('shrink-0 text-xs text-muted-foreground tabular-nums', menu !== undefined && !toggled && BESIDE_MENU)}
                    >
                        {row.node.meta}
                    </span>
                )}
                {toggled && (
                    <span data-no-drag className={cn('flex shrink-0 items-center', menu !== undefined && BESIDE_MENU)}>
                        {rowToggles.map((toggle) => {
                            const on = toggle.value(row.node)
                            const Glyph = on ? toggle.icon : (toggle.iconOff ?? toggle.icon)
                            return (
                                <Button
                                    key={toggle.id}
                                    variant="ghost"
                                    size="xs"
                                    square
                                    // In the tab order after the focused row only, as the tree's one stop leads on to them.
                                    tabIndex={row === tabbed ? 0 : -1}
                                    aria-label={toggle.label}
                                    aria-pressed={on}
                                    data-slot="tree-toggle"
                                    onClick={(event) => {
                                        event.stopPropagation()
                                        toggle.onValueChange(row.node, !on)
                                    }}
                                    onDoubleClick={(event) => event.stopPropagation()}
                                    className={cn(
                                        'text-muted-foreground hover:text-foreground',
                                        !on &&
                                            'opacity-0 group-hover/row:opacity-100 group-focus-visible/row:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100',
                                    )}
                                >
                                    <Glyph aria-hidden />
                                </Button>
                            )
                        })}
                    </span>
                )}
                {/* A refused name is said under the field, over the rows below, outside the label's fade. */}
                {renaming === row.node.id && refusal !== null && (
                    <span
                        id={refusalId}
                        role="alert"
                        style={{ left: indent.paddingLeft }}
                        className="absolute top-full right-1 z-10 -mt-0.5 rounded-sm border border-critical bg-popover px-1.5 py-1 text-xs font-normal whitespace-normal text-critical-ink shadow-pop"
                    >
                        {refusal}
                    </span>
                )}
                {menu !== undefined && (
                    <DropdownMenu>
                        <DropdownMenuTrigger
                            render={
                                <Button
                                    variant="ghost"
                                    size="xs"
                                    square
                                    tabIndex={-1}
                                    data-no-drag
                                    aria-label={words.actions}
                                    className="pointer-events-none absolute right-1 opacity-0 group-hover/row:pointer-events-auto group-hover/row:opacity-100 group-focus-visible/row:pointer-events-auto group-focus-visible/row:opacity-100 focus-visible:pointer-events-auto focus-visible:opacity-100 data-popup-open:pointer-events-auto data-popup-open:opacity-100"
                                />
                            }
                            onClick={(event) => event.stopPropagation()}
                        >
                            <Ellipsis aria-hidden />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                            <RowMenuItems actions={menu} kind="dropdown" />
                        </DropdownMenuContent>
                    </DropdownMenu>
                )}
            </li>
        )
        const item =
            drag === undefined || row.trail !== undefined ? (
                draw()
            ) : (
                <drag.TreeDragRow key={row.node.id} row={row} movable={movable}>
                    {draw}
                </drag.TreeDragRow>
            )
        if (menu === undefined) return item
        return (
            <ContextMenu key={row.node.id}>
                <ContextMenuTrigger render={item} />
                <ContextMenuContent className="w-48">
                    <RowMenuItems actions={menu} kind="context" />
                </ContextMenuContent>
            </ContextMenu>
        )
    }

    const tree = (root?: (element: HTMLElement | null) => void) => (
        <>
            <ul
                ref={(element) => {
                    list.current = element
                    root?.(element)
                }}
                role="tree"
                aria-label={label}
                aria-multiselectable={selectionMode === 'multiple' || undefined}
                aria-busy={(remote && found?.state === 'loading') || undefined}
                data-drop={dropAt?.id === null ? '' : undefined}
                className={cn(
                    'flex flex-col text-sm',
                    virtual && 'relative',
                    dropAt?.id === null && 'rounded-md ring-2 ring-ring ring-inset',
                    className,
                )}
                style={virtual ? { height: rows.length * rowHeight, paddingTop: first * rowHeight } : undefined}
                onKeyDown={(event) => {
                    if (current === undefined || !(event.target as HTMLElement).matches('[role="treeitem"]')) return
                    const index = items.indexOf(current)
                    const branch = current.trail === undefined && isBranch(current.node, loads)
                    const expanded = matches !== null || open.has(current.node.id)
                    if (event.altKey && event.key.startsWith('Arrow') && onMove !== undefined) {
                        const by = ({ ArrowUp: 'up', ArrowDown: 'down', ArrowRight: 'in', ArrowLeft: 'out' } as const)[event.key]
                        if (by === undefined || !keyMove(current, by)) return
                    } else if (event.shiftKey && selectionMode === 'multiple' && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
                        const to = items[index + (event.key === 'ArrowDown' ? 1 : -1)]
                        if (to !== undefined) extend(current, to)
                    } else if (event.key === 'F2' && onRename !== undefined && current.trail === undefined) rename(current)
                    else if (event.key === 'ArrowDown' && index < items.length - 1) move(items[index + 1])
                    else if (event.key === 'ArrowUp' && index > 0) move(items[index - 1])
                    else if (event.key === 'Home' && items.length > 0) move(items[0])
                    else if (event.key === 'End' && items.length > 0) move(items[items.length - 1])
                    else if (event.key === 'ArrowRight' && branch && !expanded) toggle(current.node.id, true)
                    else if (
                        event.key === 'ArrowRight' &&
                        branch &&
                        index < items.length - 1 &&
                        items[index + 1].parent === current.node.id
                    )
                        move(items[index + 1])
                    else if (event.key === 'ArrowLeft' && branch && expanded && matches === null) toggle(current.node.id, false)
                    else if (event.key === 'ArrowLeft' && current.parent !== null) {
                        const parent = parentRow(current)
                        if (parent !== undefined) move(parent)
                    } else if (event.key === ' ' && selectionMode === 'multiple') choose(current, { toggle: true })
                    else if (event.key === 'Enter' || event.key === ' ') choose(current)
                    else return
                    event.preventDefault()
                }}
            >
                {drawnRows.map((row) =>
                    row === kept ? rowFor(row, { position: 'absolute', top: keptAt * rowHeight, left: 0, right: 0 }) : rowFor(row),
                )}
            </ul>
            {note === 'searchFailed' ? (
                <div className="flex min-h-9 items-center gap-2 px-2 py-2 text-sm text-muted-foreground">
                    <span className="min-w-0 flex-1 text-critical">{words.searchFailed}</span>
                    <button
                        type="button"
                        onClick={() => setAttempt((count) => count + 1)}
                        className="flex shrink-0 items-center gap-1 rounded-sm text-xs text-foreground hover:underline focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid"
                    >
                        <RotateCw className="size-3.5" aria-hidden />
                        {words.retry}
                    </button>
                </div>
            ) : note === 'searching' ? (
                <p className="flex min-h-9 items-center gap-2 px-2 py-2 text-sm text-muted-foreground">
                    <Spinner className="size-3.5" aria-label={words.searching} />
                    {words.searching}
                </p>
            ) : note === 'empty' ? (
                <p className="px-2 py-6 text-center text-sm text-muted-foreground">{words.empty}</p>
            ) : null}
            {onMove !== undefined && (
                <span aria-live="polite" className="sr-only">
                    {said}
                </span>
            )}
        </>
    )
    if (drag === undefined) return tree()
    return (
        <drag.TreeDragArea
            nodes={nodes}
            loads={loads}
            label={label}
            searching={matches !== null}
            onMove={onMove}
            canMove={canMove}
            onDrop={onDrop}
            accepts={accepts}
            nodeOf={nodeOf}
            order={order}
            show={show}
            hold={hold}
        >
            {tree}
        </drag.TreeDragArea>
    )
}

/** The props of a row from the drag layer: its element, the press that starts a drag, and whether a person drags it now. */
export interface TreeRowDragProps {
    ref?: (element: HTMLElement | null) => void
    onPointerDown?: (event: ReactPointerEvent<HTMLElement>) => void
    onTouchStart?: (event: ReactTouchEvent<HTMLElement>) => void
    'data-dragging'?: true
}

type TreeDragModule = typeof import('./tree-drag')
let treeDrag: TreeDragModule | undefined
let treeDragLoad: Promise<TreeDragModule> | undefined

/** The tree's drag layer, fetched the first time a tree that moves rows is drawn, so a tree that only picks never carries the drag engine. */
function useTreeDrag(wanted: boolean): TreeDragModule | undefined {
    const [loaded, setLoaded] = useState(treeDrag)
    useEffect(() => {
        if (!wanted || loaded !== undefined) return
        let live = true
        treeDragLoad ??= import('./tree-drag').then(
            (module) => (treeDrag = module),
            (error: unknown) => {
                treeDragLoad = undefined
                throw error
            },
        )
        treeDragLoad.then(
            (module) => {
                if (live) setLoaded(module)
            },
            () => undefined,
        )
        return () => {
            live = false
        }
    }, [wanted, loaded])
    return wanted ? (loaded ?? treeDrag) : undefined
}

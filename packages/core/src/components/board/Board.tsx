'use client'

import type { DragEndEvent, DragMoveEvent } from '@dnd-kit/core'
import { ChevronRight } from 'lucide-react'
import {
    Children,
    createContext,
    useContext,
    useId,
    useRef,
    useState,
    type CSSProperties,
    type ElementType,
    type HTMLAttributes,
    type ReactNode,
} from 'react'

import { cn } from '../../lib/cn'
import { useWords } from '../../lib/words'
import { DragDrop, DragGrip, useDragItem, useDropTarget, type DragData, type DragGripProps, type DragHandleProps } from '../DragDrop'
import { dragData, joinHandlers, dragPoint } from '../DragDrop.shared'
import { BOARD_ALIGN, BOARD_GRIP_PART, BOARD_LANE_PART, columnLanding, landingBefore, type BoardAlign } from './Board.shared'

export { BOARD_ALIGN, type BoardAlign } from './Board.shared'

export {
    BOARD_GRIP_MESSAGES,
    BOARD_GRIP_PART,
    BOARD_GRIP_WORDS,
    BOARD_LANE_PART,
    BOARD_LANE_WORDS,
    columnLanding,
    landingBefore,
} from './Board.shared'

/** The drop of a card: the card, the zone that it leaves, the zone that it lands in, and its place there. */
export interface BoardMove {
    card: string
    from: string
    to: string
    /** The card after the landing place, or null for the end of the zone. */
    before: string | null
    /** The place of the card among the zone's other cards. */
    index: number
}

/** The dragged card and where it would land. */
export interface BoardDragState {
    card: string
    /** The zone that the card would land in. It is null where the card would go back, as over its own place or a refused place. */
    zone: string | null
    before: string | null
}

/** A dragged column and where it would land. This is beside the column `at`, or back in its place while `at` is null. */
export interface BoardColumnDragState {
    column: string
    at: string | null
    side: 'before' | 'after'
}

interface BoardScope {
    kind: string
    drag: BoardDragState | null
    /** What columns drag as, while the board moves them. */
    columnKind: string | null
    columnDrag: BoardColumnDragState | null
}

const BoardContext = createContext<BoardScope | null>(null)
const ZoneContext = createContext<{ id: string; locked: boolean } | null>(null)

/** Gives the dragged card and where it would land, so that a card or a zone can draw itself. */
export function useBoardDrag(): BoardDragState | null {
    return useContext(BoardContext)?.drag ?? null
}

/** Gives the drop zone of a card. */
export function useBoardZone(): string | null {
    return useContext(ZoneContext)?.id ?? null
}

/** Gives the dragged column and where it would land, so that a column can draw itself. */
export function useBoardColumnDrag(): BoardColumnDragState | null {
    return useContext(BoardContext)?.columnDrag ?? null
}

/** Gives the drag kind of the columns in the nearest `Board`, or null where the board does not move them. */
export function useBoardColumnKind(): string | null {
    return useContext(BoardContext)?.columnKind ?? null
}

/** What a card or a zone hands the drag about itself. */
interface Place {
    card?: string
    zone: string
}

export interface BoardProps {
    onMove?: (move: BoardMove) => void
    /**
     * Whether a card can land in the place of a move. A refused place shows no line, and a card dropped
     * there goes back. A locked zone or column refuses every card without this function.
     */
    canDrop?: (move: BoardMove) => boolean
    /**
     * Moves a column from one place to another among the board's `BoardColumn`s. Both places count from
     * 0, in the order on the screen. With it, the user drags a column by its head. From the keyboard, the
     * user picks up the grip in the head, and the arrows move the column beside the next one. A locked
     * column keeps its place, and no column moves across it. The board keeps no order of its own.
     */
    onColumnMove?: (from: number, to: number) => void
    /** The width of a column, and of a cell in a lane. */
    columnWidth?: string
    /**
     * Shows the board in lanes. The children are then a `BoardHeads` and the `BoardLane`s, one below the
     * other, with a gap of 4. Without it, the children are the columns, side by side, with a gap of 12
     * and as tall as the board.
     */
    lanes?: boolean
    /**
     * The height of the columns. With `stretch` (the default), each column is as tall as the board. On a
     * board with no set height, each is as tall as the tallest column. With `start`, each column is only
     * as tall as its cards.
     */
    align?: BoardAlign
    children: ReactNode
    className?: string
}

/**
 * A board of cards in drop zones, for columns or lanes. The columns are side by side, with a gap of 12,
 * and as tall as the board. With `lanes`, the column heads and the lanes are one below the other. The
 * board scrolls sideways when its content is too wide. The user moves cards by drag and drop.
 *
 * - A mouse starts a drag after it moves a few pixels with the button down.
 * - A finger must first stay still for a moment, so that a swipe still scrolls.
 * - From the keyboard, Space or Enter on the grip picks up a card, and the arrows move it between cards
 *   and columns.
 *
 * During a drag, a copy of the card follows the pointer, and the card itself fades in its place. A line
 * shows where the card would land, and the board scrolls when the pointer is near an edge. Escape cancels
 * the drag. On release, `onMove` gives the landing place. The board keeps no order of its own, so the app
 * must move the card in its state.
 *
 * Cards are `BoardCard`s, or any content in a `BoardItem`, inside a `BoardDrop`. A press on an element
 * with `data-no-drag` inside a card, such as its menu, does not start a drag. A `locked` card stays in
 * its place, and no card leaves or enters a `locked` zone or column. `canDrop` refuses any other place,
 * and no line shows there.
 */
export function Board({
    onMove,
    canDrop,
    onColumnMove,
    columnWidth = '18rem',
    lanes = false,
    align = 'stretch',
    children,
    className,
}: BoardProps) {
    const kind = useId()
    const columnKind = `${kind}:column`
    const root = useRef<HTMLDivElement>(null)
    const [drag, setDrag] = useState<BoardDragState | null>(null)
    const target = useRef<BoardDragState | null>(null)
    const [columnDrag, setColumnDrag] = useState<BoardColumnDragState | null>(null)
    const columnTarget = useRef<BoardColumnDragState | null>(null)

    /** The move a card would make landing before `before` in `zone`. */
    const moveOf = (card: DragData, zone: string, before: string | null): BoardMove => {
        const held = (card.value as Place).card ?? ''
        const others = cardsIn(root.current, zone).filter((each) => each !== held)
        const index = before === null ? others.length : others.indexOf(before)
        return { card: held, from: (card.value as Place).zone, to: zone, before, index }
    }

    /** Where the card would land now: in the zone under it, before the card it is above; nowhere over its own place or a refused one. */
    const aim = (event: DragMoveEvent | DragEndEvent): BoardDragState | null => {
        const card = dragData(event.active)
        if (card?.kind !== kind) return null
        const held = (card.value as Place).card ?? ''
        const over = dragData(event.over)
        const nowhere = { card: held, zone: null, before: null }
        if (event.over === null || over?.kind !== kind) return nowhere
        const place = over.value as Place
        if (place.card === held) return nowhere
        let before: string | null = null
        if (place.card !== undefined) {
            const box = event.over.rect
            const point = dragPoint(event)
            const below = point !== null && point.y > box.top + box.height / 2
            const others = cardsIn(root.current, place.zone).filter((each) => each !== held)
            before = landingBefore(others, place.card, below)
        }
        const move = moveOf(card, place.zone, before)
        const home = cardsIn(root.current, move.from)
        if (move.to === move.from && (home[home.indexOf(held) + 1] ?? null) === before) return nowhere
        if (canDrop !== undefined && !canDrop(move)) return nowhere
        return { card: held, zone: place.zone, before }
    }

    /** Where the column would land now: beside the column under it, on the side the pointer is; nowhere where it cannot go. */
    const aimColumn = (event: DragMoveEvent | DragEndEvent): BoardColumnDragState | null => {
        const held = dragData(event.active)
        if (held?.kind !== columnKind) return null
        const column = (held.value as { column: string }).column
        const over = dragData(event.over)
        const nowhere: BoardColumnDragState = { column, at: null, side: 'before' }
        if (event.over === null || over?.kind !== columnKind) return nowhere
        const at = (over.value as { column: string }).column
        const box = event.over.rect
        const point = dragPoint(event)
        const side = point !== null && point.x > box.left + box.width / 2 ? 'after' : 'before'
        const { order, locked } = columnsIn(root.current)
        return columnLanding(order, locked, column, at, side) === undefined ? nowhere : { column, at, side }
    }

    const follow = (event: DragMoveEvent) => {
        const next = aim(event)
        const last = target.current
        if (next !== null && (last === null || last.zone !== next.zone || last.before !== next.before)) {
            target.current = next
            setDrag(next)
        }
        const column = aimColumn(event)
        const lastColumn = columnTarget.current
        if (column !== null && (lastColumn === null || lastColumn.at !== column.at || lastColumn.side !== column.side)) {
            columnTarget.current = column
            setColumnDrag(column)
        }
    }
    const done = () => {
        target.current = null
        setDrag(null)
        columnTarget.current = null
        setColumnDrag(null)
    }

    return (
        <BoardContext.Provider value={{ kind, drag, columnKind: onColumnMove === undefined ? null : columnKind, columnDrag }}>
            <DragDrop
                onDragMove={follow}
                onDragOver={follow}
                onDragEnd={(event) => {
                    const held = dragData(event.active)
                    const landed = target.current
                    const column = columnTarget.current
                    done()
                    if (held?.kind === columnKind) {
                        if (column === null || column.at === null) return
                        const { order, locked } = columnsIn(root.current)
                        const moved = columnLanding(order, locked, column.column, column.at, column.side)
                        if (moved !== undefined) onColumnMove?.(moved.from, moved.to)
                        return
                    }
                    if (held?.kind !== kind || landed === null || landed.zone === null) return
                    onMove?.(moveOf(held, landed.zone, landed.before))
                }}
                onDragCancel={done}
            >
                <div
                    ref={root}
                    data-board-dragging={drag !== null || undefined}
                    className={cn('relative min-h-0 overflow-auto', className)}
                    style={{ '--board-column': columnWidth } as CSSProperties}
                >
                    <div
                        data-board-layout
                        className={cn('flex w-max', lanes ? 'min-w-full flex-col gap-1' : cn('h-full gap-3', BOARD_ALIGN[align]))}
                    >
                        {children}
                    </div>
                </div>
            </DragDrop>
        </BoardContext.Provider>
    )
}

/** The board's columns in the order they are drawn, and which of them are locked. */
function columnsIn(root: HTMLElement | null): { order: string[]; locked: string[] } {
    const columns = [...(root?.querySelectorAll<HTMLElement>('[data-board-column]') ?? [])]
    return {
        order: columns.map((column) => column.dataset.boardColumn ?? ''),
        locked: columns.filter((column) => column.dataset.locked !== undefined).map((column) => column.dataset.boardColumn ?? ''),
    }
}

/** The cards of a zone in the order they are drawn. */
function cardsIn(root: HTMLElement | null, zone: string): string[] {
    const element = root?.querySelector<HTMLElement>(`[data-board-drop="${CSS.escape(zone)}"]`)
    if (element == null) return []
    return [...element.querySelectorAll<HTMLElement>('[data-board-card]')]
        .filter((card) => card.closest('[data-board-drop]') === element)
        .map((card) => card.dataset.boardCard ?? '')
}

export interface BoardDropProps {
    id: string
    children?: ReactNode
    /** The content of an empty zone, such as "No items". */
    empty?: ReactNode
    /** The name of the zone for a screen reader when a card moves over it. The default is the id. */
    label?: string
    /** Locks the zone: its cards stay, and no other card lands in it. */
    locked?: boolean
    className?: string
}

/**
 * A zone that holds cards and accepts dropped cards: the list of a column, or one cell of a lane. A move
 * names the zone by its `id`. On a board with lanes, give each cell an id that names both its lane and
 * its column.
 *
 * While a card is over the zone, the zone has a light ground. A line at its end shows that the card would
 * land last. No card leaves or enters a `locked` zone.
 */
export function BoardDrop({ id, children, empty, label, locked = false, className }: BoardDropProps) {
    const board = useContext(BoardContext)
    const drag = board?.drag ?? null
    const kind = board?.kind ?? ''
    const place: Place = { zone: id }
    const data: DragData = { kind, label: label ?? id, value: place }
    const { ref } = useDropTarget({ id: `${kind}:zone:${id}`, data, disabled: board === null || locked })
    // The zone's end as a place of its own, so the arrows carry a card past the last one.
    const end = useDropTarget({ id: `${kind}:end:${id}`, data, disabled: board === null || locked })
    const over = drag !== null && drag.zone === id
    const hasCards = Array.isArray(children) ? children.some((child) => child !== null && child !== false) : children != null
    return (
        <ZoneContext.Provider value={{ id, locked }}>
            <div
                ref={ref}
                data-board-drop={id}
                data-over={over || undefined}
                data-locked={locked || undefined}
                className={cn('flex min-h-20 flex-col gap-2 rounded-surface p-1.5 transition-colors', over && 'bg-primary/5', className)}
            >
                {children}
                {!hasCards && empty !== undefined && !over && (
                    <div className="flex items-center justify-center rounded-md border border-dashed border-border px-3 py-6 text-xs text-muted-foreground">
                        {empty}
                    </div>
                )}
                <div ref={end.ref} className="relative h-0 shrink-0">
                    {over && drag.before === null && <DropLine />}
                </div>
            </div>
        </ZoneContext.Provider>
    )
}

/** The line that shows where a dragged card would land. */
export function DropLine() {
    return <span aria-hidden className="pointer-events-none absolute inset-x-0 -top-1.25 h-0.5 rounded-full bg-primary" />
}

interface ItemHandle {
    handle: DragHandleProps
    label: string
}

const ItemContext = createContext<ItemHandle | null>(null)

export interface BoardItemProps extends Omit<HTMLAttributes<HTMLElement>, 'id'> {
    /** The id of the card in a move. */
    id: string
    /** The name of the card for a screen reader and for its grip. */
    label: string
    /** Draws the copy that follows the pointer during a drag: the card again, without its own drag. */
    preview?: () => ReactNode
    /** Keeps the card in its place. It does not drag, and has no grip. */
    locked?: boolean
    as?: ElementType
    children?: ReactNode
    className?: string
}

/**
 * Any content that a board moves as a card. The user can drag it from any point, or pick it up from the
 * keyboard with the `BoardGrip` inside it. It fades during the drag, and a line above it shows that
 * another card would land before it. A `locked` card, or any card of a locked zone, stays in its place.
 * `BoardCard` is a `BoardItem`.
 */
export function BoardItem({ id, label, preview, locked = false, as: Tag = 'div', children, className, ...props }: BoardItemProps) {
    const board = useContext(BoardContext)
    const zoneScope = useContext(ZoneContext)
    const zone = zoneScope?.id ?? ''
    const kind = board?.kind ?? ''
    const drag = board?.drag ?? null
    const fixed = board === null || locked || zoneScope?.locked === true
    const place: Place = { card: id, zone }
    const data: DragData = { kind, label, value: place, preview }
    const item = useDragItem({ id: `${kind}:card:${id}`, data, disabled: fixed })
    const target = useDropTarget({ id: `${kind}:at:${id}`, data, disabled: board === null || zoneScope?.locked === true })
    const { ref: grip, onKeyDown, onPointerDown, onTouchStart, ...attributes } = item.handle
    // The card's own presses and keys run first; the drag's follow unless the card is fixed.
    const starts = joinHandlers(props, fixed ? {} : { onKeyDown, onPointerDown, onTouchStart })
    const dragged = drag?.card === id
    const landing = drag !== null && !dragged && drag.zone === zone && drag.before === id
    return (
        <ItemContext.Provider value={fixed ? null : { handle: { ...attributes, ref: grip }, label }}>
            <Tag
                {...props}
                {...starts}
                ref={(element: HTMLElement | null) => {
                    item.ref(element)
                    target.ref(element)
                }}
                data-board-card={id}
                data-dragging={dragged || undefined}
                data-locked={fixed || undefined}
                className={cn('relative', dragged && 'opacity-40', className)}
            >
                {landing && <DropLine />}
                {children}
            </Tag>
        </ItemContext.Provider>
    )
}

export type BoardGripProps = Omit<DragGripProps, 'handle' | 'label'> & {
    /** The name of the grip. The default is `move` with the card's label. */
    label?: string
    /** Makes the name of the grip from the card's label, when there is no `label`. */
    move?: (card: string) => string
}

/** The words of a board's grip. */
export interface BoardGripWords {
    /** The grip's name, from the card's label. */
    move: (card: string) => string
}

/** The grip of the `BoardItem` around it. The keyboard picks up the card with it. */
export function BoardGrip({ label, move, ...props }: BoardGripProps) {
    const words = useWords(BOARD_GRIP_PART)
    const item = useContext(ItemContext)
    if (item === null) return null
    return <DragGrip size="xs" {...props} handle={item.handle} label={label ?? (move ?? words.move)(item.label)} />
}

export interface BoardHeadsProps {
    /** The heads of the columns, one `BoardColumnHead` each, in the order of the columns. */
    children: ReactNode
}

/**
 * The column heads of a board with lanes, in a row above the lanes. The row stays in view when the board
 * scrolls down. Each head is above its column, with a rule under it.
 */
export function BoardHeads({ children }: BoardHeadsProps) {
    return (
        <div data-board-heads className="sticky top-0 z-20 flex gap-3 bg-background">
            {Children.map(children, (head) => (
                <div className="w-(--board-column) shrink-0 border-b border-border px-1.5">{head}</div>
            ))}
        </div>
    )
}

/** The words of a board lane. */
export interface BoardLaneWords {
    collapse: string
    expand: string
}

export interface BoardLaneProps {
    title: ReactNode
    count?: number
    /** The number of columns on the board, so that the lane's cells align under their heads. */
    columns: number
    collapsed?: boolean
    onCollapsedChange?: (collapsed: boolean) => void
    children: ReactNode
    words?: Partial<BoardLaneWords>
}

/**
 * One lane of a board with swimlanes. A header across the board shows the lane's title and its number of
 * cards. The cells follow, with one `BoardDrop` for each column. The header stays in view when the board
 * scrolls sideways, and it folds the lane.
 */
export function BoardLane({ title, count, columns, collapsed = false, onCollapsedChange, children, words: given }: BoardLaneProps) {
    const words = useWords(BOARD_LANE_PART, given)
    return (
        <section className="flex flex-col">
            <div className="sticky left-0 z-10 flex w-max items-center gap-2 py-2 pr-3">
                <button
                    type="button"
                    aria-expanded={!collapsed}
                    aria-label={collapsed ? words.expand : words.collapse}
                    title={collapsed ? words.expand : words.collapse}
                    className="flex size-6 items-center justify-center rounded-md text-muted-foreground hover:bg-hover hover:text-foreground"
                    onClick={() => onCollapsedChange?.(!collapsed)}
                >
                    <ChevronRight className={cn('size-4 transition-transform', !collapsed && 'rotate-90')} aria-hidden />
                </button>
                <h3 className="text-sm font-medium">{title}</h3>
                {count !== undefined && <span className="text-xs text-muted-foreground tabular-nums">{count}</span>}
            </div>
            {!collapsed && (
                <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${columns}, var(--board-column))` }}>
                    {children}
                </div>
            )}
        </section>
    )
}

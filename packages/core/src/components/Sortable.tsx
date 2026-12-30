'use client'

import { rectSortingStrategy, SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import {
    createContext,
    useContext,
    useId,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
    type CSSProperties,
    type ElementType,
    type HTMLAttributes,
    type KeyboardEvent,
    type ReactNode,
    type Ref,
} from 'react'

import { cn } from '../lib/cn'
import { stepTo } from '../lib/reorder'
import { DragDrop, DragGrip, useDragDrop, useDragging, type DragData, type DragGripProps, type DragHandleProps } from './DragDrop'
import { joinHandlers, withKeys } from './DragDrop.shared'
import { useWords } from '../lib/words'
import { SORTABLE_PART, sortableStep } from './Sortable.shared'

export { SORTABLE_MESSAGES, SORTABLE_PART, SORTABLE_WORDS, sortableStep } from './Sortable.shared'

/** The words of a sortable group, each with an English default. */
export interface SortableWords {
    /** The name of a grip, which tells what a drag or the arrow keys move. */
    move: (item: string) => string
    /** The announcement after a move from the keyboard. The first place is 1. */
    moved: (item: string, place: number, count: number) => string
}

/** How items move during a drag: down a list, or across and down a grid. */
export type SortableLayout = 'list' | 'grid'

interface Group {
    scope: string
    layout: SortableLayout
    ids: readonly string[]
    kind: string
    label: (id: string) => string
    value?: (id: string) => unknown
    preview?: (id: string) => ReactNode
    accepts?: (drag: DragData) => boolean
    words: SortableWords
    disabled: boolean
    /** Moves an item `by` places, the focus following it; `say` tells a screen reader, as a drag tells it itself. */
    step: (id: string, by: number, say: boolean) => void
    /** The item whose grip takes the focus once it is drawn in its new place. */
    refocus: { current: string | null }
}

const GroupContext = createContext<Group | null>(null)

/** The id a group's item goes by among every drag on the page, so two groups' keys never meet. */
const scoped = (scope: string, id: string) => `${scope}\u0000${id}`

export interface SortableGroupProps {
    /** The keys of the items, in their order. */
    ids: readonly string[]
    layout?: SortableLayout
    /** Moves the item at `from` to `to`, which are both places in `ids`. The group always draws the given order. */
    onMove: (from: number, to: number) => void
    /** The name of the item with this key, for a screen reader and a grip. */
    label: (id: string) => string
    /** The kind of the items for a target outside the group. Without it, only the group's own places take them. */
    kind?: string
    /** The app's value of an item, for a target outside the group. */
    value?: (id: string) => unknown
    /** What follows the pointer during a drag of the item. The default is its label on a card. */
    preview?: (id: string) => ReactNode
    /** Whether a person can drop an item of another group among these. The app gets the drop with `useDragDrop`. */
    accepts?: (drag: DragData) => boolean
    disabled?: boolean
    words?: Partial<SortableWords>
    children: ReactNode
}

/**
 * A set of `SortableItem`s that a person can put in order. It is the library's layer over the drag
 * engine for every list with a manual order.
 *
 * A person drags an item by its grip (`SortableGrip`) or as a whole, and the other items move to
 * show where it will go. A release calls `onMove(from, to)`, and Escape returns the item. When the
 * grip has the focus, the arrow keys move the item by one place, and the focus moves with it. Space
 * or Enter picks the item up for a longer move. A screen reader announces each step.
 *
 * Inside a `DragDrop` around several parts, a person can also drop an item on a target of another
 * part that takes its `kind`. An example is a folder in a tree.
 */
export function SortableGroup({
    ids,
    layout = 'list',
    onMove,
    label,
    kind,
    value,
    preview,
    accepts,
    disabled = false,
    words: given,
    children,
}: SortableGroupProps) {
    const scope = useId()
    const own = useWords(SORTABLE_PART)
    const words = useMemo(() => ({ ...own, ...given }), [own, given])
    const [said, setSaid] = useState('')
    const refocus = useRef<string | null>(null)
    const moved = useRef(onMove)
    moved.current = onMove

    const group: Group = {
        scope,
        layout,
        ids,
        kind: kind ?? scope,
        label,
        value,
        preview,
        accepts,
        words,
        disabled,
        refocus,
        step: (id, by, say) => {
            const from = ids.indexOf(id)
            const to = stepTo(from, by, ids.length)
            if (from === -1 || to === undefined) return
            refocus.current = id
            moved.current(from, to)
            if (say) setSaid(words.moved(label(id), to + 1, ids.length))
        },
    }
    const items = useMemo(() => ids.map((id) => scoped(scope, id)), [ids, scope])
    return (
        <GroupContext.Provider value={group}>
            <DragDrop>
                <SortableMonitor scope={scope} />
                <SortableContext id={scope} items={items} strategy={layout === 'grid' ? rectSortingStrategy : verticalListSortingStrategy}>
                    {children}
                </SortableContext>
                <span aria-live="polite" className="sr-only">
                    {said}
                </span>
            </DragDrop>
        </GroupContext.Provider>
    )
}

/** Hears a group's own drags end, and moves the item to where it was let go among its own. */
function SortableMonitor({ scope }: { scope: string }) {
    const group = useContext(GroupContext)
    const latest = useRef(group)
    latest.current = group
    useDragDrop({
        onDragEnd: ({ active, over }) => {
            const from = active.data.current?.sortable as { containerId: string; index: number } | undefined
            const to = over?.data.current?.sortable as { containerId: string; index: number } | undefined
            if (from?.containerId !== scope || to?.containerId !== scope || from.index === to.index) return
            const current = latest.current
            const id = current?.ids[from.index]
            if (current === null || id === undefined) return
            current.step(id, to.index - from.index, false)
        },
    })
    return null
}

interface ItemContext {
    handle: DragHandleProps
    dragging: boolean
    label: string
    words: SortableWords
}

const ItemContext = createContext<ItemContext | null>(null)

/** The grip of the sortable item around it, for an item that draws its own grip. */
export function useSortableHandle(): ItemContext | null {
    return useContext(ItemContext)
}

export type SortableItemProps = HTMLAttributes<HTMLElement> & {
    /** The key of the item in the `ids` of the group. */
    id: string
    /** The element of the item, such as `li` in a list. */
    as?: ElementType
    /** With `grip`, the `SortableGrip` inside the item drags it. With `item`, the full item is the grip, and gets the focus. */
    handle?: 'grip' | 'item'
    ref?: Ref<HTMLElement>
    children?: ReactNode
}

/**
 * One item of a `SortableGroup`. During a drag, it stays in its place with a faded look, to show the
 * space that it will leave. A copy follows the pointer.
 */
export function SortableItem({ id, as: Tag = 'div', handle: by = 'grip', ref, className, style, children, ...props }: SortableItemProps) {
    const group = useContext(GroupContext)
    if (group === null) throw new Error('A SortableItem is drawn inside a SortableGroup.')
    const dragging = useDragging()
    const label = group.label(id)
    const data: DragData = {
        kind: group.kind,
        label,
        value: group.value?.(id),
        accepts: group.accepts,
        preview: group.preview === undefined ? undefined : () => group.preview?.(id),
    }
    const sortable = useSortable({ id: scoped(group.scope, id), data, disabled: group.disabled })
    const keyed = withKeys(
        { ...sortable.attributes, ...sortable.listeners, ref: sortable.setActivatorNodeRef },
        (event: KeyboardEvent<HTMLElement>) => {
            if (
                dragging.current ||
                event.altKey ||
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.target !== event.currentTarget
            )
                return
            const step = sortableStep(event.key, group.layout)
            if (step === 0) return
            event.preventDefault()
            group.step(id, step, true)
        },
    )
    const activator = useRef<HTMLElement | null>(null)
    const handle: DragHandleProps = {
        ...keyed,
        ref: (element) => {
            activator.current = element
            sortable.setActivatorNodeRef(element)
        },
    }
    useLayoutEffect(() => {
        if (group.refocus.current !== id) return
        group.refocus.current = null
        activator.current?.focus()
    })
    const own = by === 'item' ? handle : {}
    const { ref: ownRef, ...dragProps } = own as DragHandleProps
    const ownProps = joinHandlers(props, dragProps)
    const item: ItemContext = { handle, dragging: sortable.isDragging, label, words: group.words }
    return (
        <ItemContext.Provider value={item}>
            <Tag
                {...props}
                {...ownProps}
                ref={(element: HTMLElement | null) => {
                    sortable.setNodeRef(element)
                    ownRef?.(element)
                    if (typeof ref === 'function') ref(element)
                    else if (ref != null) (ref as { current: HTMLElement | null }).current = element
                }}
                data-dragging={sortable.isDragging || undefined}
                style={
                    { ...style, transform: CSS.Translate.toString(sortable.transform), transition: sortable.transition } as CSSProperties
                }
                className={cn(
                    sortable.isDragging && 'opacity-40',
                    by === 'item' &&
                        'cursor-grab touch-manipulation outline-none select-none focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid active:cursor-grabbing',
                    className,
                )}
            >
                {children}
            </Tag>
        </ItemContext.Provider>
    )
}

export type SortableGripProps = Omit<DragGripProps, 'handle' | 'label'> & {
    /** The name of the grip. The default is `words.move` with the label of the item. */
    label?: string
}

/** The grip of the sortable item that contains it. Its name includes the item that it moves. */
export function SortableGrip({ label, ...props }: SortableGripProps) {
    const item = useContext(ItemContext)
    if (item === null) return null
    return <DragGrip {...props} handle={item.handle} label={label ?? item.words.move(item.label)} />
}

/** The state of an item for its render: its place, whether a person drags it, and whether this is the copy that follows the pointer. */
export interface SortableItemState {
    index: number
    dragging: boolean
    overlay: boolean
}

interface SortableBaseProps<T> {
    items: readonly T[]
    /** The key of each item, which stays the same when the item moves. */
    itemKey: (item: T) => string
    /** The name of an item for a screen reader and the grip. */
    itemLabel: (item: T) => string
    /** Draws the content of an item. The list draws the grip and the space around it. */
    renderItem: (item: T, state: SortableItemState) => ReactNode
    /** Moves the item at `from` to `to`. The list always draws the given order. */
    onMove: (from: number, to: number) => void
    /** The kind of the items for a target outside the list, such as the folders of a tree. Without it, only the list takes them. */
    kind?: string
    disabled?: boolean
    /** The name of the list for a screen reader. */
    label?: string
    words?: Partial<SortableWords>
    className?: string
    itemClassName?: string
}

export interface SortableListProps<T> extends SortableBaseProps<T> {
    /**
     * With `grip`, a grip at the `gripSide` of each row drags it. With `item`, the full row is the
     * grip, for rows with nothing else to press.
     */
    handle?: 'grip' | 'item'
    gripSide?: 'start' | 'end'
    /**
     * `boxed` puts the rows in a surface with a border and lines between them. `plain` puts the rows
     * on the background of the page, with a small space between them.
     */
    variant?: 'boxed' | 'plain'
}

/**
 * A list that the reader can put in order. Each row has a grip and the app's own content. A drag on
 * a grip lifts a copy of the row, and the other rows move to show where it will go. The box around
 * the list scrolls when the drag is at its edges. A release calls `onMove(from, to)`, and Escape
 * returns the row.
 *
 * When a grip has the focus, the up and down arrow keys move its row by one place, and the focus
 * moves with it. Space or Enter picks the row up.
 */
export function SortableList<T>({ handle = 'grip', gripSide = 'start', variant = 'boxed', ...props }: SortableListProps<T>) {
    return <SortableItems {...props} layout="list" handle={handle} gripSide={gripSide} boxed={variant === 'boxed'} />
}

export interface SortableGridProps<T> extends SortableBaseProps<T> {
    /** With `item`, the full card is the grip and gets the focus. With `grip`, the app draws a `SortableGrip` in each card. */
    handle?: 'item' | 'grip'
    /** The minimum width of a cell. The grid puts as many cells in a row as fit its space. */
    minItemWidth?: string
}

/**
 * Cards that the reader can put in order, with as many in a row as fit the space. A person drags a
 * card as a whole or by its `SortableGrip`, and the other cards move. A release calls
 * `onMove(from, to)`, and Escape returns the card. When a card has the focus, the arrow keys move it
 * by one place, and Space or Enter picks it up.
 */
export function SortableGrid<T>({ handle = 'item', minItemWidth = '12rem', ...props }: SortableGridProps<T>) {
    return <SortableItems {...props} layout="grid" handle={handle} minItemWidth={minItemWidth} />
}

function SortableItems<T>({
    items,
    itemKey,
    itemLabel,
    renderItem,
    onMove,
    kind,
    disabled,
    label,
    words,
    className,
    itemClassName,
    layout,
    handle,
    gripSide = 'start',
    minItemWidth,
    boxed = false,
}: SortableBaseProps<T> & {
    layout: SortableLayout
    handle: 'grip' | 'item'
    gripSide?: 'start' | 'end'
    minItemWidth?: string
    boxed?: boolean
}) {
    const ids = items.map(itemKey)
    const byId = new Map(items.map((item, index) => [ids[index], { item, index }]))
    const grid = layout === 'grid'
    const row = (item: T, index: number, overlay: boolean, dragging: boolean) => {
        const content = renderItem(item, { index, dragging, overlay })
        if (grid || handle === 'item') return content
        const grip = overlay ? <span aria-hidden className="size-7 shrink-0" /> : <SortableGrip />
        return (
            <>
                {gripSide === 'start' && grip}
                <div className="min-w-0 flex-1">{content}</div>
                {gripSide === 'end' && grip}
            </>
        )
    }
    const rowClass = cn(
        !grid && handle === 'grip' && 'flex items-center gap-1',
        grid && 'flex flex-col *:flex-1',
        boxed && 'min-h-(--density-row) border-b border-border px-1.5 last:border-b-0',
        itemClassName,
    )
    return (
        <SortableGroup
            ids={ids}
            layout={layout}
            onMove={onMove}
            label={(id) => {
                const found = byId.get(id)
                return found === undefined ? id : itemLabel(found.item)
            }}
            value={(id) => byId.get(id)?.item}
            preview={(id) => {
                const found = byId.get(id)
                return found === undefined ? null : <div className={rowClass}>{row(found.item, found.index, true, false)}</div>
            }}
            kind={kind}
            disabled={disabled}
            words={words}
        >
            <ul
                // An item that is a grip as a whole is a button, which a list cannot contain.
                role={handle === 'item' ? 'group' : undefined}
                aria-label={label}
                className={cn(
                    grid
                        ? 'grid gap-3'
                        : boxed
                          ? 'flex flex-col rounded-surface border border-border-strong bg-card'
                          : 'flex flex-col gap-1',
                    className,
                )}
                style={grid ? { gridTemplateColumns: `repeat(auto-fill, minmax(min(${minItemWidth ?? '12rem'}, 100%), 1fr))` } : undefined}
            >
                {items.map((item, index) => (
                    <SortableItem key={ids[index]} id={ids[index]} as="li" handle={handle} className={rowClass}>
                        <ItemDragging>{(dragging) => row(item, index, false, dragging)}</ItemDragging>
                    </SortableItem>
                ))}
            </ul>
        </SortableGroup>
    )
}

/** Hands its children whether the item around it is being dragged. */
function ItemDragging({ children }: { children: (dragging: boolean) => ReactNode }) {
    return children(useContext(ItemContext)?.dragging ?? false)
}

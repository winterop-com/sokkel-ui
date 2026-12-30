'use client'

import {
    DndContext,
    DragOverlay,
    KeyboardSensor,
    PointerSensor,
    TouchSensor,
    useDndMonitor,
    useDraggable,
    useDroppable,
    useSensor,
    useSensors,
    type Active,
    type Announcements,
    type Modifier,
    type DragEndEvent,
    type DragMoveEvent,
    type DragOverEvent,
    type DragStartEvent,
    type KeyboardCoordinateGetter,
    type Over,
    type PointerSensorOptions,
    type TouchSensorOptions,
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { getEventCoordinates } from '@dnd-kit/utilities'
import {
    createContext,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
    type HTMLAttributes,
    type PointerEvent as ReactPointerEvent,
    type ReactNode,
    type TouchEvent as ReactTouchEvent,
} from 'react'

import { useReducedMotion } from '../hooks/use-reduced-motion'
import { cn } from '../lib/cn'
import { useWords } from '../lib/words'
import {
    DRAG_DROP_PART,
    carriedTo,
    dragCollision,
    dragData,
    followPointer,
    fromKeyboard,
    holds,
    middle,
    sortable,
    stopFollowingPointer,
    takes,
} from './DragDrop.shared'

export {
    DRAG_DROP_MESSAGES,
    DRAG_DROP_PART,
    DRAG_DROP_WORDS,
    carriedTo,
    dragCollision,
    dragData,
    dragPoint,
    fromKeyboard,
    joinHandlers,
    takes,
    withKeys,
} from './DragDrop.shared'

/**
 * The data of a dragged thing, or of a place where a person can drop it. It has the kind, the name
 * for a screen reader, and the app's own value. A target takes things of its own `kind` unless
 * `accepts` gives a different rule. Thus the rows of a list can be dropped only in that list until
 * the app permits other places.
 */
export interface DragData {
    /** The kind of the thing. A target takes only its own kind unless it `accepts` more. */
    kind: string
    /** The name that a screen reader reads. */
    label: string
    /** The app's own value: the row, the item, the node. */
    value?: unknown
    /** Whether a target takes the dragged thing. Without it, a target takes its own kind. */
    accepts?: (drag: DragData) => boolean
    /** What follows the pointer during the drag. Without it, a chip with the label follows the pointer. */
    preview?: () => ReactNode
    /**
     * Whether a small card at the pointer follows it. Without it, a copy of the thing's own size
     * follows, held where the person grabbed it. Use it for a wide thing that goes to another part
     * of the page, such as a row to a place in the rail. The target then stays in sight.
     */
    compact?: boolean
}

/** The words that a drag gives to a screen reader, each with an English default. */
export interface DragDropWords {
    /** Read when a thing that a person can pick up gets the focus. */
    instructions: string
    pickedUp: (item: string) => string
    over: (item: string, target: string) => string
    /** Read while a thing moves along its own list. Its place counts from 1. */
    place: (item: string, place: number, count: number) => string
    dropped: (item: string, target: string) => string
    /** Read when a person drops a thing at a place in its own list. */
    placed: (item: string, place: number, count: number) => string
    /** Read when a person drops the thing where nothing takes it. */
    putBack: (item: string) => string
    cancelled: (item: string) => string
}

/** Anything inside a dragged thing marked so, such as its menu button, keeps its own press. */
const KEEPS_PRESS = '[data-no-drag]'

function keepsPress(target: EventTarget | null): boolean {
    return target instanceof Element && target.closest(KEEPS_PRESS) !== null
}

/** A mouse or a pen: it drags once it has moved a few pixels with the button held. A finger is the hold sensor's. */
class PressSensor extends PointerSensor {
    static activators = [
        {
            eventName: 'onPointerDown' as const,
            handler: ({ nativeEvent: event }: ReactPointerEvent, { onActivation }: PointerSensorOptions) => {
                if (!event.isPrimary || event.button !== 0 || event.pointerType === 'touch' || keepsPress(event.target)) return false
                onActivation?.({ event })
                return true
            },
        },
    ]
}

/** A finger: it drags once it has held still for a moment, so a swipe still scrolls. */
class HoldSensor extends TouchSensor {
    static activators = [
        {
            eventName: 'onTouchStart' as const,
            handler: ({ nativeEvent: event }: ReactTouchEvent, { onActivation }: TouchSensorOptions) => {
                if (event.touches.length > 1 || keepsPress(event.target)) return false
                onActivation?.({ event })
                return true
            },
        },
    ]
}

/** How far a mouse moves before a press becomes a drag, in pixels. */
const DISTANCE = 4
/** How long a finger holds still before it drags, in milliseconds, and how far it may stray meanwhile. */
const HOLD = 300
const HOLD_TOLERANCE = 8

/** A box on the page, in the window's coordinates. */
export interface DragRect {
    left: number
    top: number
    width: number
    height: number
}

/**
 * Where an arrow key carries a thing: a sortable item among its group as dnd-kit carries it, and a
 * thing that is not a place of its own, such as a table's row or a track lent to the rail, to the
 * nearest place that way that takes it (`carriedTo`).
 */
const keyboardCoordinates: KeyboardCoordinateGetter = (event, args) => {
    const sorted = sortableKeyboardCoordinates(event, args)
    const { active, activeNode, collisionRect, droppableRects, droppableContainers } = args.context
    if (sorted !== undefined || active === null || collisionRect === null || sortable(active)) return sorted
    // A small copy starts at its thing's corner; while it is still over the thing, it is carried from the thing's middle.
    const own = activeNode?.getBoundingClientRect()
    const from =
        own !== undefined && holds(own, middle(collisionRect))
            ? {
                  ...collisionRect,
                  left: own.left + (own.width - collisionRect.width) / 2,
                  top: own.top + (own.height - collisionRect.height) / 2,
              }
            : collisionRect
    const drag = dragData(active)
    const places = droppableContainers.getEnabled().flatMap((entry) => {
        const rect = droppableRects.get(entry.id)
        return rect !== undefined && takes(dragData(entry), drag) ? [rect] : []
    })
    return carriedTo(event.code, from, places)
}

interface DragScope {
    /** Whether a thing is being dragged now, read without drawing again on every move. */
    dragging: { current: boolean }
    words: DragDropWords
}

const ScopeContext = createContext<DragScope | null>(null)

/** Whether a drag is in progress in the nearest `DragDrop`. Read it when you need it: a change does not draw the caller again. */
export function useDragging(): { current: boolean } {
    return useContext(ScopeContext)?.dragging ?? NOT_DRAGGING
}

const NOT_DRAGGING = { current: false }

/** Whether the caller is in a `DragDrop`, so that the things it draws can drag. */
export function useInDragDrop(): boolean {
    return useContext(ScopeContext) !== null
}

/** The words of the nearest `DragDrop`, for a part's own announcements. */
export function useDragWords(): DragDropWords {
    const own = useWords(DRAG_DROP_PART)
    return useContext(ScopeContext)?.words ?? own
}

export interface DragDropHandlers {
    onDragStart?: (event: DragStartEvent) => void
    onDragMove?: (event: DragMoveEvent) => void
    onDragOver?: (event: DragOverEvent) => void
    onDragEnd?: (event: DragEndEvent) => void
    onDragCancel?: (event: DragEndEvent) => void
}

export interface DragDropProps extends DragDropHandlers {
    children: ReactNode
    /** The words that a drag gives to a screen reader. Inside another `DragDrop`, the words of the outer one apply. */
    words?: Partial<DragDropWords>
    /**
     * The element for the text that a drag gives to a screen reader. The default is after the
     * children. Give an element outside a list or a grid that can contain only its own items.
     */
    announceIn?: HTMLElement | null
}

/**
 * The area in which a person drags and drops things. Each part that drags draws one around itself.
 * If an app draws one around several parts, they become one area. For example, a person can then
 * drop a row of a list onto a folder of a tree beside it. Each part follows the drags through
 * `useDragDrop`. Inside another `DragDrop`, it adds its handlers to the outer one, and the `words`
 * of the outer one apply.
 *
 * A mouse starts a drag when it moves a few pixels. A finger must first hold still for a moment, so
 * that a swipe still scrolls. With the keyboard, Space or Enter on a grip picks the thing up, the
 * arrow keys move it, and Space or Enter drops it. Escape puts the thing back.
 *
 * The page and each box under the pointer scroll at their edges. A copy of the thing follows the
 * pointer in a raised card, and a screen reader gets each step in `words`. The release that ends a
 * drag is never also a press on the thing under it.
 */
export function DragDrop({ children, words, announceIn, ...handlers }: DragDropProps) {
    const scope = useContext(ScopeContext)
    if (scope !== null) {
        return (
            <>
                <DragDropMonitor {...handlers} />
                {children}
            </>
        )
    }
    return (
        <DragDropRoot words={words} handlers={handlers} announceIn={announceIn}>
            {children}
        </DragDropRoot>
    )
}

/** Calls the handlers for each drag in the nearest `DragDrop`. */
export function useDragDrop(handlers: DragDropHandlers): void {
    useDndMonitor(handlers)
}

function DragDropMonitor(handlers: DragDropHandlers) {
    useDndMonitor(handlers)
    return null
}

function DragDropRoot({
    children,
    words: given,
    handlers,
    announceIn,
}: {
    children: ReactNode
    words?: Partial<DragDropWords>
    handlers: DragDropHandlers
    announceIn?: HTMLElement | null
}) {
    const own = useWords(DRAG_DROP_PART)
    const words = useMemo(() => ({ ...own, ...given }), [own, given])
    const dragging = useRef(false)
    // Gone mid-drag, it hands the page its own cursor back and stops following the pointer.
    useEffect(
        () => () => {
            if (!dragging.current) return
            document.body.style.cursor = ''
            stopFollowingPointer()
        },
        [],
    )
    const scope = useMemo<DragScope>(() => ({ dragging, words }), [words])
    const [active, setActive] = useState<DragData | null>(null)
    const still = useReducedMotion()
    const sensors = useSensors(
        useSensor(PressSensor, { activationConstraint: { distance: DISTANCE } }),
        useSensor(HoldSensor, { activationConstraint: { delay: HOLD, tolerance: HOLD_TOLERANCE } }),
        useSensor(KeyboardSensor, { coordinateGetter: keyboardCoordinates }),
    )
    const announcements = useMemo<Announcements>(() => {
        const name = (entry: Active | Over | null) => dragData(entry)?.label ?? String(entry?.id ?? '')
        const place = (active: Active, over: Over | null) => {
            const from = active.data.current?.sortable as { containerId: string } | undefined
            const at = over?.data.current?.sortable as { containerId: string; index: number; items: unknown[] } | undefined
            return from !== undefined && at !== undefined && from.containerId === at.containerId ? at : undefined
        }
        return {
            onDragStart: ({ active }) => words.pickedUp(name(active)),
            onDragOver: ({ active, over }) => {
                if (over === null) return undefined
                const at = place(active, over)
                return at === undefined ? words.over(name(active), name(over)) : words.place(name(active), at.index + 1, at.items.length)
            },
            onDragEnd: ({ active, over }) => {
                if (over === null) return words.putBack(name(active))
                const at = place(active, over)
                return at === undefined
                    ? words.dropped(name(active), name(over))
                    : words.placed(name(active), at.index + 1, at.items.length)
            },
            onDragCancel: ({ active }) => words.cancelled(name(active)),
        }
    }, [words])

    // The release that ends a drag is not also a press on what lies under it.
    const swallowClick = () => {
        const swallow = (event: MouseEvent) => {
            event.stopPropagation()
            event.preventDefault()
        }
        window.addEventListener('click', swallow, { capture: true, once: true })
        window.setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 0)
    }

    return (
        <ScopeContext.Provider value={scope}>
            <DndContext
                sensors={sensors}
                collisionDetection={dragCollision}
                accessibility={{
                    announcements,
                    screenReaderInstructions: { draggable: words.instructions },
                    container: announceIn ?? undefined,
                }}
                autoScroll
                onDragStart={(event) => {
                    followPointer(event.activatorEvent)
                    dragging.current = true
                    setActive(dragData(event.active) ?? null)
                    document.body.style.cursor = 'grabbing'
                    handlers.onDragStart?.(event)
                }}
                onDragMove={handlers.onDragMove}
                onDragOver={handlers.onDragOver}
                onDragEnd={(event) => {
                    dragging.current = false
                    setActive(null)
                    document.body.style.cursor = ''
                    if (!fromKeyboard(event)) swallowClick()
                    handlers.onDragEnd?.(event)
                    stopFollowingPointer()
                }}
                onDragCancel={(event) => {
                    dragging.current = false
                    setActive(null)
                    document.body.style.cursor = ''
                    handlers.onDragCancel?.(event)
                    stopFollowingPointer()
                }}
            >
                {children}
                <DragOverlay
                    dropAnimation={still ? null : undefined}
                    zIndex={60}
                    modifiers={active?.compact === true ? COMPACT_MODIFIERS : undefined}
                >
                    {active === null ? null : (
                        <div
                            className={cn(
                                'pointer-events-none cursor-grabbing rounded-surface bg-card shadow-pop',
                                active.compact === true ? 'w-fit max-w-80' : 'h-full',
                            )}
                        >
                            {active.preview?.() ?? <DragChip label={active.label} />}
                        </div>
                    )}
                </DragOverlay>
            </DndContext>
        </ScopeContext.Provider>
    )
}

/** How far a compact copy stands from the pointer, in pixels, so the pointer still shows the target under it. */
const COMPACT_OFFSET = 12

/** Holds a compact copy just below and right of the pointer, wherever on the thing the drag began. */
const atPointer: Modifier = ({ activatorEvent, draggingNodeRect, transform }) => {
    const point = activatorEvent === null ? null : getEventCoordinates(activatorEvent)
    if (point === null || draggingNodeRect === null || activatorEvent instanceof globalThis.KeyboardEvent) return transform
    return {
        ...transform,
        x: transform.x + point.x - draggingNodeRect.left + COMPACT_OFFSET,
        y: transform.y + point.y - draggingNodeRect.top + COMPACT_OFFSET,
    }
}

const COMPACT_MODIFIERS = [atPointer]

/** What follows the pointer for a thing that draws no copy of itself: its name on a card. */
function DragChip({ label }: { label: string }) {
    return <div className="truncate rounded-surface border border-border-strong px-3 py-1.5 text-sm">{label}</div>
}

/** The press, touch and key handlers and the attributes that a grip spreads to start a drag. */
export type DragHandleProps = HTMLAttributes<HTMLElement> & { ref?: (element: HTMLElement | null) => void }

export interface DragItemOptions {
    id: string
    data: DragData
    disabled?: boolean
}

/**
 * A thing that a person can drag, inside a `DragDrop`. Put `ref` on the element that moves. Spread
 * `handle` on the element that a person presses to start the drag: the thing itself, or a grip in
 * it. The result also gives whether the thing is dragged now.
 */
export function useDragItem({ id, data, disabled = false }: DragItemOptions) {
    const { setNodeRef, setActivatorNodeRef, attributes, listeners, isDragging } = useDraggable({ id, data, disabled })
    const handle: DragHandleProps = { ...attributes, ...listeners, ref: setActivatorNodeRef }
    return { ref: setNodeRef, handle, dragging: isDragging }
}

export interface DropTargetOptions {
    id: string
    data: DragData
    disabled?: boolean
}

/**
 * A place where a person can drop things, inside a `DragDrop`. Put `ref` on its element. The result
 * also gives whether a thing that it takes is over it now, and the data of that thing.
 */
export function useDropTarget({ id, data, disabled = false }: DropTargetOptions) {
    const { setNodeRef, isOver, active } = useDroppable({ id, data, disabled })
    const drag = dragData(active)
    return { ref: setNodeRef, over: isOver && takes(data, drag), dragged: drag }
}

export { DragGrip, type DragGripProps } from './DragSource'

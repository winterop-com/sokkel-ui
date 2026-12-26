import type { WordsPart, WordMessages } from '../lib/words'
import {
    type Collision,
    type Active,
    type CollisionDetection,
    closestCorners,
    pointerWithin,
    rectIntersection,
    type DragMoveEvent,
    type DragOverEvent,
    type DragEndEvent,
} from '@dnd-kit/core'
import { getEventCoordinates } from '@dnd-kit/utilities'
import type { KeyboardEvent } from 'react'
import type { DragDropWords, DragData, DragRect, DragHandleProps } from './DragDrop'

export const DRAG_DROP_WORDS: DragDropWords = {
    instructions:
        'To pick it up, press Space or Enter. Move it with the arrow keys, press Space or Enter to drop it, or Escape to put it back.',
    pickedUp: (item) => `Picked up ${item}.`,
    over: (item, target) => `${item} is over ${target}.`,
    place: (item, place, count) => `${item} is at ${place.toLocaleString('en-US')} of ${count.toLocaleString('en-US')}.`,
    dropped: (item, target) => `${item} was dropped on ${target}.`,
    placed: (item, place, count) => `${item} was dropped at ${place.toLocaleString('en-US')} of ${count.toLocaleString('en-US')}.`,
    putBack: (item) => `${item} was put back.`,
    cancelled: (item) => `Moving ${item} was cancelled. It is back where it was.`,
}

/** Where a catalog holds the words of drag and drop, and the arguments its phrases name. */
export const DRAG_DROP_PART: WordsPart<DragDropWords> = {
    id: 'dragDrop',
    words: DRAG_DROP_WORDS,
    args: {
        pickedUp: 'item',
        over: 'item target',
        place: 'item place count',
        dropped: 'item target',
        placed: 'item place count',
        putBack: 'item',
        cancelled: 'item',
    },
}

/** Drag and drop's phrases as ICU messages in English, for the catalog. */
export const DRAG_DROP_MESSAGES: WordMessages<DragDropWords> = {
    pickedUp: 'Picked up {item}.',
    over: '{item} is over {target}.',
    place: '{item} is at {place} of {count}.',
    dropped: '{item} was dropped on {target}.',
    placed: '{item} was dropped at {place} of {count}.',
    putBack: '{item} was put back.',
    cancelled: 'Moving {item} was cancelled. It is back where it was.',
}

/** The data of a dragged thing or a target. The result is undefined if it has no data from the library. */
export function dragData(entry: { data: { current?: unknown } } | null | undefined): DragData | undefined {
    const data = entry?.data.current as Partial<DragData> | null | undefined
    return data != null && typeof data.kind === 'string' ? (data as DragData) : undefined
}

/** Whether a target takes the dragged thing. Its `accepts` decides, or without `accepts` the two must be of the same kind. */
export function takes(target: DragData | undefined, drag: DragData | undefined): boolean {
    if (target === undefined || drag === undefined) return false
    return target.accepts !== undefined ? target.accepts(drag) : target.kind === drag.kind
}

function area(collision: Collision): number {
    const rect = collision.data?.droppableContainer?.rect.current as { width: number; height: number } | null | undefined
    return rect == null ? Number.POSITIVE_INFINITY : rect.width * rect.height
}

/** The way each arrow key carries a thing. */
const ARROWS: Record<string, { x: number; y: number }> = {
    ArrowDown: { x: 0, y: 1 },
    ArrowUp: { x: 0, y: -1 },
    ArrowRight: { x: 1, y: 0 },
    ArrowLeft: { x: -1, y: 0 },
}

/** How much a step across the arrow's way counts against one along it, in choosing where the arrow goes. */
const ACROSS = 2

export const middle = (rect: DragRect) => ({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 })

export const holds = (rect: DragRect, point: { x: number; y: number }) =>
    point.x >= rect.left && point.x <= rect.left + rect.width && point.y >= rect.top && point.y <= rect.top + rect.height

/** Whether two boxes share some of their extent across the way an arrow goes: some width going up or down, some height going sideways. */
function inLine(a: DragRect, b: DragRect, way: { x: number; y: number }): boolean {
    return way.x === 0 ? a.left < b.left + b.width && b.left < a.left + a.width : a.top < b.top + b.height && b.top < a.top + a.height
}

/**
 * Where a dragged thing goes on an arrow key, from its current position and the places that take
 * it. The thing's middle goes to the nearest place whose middle is ahead of it in that direction.
 *
 * The thing goes one pixel past that middle. Thus a row that moves down stops just past the middle
 * of the row that it reaches, which is after that row. A row that moves up stops just before the
 * middle. A thing that moves sideways stops one pixel above the middle of the place that it
 * reaches, which is before it. A step back first crosses the middle of the row that the thing is
 * on.
 *
 * A place off to the side counts as farther. Up and down use only the places in line with the
 * thing, such as the rows of a list. Left and right first use the places in line. After that, they
 * use the nearest place anywhere in that direction, such as a column beside the thing or a place in
 * the rail. A place around the one that the thing is over, such as its list, is its current place
 * and not a step.
 *
 * The result is the new position of the thing's corner. It is undefined for a key that is not an
 * arrow, or when there is nothing in that direction.
 */
export function carriedTo(code: string, from: DragRect, places: readonly DragRect[]): { x: number; y: number } | undefined {
    const way = ARROWS[code] as { x: number; y: number } | undefined
    if (way === undefined) return undefined
    const probe = middle(from)
    const size = (rect: DragRect) => rect.width * rect.height
    const here = places
        .filter((rect) => holds(rect, probe))
        .reduce<DragRect | undefined>((least, rect) => (least === undefined || size(rect) < size(least) ? rect : least), undefined)
    const nearest = (lined: boolean) => {
        let best: DragRect | undefined
        let bestScore = Number.POSITIVE_INFINITY
        for (const rect of places) {
            if ((rect !== here && holds(rect, probe)) || (lined && !inLine(from, rect, way))) continue
            const end = middle(rect)
            const along = (end.x - probe.x) * way.x + (end.y - probe.y) * way.y
            if (along <= 0.5) continue
            const across = Math.abs((end.x - probe.x) * way.y) + Math.abs((end.y - probe.y) * way.x)
            const score = along + ACROSS * across
            if (score < bestScore) {
                best = rect
                bestScore = score
            }
        }
        return best
    }
    const to = nearest(true) ?? (way.x === 0 ? undefined : nearest(false))
    if (to === undefined) return undefined
    const end = middle(to)
    return { x: end.x - from.width / 2 + way.x, y: end.y - from.height / 2 + (way.x === 0 ? way.y : -1) }
}

/** Whether a thing is an item of a sortable group. The engine itself moves such an item in its group. */
export function sortable(active: Active | null): boolean {
    return active?.data.current?.sortable !== undefined
}

/**
 * Where a drag is. With a pointer, it is the smallest target under the pointer that takes the
 * thing, such as a row before the list around it. If there is none, it is the targets that the
 * thing itself overlaps. From the keyboard, it is the smallest target under the thing's middle,
 * which the arrow keys set (`carriedTo`), or else the nearest target. For a sortable item, it is
 * the nearest target.
 */
export const dragCollision: CollisionDetection = (args) => {
    const drag = dragData(args.active)
    const droppableContainers = args.droppableContainers.filter(
        (container) => container.id === args.active.id || takes(dragData(container), drag),
    )
    const within = { ...args, droppableContainers }
    if (args.pointerCoordinates === null) {
        if (sortable(args.active)) return closestCorners(within)
        const { left, top, width, height } = args.collisionRect
        const under = pointerWithin({ ...within, pointerCoordinates: { x: left + width / 2, y: top + height / 2 } })
        return under.length > 0 ? [...under].sort((a, b) => area(a) - area(b)) : closestCorners(within)
    }
    const hits = pointerWithin(within)
    if (hits.length > 0) return [...hits].sort((a, b) => area(a) - area(b))
    return rectIntersection(within)
}

/** Where the pointer is while a pointer drag is under way, followed from the window. */
let livePointer: { x: number; y: number } | null = null

let stopFollowing: (() => void) | undefined

/**
 * Follows the pointer from the press that starts a drag. The engine's own offset includes a
 * correction for the scrolling of the boxes around the dragged thing. That offset is wrong by the
 * scrolled distance when a list scrolls before or during the drag.
 */
export function followPointer(activator: Event | null): void {
    stopFollowing?.()
    livePointer = activator === null || activator instanceof globalThis.KeyboardEvent ? null : getEventCoordinates(activator)
    if (livePointer === null) return
    const move = (event: Event) => {
        livePointer = getEventCoordinates(event) ?? livePointer
    }
    const options = { capture: true, passive: true }
    window.addEventListener('pointermove', move, options)
    window.addEventListener('touchmove', move, options)
    stopFollowing = () => {
        window.removeEventListener('pointermove', move, options)
        window.removeEventListener('touchmove', move, options)
        stopFollowing = undefined
    }
}

/** Where the pointer is during a drag, in the window's coordinates. For a drag from the keyboard, it is the middle of the dragged thing. */
export function dragPoint(event: DragMoveEvent | DragOverEvent | DragEndEvent): { x: number; y: number } | null {
    const start = event.activatorEvent instanceof globalThis.KeyboardEvent ? null : getEventCoordinates(event.activatorEvent)
    if (start !== null) return livePointer ?? { x: start.x + event.delta.x, y: start.y + event.delta.y }
    const rect = event.active.rect.current.translated
    return rect === null ? null : { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
}

/** Whether a drag came from the keyboard. */
export function fromKeyboard(event: { activatorEvent: Event | null }): boolean {
    return event.activatorEvent instanceof globalThis.KeyboardEvent
}

/**
 * The handlers that a drag spreads on an element. Each one runs after the app's own handler of the
 * same name. The app's handler can stop the drag's handler with `preventDefault`. If the app has no
 * handler, only the drag's handler runs.
 */
export function joinHandlers<H extends object>(own: object, drag: H): H {
    const joined: Record<string, unknown> = { ...(drag as Record<string, unknown>) }
    const theirs = own as Record<string, unknown>
    for (const [name, handler] of Object.entries(joined)) {
        const first = theirs[name]
        if (!/^on[A-Z]/.test(name) || typeof first !== 'function' || typeof handler !== 'function') continue
        joined[name] = (event: { defaultPrevented: boolean }) => {
            first(event)
            if (!event.defaultPrevented) handler(event)
        }
    }
    return joined as H
}

/** Runs a grip's own key handler before the drag's handler, so that the grip's arrow keys can move the thing one place at a time. */
export function withKeys(handle: DragHandleProps, onKeyDown: (event: KeyboardEvent<HTMLElement>) => void): DragHandleProps {
    return {
        ...handle,
        onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
            onKeyDown(event)
            if (!event.defaultPrevented) handle.onKeyDown?.(event)
        },
    }
}

/** Stops following the pointer, if it is followed. */
export function stopFollowingPointer(): void {
    stopFollowing?.()
}

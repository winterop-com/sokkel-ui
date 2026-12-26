/**
 * A queue: the items in the list's own order, as an album or a playlist draws them, and the order
 * they play in, kept apart as indexes into the list. Shuffle rearranges only the play order, with
 * the item playing first, so turning it off carries on from that item's place in the list; repeat
 * says what the end of the order does. Every change keeps the current item current. Pure, so
 * `useQueue` and an app's own store share the same arithmetic.
 */
import { seedHash } from './cover-seed'

/** How a queue repeats: not at all, the full queue, or only the current item. */
export type RepeatMode = 'off' | 'all' | 'one'

/** The modes, in the order of the steps of a repeat button. */
export const REPEAT_MODES: readonly RepeatMode[] = ['off', 'all', 'one']

/** The mode after `mode`: off, then the full queue, then the one item, then off again. */
export function nextRepeat(mode: RepeatMode): RepeatMode {
    return REPEAT_MODES[(REPEAT_MODES.indexOf(mode) + 1) % REPEAT_MODES.length]
}

export interface Queue<T> {
    /** The items in the order of the list. */
    readonly items: readonly T[]
    /** The play order. Each entry is an index in `items`. It is the order of the list, unless the queue is shuffled. */
    readonly order: readonly number[]
    /** The position of the current item in `order`, or -1 in an empty queue. */
    readonly at: number
    readonly shuffle: boolean
    readonly repeat: RepeatMode
}

/** One item of a queue, with its index in the list and its position in the play order. */
export interface QueueEntry<T> {
    item: T
    index: number
    position: number
}

export interface QueueOptions {
    /** The index in the list of the first item to play. The default is the first in the play order. */
    start?: number
    shuffle?: boolean
    repeat?: RepeatMode
    /** The seed of a shuffle. The same seed gives the same order. The default is a random seed. */
    seed?: number | string
    /** A full play order, such as a stored one. Each entry is an index in the list. */
    order?: readonly number[]
}

/**
 * A generator of numbers from 0 up to 1, with the same sequence for the same seed (mulberry32). Thus a
 * shuffle can be repeated. A string seed is first changed into a hash.
 */
export function seededRandom(seed: number | string): () => number {
    let state = (typeof seed === 'string' ? seedHash(seed) : Math.floor(seed)) >>> 0
    return () => {
        state = (state + 0x6d2b79f5) >>> 0
        let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
        mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)
        return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296
    }
}

/** The indexes 0 up to `count`, in order. */
function inOrder(count: number): number[] {
    return Array.from({ length: count }, (_, index) => index)
}

/**
 * A shuffled play order of `count` items, with `first` at the start. The other items are in a Fisher-Yates
 * shuffle from `random`. Thus a shuffle changes the items after the current one, and not the current item.
 */
export function shuffledOrder(count: number, first: number, random: () => number = Math.random): number[] {
    if (count <= 0) return []
    const lead = Number.isFinite(first) ? Math.min(Math.max(0, Math.floor(first)), count - 1) : 0
    const rest = inOrder(count).filter((index) => index !== lead)
    for (let index = rest.length - 1; index > 0; index -= 1) {
        const other = Math.floor(random() * (index + 1))
        ;[rest[index], rest[other]] = [rest[other], rest[index]]
    }
    return [lead, ...rest]
}

/** Whether `order` holds each index from 0 up to `count` once. */
function isOrder(order: readonly number[], count: number): boolean {
    if (order.length !== count) return false
    const seen = new Set(order)
    return seen.size === count && order.every((index) => Number.isInteger(index) && index >= 0 && index < count)
}

function isInOrder(order: readonly number[]): boolean {
    return order.every((index, position) => index === position)
}

function randomOf(seed: number | string | undefined): () => number {
    return seed === undefined ? Math.random : seededRandom(seed)
}

/**
 * A queue of `items`. When it is shuffled, the play order comes from `seed`, with the `start` item first.
 * `order` gives a full play order in its place. If that is not an order of the items, the queue makes its
 * own.
 */
export function createQueue<T>(items: readonly T[], options: QueueOptions = {}): Queue<T> {
    const count = items.length
    const repeat = options.repeat ?? 'off'
    if (count === 0) return { items, order: [], at: -1, shuffle: options.shuffle ?? false, repeat }
    const given = options.order !== undefined && isOrder(options.order, count) ? [...options.order] : undefined
    const shuffle = options.shuffle ?? (given !== undefined && !isInOrder(given))
    const start =
        options.start === undefined || !Number.isFinite(options.start)
            ? undefined
            : Math.min(Math.max(0, Math.floor(options.start)), count - 1)
    if (shuffle) {
        const order = given ?? shuffledOrder(count, start ?? 0, randomOf(options.seed))
        return { items, order, at: start === undefined ? 0 : order.indexOf(start), shuffle, repeat }
    }
    return { items, order: inOrder(count), at: start ?? 0, shuffle, repeat }
}

/** The index of the current item in the list, or -1 in an empty queue. */
export function queueIndex<T>(queue: Queue<T>): number {
    return queue.order[queue.at] ?? -1
}

/** The current item, or undefined in an empty queue. */
export function queueItem<T>(queue: Queue<T>): T | undefined {
    const index = queueIndex(queue)
    return index < 0 ? undefined : queue.items[index]
}

/** The items in the play order, for a view of the next items. Take a slice after `at` for the items that are next. */
export function queueOrdered<T>(queue: Queue<T>): QueueEntry<T>[] {
    return queue.order.map((index, position) => ({ item: queue.items[index], index, position }))
}

/** The queue with the item at `index` in the list as the current item, at its position in the play order. */
export function queuePlay<T>(queue: Queue<T>, index: number): Queue<T> {
    const at = queue.order.indexOf(index)
    return at < 0 || at === queue.at ? queue : { ...queue, at }
}

/**
 * The queue after a press of next, with the item after this one in the play order. At the end, the order
 * starts again when the queue repeats all or one. When it does not repeat, the result is undefined.
 *
 * When the queue repeats one item, next still goes to another item. The press shows that the user does not
 * want to play this item again.
 */
export function queueNext<T>(queue: Queue<T>): Queue<T> | undefined {
    const { at, order, repeat } = queue
    if (at < 0) return undefined
    if (at + 1 < order.length) return { ...queue, at: at + 1 }
    return repeat === 'off' ? undefined : { ...queue, at: 0 }
}

/**
 * The queue after a press of previous, with the item before this one in the play order. At the start, it goes
 * to the end of the order only when the queue repeats all. When the queue repeats one item or none, the
 * result is undefined. A player then starts this item again.
 */
export function queuePrevious<T>(queue: Queue<T>): Queue<T> | undefined {
    const { at, order, repeat } = queue
    if (at < 0) return undefined
    if (at > 0) return { ...queue, at: at - 1 }
    return repeat === 'all' ? { ...queue, at: order.length - 1 } : undefined
}

/**
 * The queue after the current item has played to its end. When the queue repeats one, it is the same item
 * again. In other cases it is the next item in the play order. At the end, it is the first item when the
 * queue repeats all, and undefined when it does not repeat.
 */
export function queueEnded<T>(queue: Queue<T>): Queue<T> | undefined {
    const { at, order, repeat } = queue
    if (at < 0) return undefined
    if (repeat === 'one') return queue
    if (at + 1 < order.length) return { ...queue, at: at + 1 }
    return repeat === 'all' ? { ...queue, at: 0 } : undefined
}

/**
 * The queue after a shuffle, or after a return to the order of the list. The current item does not change. In
 * a shuffle, the current item is first, and the order comes from `seed` (or `random`), unless `order` gives
 * all of it. Without a shuffle, the order is that of the list, and the current item has its position in it.
 */
export function queueShuffle<T>(
    queue: Queue<T>,
    shuffle: boolean,
    options: { seed?: number | string; order?: readonly number[]; random?: () => number } = {},
): Queue<T> {
    const count = queue.items.length
    const current = queueIndex(queue)
    if (!shuffle) return { ...queue, order: inOrder(count), at: current, shuffle }
    if (count === 0) return { ...queue, shuffle }
    const given = options.order !== undefined && isOrder(options.order, count) ? [...options.order] : undefined
    const order = given ?? shuffledOrder(count, current, options.random ?? randomOf(options.seed))
    return { ...queue, order, at: order.indexOf(current), shuffle }
}

/** The queue with the given `repeat` mode. */
export function queueRepeat<T>(queue: Queue<T>, repeat: RepeatMode): Queue<T> {
    return repeat === queue.repeat ? queue : { ...queue, repeat }
}

/**
 * The queue with the `added` items. With `next` for `where`, they are immediately after the current item, in
 * the list and in the play order. With `end`, they are at the end of both. In an empty queue, the first added
 * item becomes the current item.
 */
export function queueAdd<T>(queue: Queue<T>, added: readonly T[], where: 'next' | 'end' = 'end'): Queue<T> {
    const count = added.length
    if (count === 0) return queue
    const current = queueIndex(queue)
    const next = where === 'next' && current >= 0
    const place = next ? current + 1 : queue.items.length
    const items = [...queue.items.slice(0, place), ...added, ...queue.items.slice(place)]
    // What is added goes after the current item, so it keeps its place; an empty queue starts on the first added.
    const at = Math.max(0, queue.at)
    if (!queue.shuffle) return { ...queue, items, order: inOrder(items.length), at }
    const moved = queue.order.map((index) => (index >= place ? index + count : index))
    const fresh = inOrder(count).map((index) => place + index)
    const order = next ? [...moved.slice(0, queue.at + 1), ...fresh, ...moved.slice(queue.at + 1)] : [...moved, ...fresh]
    return { ...queue, items, order, at }
}

/**
 * The queue without the items at `indexes` in the list. The current item does not change. If it is removed,
 * the item after it in the play order becomes the current item, or the item before it at the end.
 */
export function queueRemove<T>(queue: Queue<T>, indexes: number | readonly number[]): Queue<T> {
    const gone = new Set((typeof indexes === 'number' ? [indexes] : indexes).filter((index) => index >= 0 && index < queue.items.length))
    if (gone.size === 0) return queue
    // Each kept index moves down by the removed ones before it.
    const shift: number[] = []
    let removed = 0
    for (let index = 0; index < queue.items.length; index += 1) {
        shift.push(index - removed)
        if (gone.has(index)) removed += 1
    }
    const items = queue.items.filter((_, index) => !gone.has(index))
    const order = queue.order.filter((index) => !gone.has(index)).map((index) => shift[index])
    if (order.length === 0) return { ...queue, items, order, at: -1 }
    const current = queueIndex(queue)
    if (!gone.has(current)) return { ...queue, items, order, at: order.indexOf(shift[current]) }
    const before = queue.order.slice(0, queue.at).filter((index) => !gone.has(index)).length
    return { ...queue, items, order, at: Math.min(before, order.length - 1) }
}

/** `list` with the entry at `from` taken out and put back at `to`. */
function moved<V>(list: readonly V[], from: number, to: number): V[] {
    const next = [...list]
    const [entry] = next.splice(from, 1)
    next.splice(to, 0, entry)
    return next
}

/**
 * The queue after a move of an item in the play order, from position `from` to position `to`. It is for a
 * view that reorders the next items. When the queue has the order of the list, the list also changes. When it
 * is shuffled, only the play order changes. The current item does not change.
 */
export function queueMove<T>(queue: Queue<T>, from: number, to: number): Queue<T> {
    const count = queue.order.length
    if (from === to || from < 0 || to < 0 || from >= count || to >= count) return queue
    const current = queueIndex(queue)
    if (queue.shuffle) {
        const order = moved(queue.order, from, to)
        return { ...queue, order, at: order.indexOf(current) }
    }
    const places = moved(inOrder(count), from, to)
    return { ...queue, items: places.map((index) => queue.items[index]), at: places.indexOf(current) }
}

import type { WordsPart, WordMessages } from '../lib/words'
import type { TreeWords, TreeNode, TreeLoads, TreeRow, TreeDropPart, TreeOrder, TreeTarget, TreeKeyMove } from './Tree'

const NO_LOADS: TreeLoads = new Map()

export const TREE_WORDS: TreeWords = {
    actions: 'Actions',
    loading: 'Loading',
    failed: 'This level did not load.',
    retry: 'Try again',
    searching: 'Searching',
    searchFailed: 'The search did not answer.',
    empty: 'Nothing matches.',
    emptyBranch: 'Empty',
    moved: (item, into, place, count) => `${item} moved to ${place.toLocaleString('en-US')} of ${count.toLocaleString('en-US')} in ${into}`,
    topLevel: 'the top level',
    rename: (item) => `Rename ${item}`,
}

/** Where a catalog holds a tree's words, and the arguments its phrases name. */
export const TREE_PART: WordsPart<TreeWords> = { id: 'tree', words: TREE_WORDS, args: { moved: 'item into place count', rename: 'item' } }

/** A tree's phrases as ICU messages in English, for the catalog. */
export const TREE_MESSAGES: WordMessages<TreeWords> = {
    moved: '{item} moved to {place, number} of {count, number} in {into}',
    rename: 'Rename {item}',
}

/** A node's children as far as they are known: given, loaded, or not yet. */
export function childrenOf(node: TreeNode, loads: TreeLoads = NO_LOADS): readonly TreeNode[] | undefined {
    if (node.children !== undefined) return node.children
    const load = loads.get(node.id)
    return load?.state === 'done' ? load.children : undefined
}

/**
 * The lazy nodes among `rows` whose load has ended at a version of their children other than the
 * one `versionOf` says now, so their children are out of date and load again.
 */
export function staleLoads(
    rows: readonly TreeRow[],
    loads: TreeLoads,
    versionOf: (node: TreeNode) => string | number | undefined,
): string[] {
    const stale: string[] = []
    for (const row of rows) {
        if (row.status !== undefined || row.trail !== undefined) continue
        const load = loads.get(row.node.id)
        if (load !== undefined && load.state !== 'loading' && load.version !== versionOf(row.node)) stale.push(row.node.id)
    }
    return stale
}

/**
 * The row that takes the tree's one tab stop: the current row while it is drawn, and the first row
 * drawn while it is not, such as a long tree scrolled past it, so Tab still reaches the tree.
 */
export function tabStop(shown: readonly TreeRow[], current: TreeRow | undefined): TreeRow | undefined {
    if (current !== undefined && shown.includes(current)) return current
    return shown.find((row) => row.status === undefined)
}

/** Whether a node opens: it is given a list of children, even an empty one, or is marked as having some to load. */
export function isBranch(node: TreeNode, _loads: TreeLoads = NO_LOADS): boolean {
    return node.children !== undefined || node.hasChildren === true
}

/** The ids of every node whose label or one of whose descendants' labels matches the query, with their ancestors. */
export function treeMatches(nodes: readonly TreeNode[], query: string, loads: TreeLoads = NO_LOADS): Set<string> {
    const needle = query.trim().toLowerCase()
    const keep = new Set<string>()
    const visit = (node: TreeNode, path: string[]): boolean => {
        const own = node.label.toLowerCase().includes(needle)
        let below = false
        for (const child of childrenOf(node, loads) ?? []) below = visit(child, [...path, node.id]) || below
        if (own || below) {
            keep.add(node.id)
            for (const id of path) keep.add(id)
        }
        return own || below
    }
    for (const node of nodes) visit(node, [])
    return keep
}

/** The ids of a node's ancestors, from the top level down to its parent, or null when the loaded tree does not hold it. */
export function treeAncestors(nodes: readonly TreeNode[], id: string, loads: TreeLoads = NO_LOADS): string[] | null {
    const visit = (list: readonly TreeNode[], path: string[]): string[] | null => {
        for (const node of list) {
            if (node.id === id) return path
            const found = visit(childrenOf(node, loads) ?? [], [...path, node.id])
            if (found !== null) return found
        }
        return null
    }
    return visit(nodes, [])
}

/**
 * Which part of a row a point at `y` is in, given the row's top and height: a branch takes its
 * middle half as inside and its quarters as before and after; a leaf splits at its middle.
 */
export function dropPart(y: number, top: number, height: number, branch: boolean): TreeDropPart {
    const at = height > 0 ? (y - top) / height : 0.5
    if (!branch) return at < 0.5 ? 'before' : 'after'
    return at < 0.25 ? 'before' : at > 0.75 ? 'after' : 'inside'
}

/** The children of a branch, or the top level for null, as far as they are known. */
export function treeLevel(nodes: readonly TreeNode[], into: string | null, loads: TreeLoads = NO_LOADS): readonly TreeNode[] | undefined {
    if (into === null) return nodes
    const visit = (list: readonly TreeNode[]): readonly TreeNode[] | undefined | null => {
        for (const node of list) {
            if (node.id === into) return childrenOf(node, loads) ?? (node.hasChildren === true ? undefined : [])
            const found = visit(childrenOf(node, loads) ?? [])
            if (found !== null) return found
        }
        return null
    }
    return visit(nodes) ?? undefined
}

/** A node's parent (null for the top level) and its place among its parent's children, or null when the loaded tree does not hold it. */
export function treePlace(
    nodes: readonly TreeNode[],
    id: string,
    loads: TreeLoads = NO_LOADS,
): { parent: string | null; index: number } | null {
    const above = treeAncestors(nodes, id, loads)
    if (above === null) return null
    const parent = above[above.length - 1] ?? null
    const index = (treeLevel(nodes, parent, loads) ?? []).findIndex((node) => node.id === id)
    return { parent, index }
}

/** The node with `id`, as far as the tree is loaded. */
export function treeNode(nodes: readonly TreeNode[], id: string, loads: TreeLoads = NO_LOADS): TreeNode | undefined {
    for (const node of nodes) {
        if (node.id === id) return node
        const found = treeNode(childrenOf(node, loads) ?? [], id, loads)
        if (found !== undefined) return found
    }
    return undefined
}

/** The rows of a level a node is counted among: the others of its band, or every other without a band. */
function peers(level: readonly TreeNode[], id: string | null, band: string | undefined, order: TreeOrder | undefined): TreeNode[] {
    return level.filter((node) => node.id !== id && (band === undefined || order?.band?.(node) === band))
}

/** The band of the node with `id` under `order`, undefined without one. */
function bandOf(nodes: readonly TreeNode[], id: string | null, order: TreeOrder | undefined, loads: TreeLoads): string | undefined {
    if (id === null || order?.band === undefined) return undefined
    const node = treeNode(nodes, id, loads)
    return node === undefined ? undefined : order.band(node)
}

/**
 * Where a node dropped on a part of a row lands: at the end of the row's branch, or beside the row
 * in the row's own level. `id` is the node moved, left out of the count, or null for a thing from
 * outside the tree. Under an `order` the place is counted among the node's band, and a place beside
 * a row of another band, or beside any row in a sorted tree, is undefined. Undefined too when the
 * level is not loaded.
 */
export function treeTarget(
    nodes: readonly TreeNode[],
    id: string | null,
    row: Pick<TreeRow, 'node' | 'parent'>,
    part: TreeDropPart,
    loads: TreeLoads = NO_LOADS,
    order?: TreeOrder,
): TreeTarget | undefined {
    const into = part === 'inside' ? row.node.id : row.parent
    const level = treeLevel(nodes, into, loads)
    if (level === undefined) return part === 'inside' ? { into, index: 0 } : undefined
    const others = peers(level, id, bandOf(nodes, id, order, loads), order)
    if (part === 'inside') return { into, index: others.length }
    if (order?.sorted === true) return undefined
    const at = others.findIndex((node) => node.id === row.node.id)
    return at === -1 ? undefined : { into, index: part === 'before' ? at : at + 1 }
}

/** Where a node dropped on the tree's own ground lands: at the top level's end, among its band under an `order`. */
export function treeTopTarget(nodes: readonly TreeNode[], id: string | null, loads: TreeLoads = NO_LOADS, order?: TreeOrder): TreeTarget {
    return { into: null, index: peers(nodes, id, bandOf(nodes, id, order, loads), order).length }
}

/** A node's parent and its place among its parent's children, counted among its band under an `order`. */
function placeIn(nodes: readonly TreeNode[], id: string, loads: TreeLoads, order: TreeOrder | undefined) {
    const place = treePlace(nodes, id, loads)
    const band = bandOf(nodes, id, order, loads)
    if (place === null || band === undefined) return place
    const level = treeLevel(nodes, place.parent, loads) ?? []
    return { parent: place.parent, index: peers(level, null, band, order).findIndex((node) => node.id === id) }
}

/**
 * Whether a node may be moved to a place: never into itself or below itself, and never to where it
 * already is. A place in its own level reorders it, save in a sorted tree, where it changes nothing.
 */
export function canMoveTo(
    nodes: readonly TreeNode[],
    id: string,
    target: TreeTarget,
    loads: TreeLoads = NO_LOADS,
    order?: TreeOrder,
): boolean {
    if (target.into === id) return false
    const place = placeIn(nodes, id, loads, order)
    if (place === null) return false
    if (target.into !== null && (treeAncestors(nodes, target.into, loads) ?? []).includes(id)) return false
    if (order?.sorted === true && place.parent === target.into) return false
    return !(place.parent === target.into && place.index === target.index)
}

/**
 * Where a node goes on a key, or undefined when it cannot go that way. Under an `order` it steps
 * among its band, goes in at its band's end, and out beside its parent when they share a band, else
 * to its band's start; in a sorted tree it only goes in and out, at its band's end.
 */
export function treeKeyTarget(
    nodes: readonly TreeNode[],
    id: string,
    by: TreeKeyMove,
    loads: TreeLoads = NO_LOADS,
    order?: TreeOrder,
): TreeTarget | undefined {
    const whole = treePlace(nodes, id, loads)
    const place = placeIn(nodes, id, loads, order)
    if (whole === null || place === null || whole.index === -1) return undefined
    const sorted = order?.sorted === true
    const band = bandOf(nodes, id, order, loads)
    const level = treeLevel(nodes, place.parent, loads) ?? []
    const count = peers(level, null, band, order).length
    if (by === 'up') return !sorted && place.index > 0 ? { into: place.parent, index: place.index - 1 } : undefined
    if (by === 'down') return !sorted && place.index < count - 1 ? { into: place.parent, index: place.index + 1 } : undefined
    if (by === 'in') {
        const above = level[whole.index - 1]
        const inside = above === undefined || !isBranch(above, loads) ? undefined : childrenOf(above, loads)
        return above === undefined || inside === undefined ? undefined : { into: above.id, index: peers(inside, id, band, order).length }
    }
    if (place.parent === null) return undefined
    const parent = placeIn(nodes, place.parent, loads, order)
    if (parent === null) return undefined
    if (sorted) return { into: parent.parent, index: peers(treeLevel(nodes, parent.parent, loads) ?? [], id, band, order).length }
    const above = treeNode(nodes, place.parent, loads)
    const together = band === undefined || (above !== undefined && order?.band?.(above) === band)
    return { into: parent.parent, index: together ? parent.index + 1 : 0 }
}

/**
 * The tree with the node `id` moved to `target`, for an app that holds its tree whole: taken from
 * where it is and put among the target's children at its place. A target that held no children
 * gets them.
 */
export function moveTreeNode(nodes: readonly TreeNode[], id: string, target: TreeTarget): TreeNode[] {
    let moved: TreeNode | undefined
    const without = (list: readonly TreeNode[]): TreeNode[] =>
        list.flatMap((node) => {
            if (node.id === id) {
                moved = node
                return []
            }
            return node.children === undefined ? [node] : [{ ...node, children: without(node.children) }]
        })
    const rest = without(nodes)
    if (moved === undefined) return [...nodes]
    const node = moved
    const put = (list: readonly TreeNode[]) => {
        const next = [...list]
        next.splice(Math.max(0, Math.min(target.index, list.length)), 0, node)
        return next
    }
    if (target.into === null) return put(rest)
    const into = (list: readonly TreeNode[]): TreeNode[] =>
        list.map((each) =>
            each.id === target.into
                ? { ...each, children: put(each.children ?? []) }
                : each.children === undefined
                  ? each
                  : { ...each, children: into(each.children) },
        )
    return into(rest)
}

/** The ids of every node with a chosen node somewhere under it. */
export function treeHolding(nodes: readonly TreeNode[], chosen: ReadonlySet<string>, loads: TreeLoads = NO_LOADS): Set<string> {
    const out = new Set<string>()
    const visit = (node: TreeNode): boolean => {
        let below = false
        for (const child of childrenOf(node, loads) ?? []) below = visit(child) || below
        if (below) out.add(node.id)
        return below || chosen.has(node.id)
    }
    for (const node of nodes) visit(node)
    return out
}

/**
 * The rows a reader sees: the open nodes' children in order, or every match and its ancestors while
 * searching. An open node whose children are not loaded yet shows a loading or a failed row under it,
 * and an open branch with nothing in it an empty row.
 */
export function visibleRows(
    nodes: readonly TreeNode[],
    open: ReadonlySet<string>,
    matches: ReadonlySet<string> | null,
    loads: TreeLoads = NO_LOADS,
): TreeRow[] {
    const rows: TreeRow[] = []
    const walk = (list: readonly TreeNode[], level: number, parent: string | null) => {
        for (const node of list) {
            if (matches !== null && !matches.has(node.id)) continue
            rows.push({ node, level, parent })
            if (!isBranch(node, loads) || (matches === null && !open.has(node.id))) continue
            const children = childrenOf(node, loads)
            if (children !== undefined && children.length > 0) walk(children, level + 1, node.id)
            else if (children !== undefined) {
                if (matches === null) rows.push({ node, level: level + 1, parent: node.id, status: 'empty' })
            } else if (matches === null) {
                const status = loads.get(node.id)?.state === 'failed' ? 'failed' : 'loading'
                rows.push({ node, level: level + 1, parent: node.id, status })
            }
        }
    }
    walk(nodes, 1, null)
    return rows
}

/** The separators a label's end is kept from with `cut="middle"`, the last one found. */
const TAIL_SEPARATORS = [': ', ' - ', ' \u2013 ', ' \u2014 ', ' / ', ', ', ' | ']

/** The longest end kept whole from a separator or a word; past it, the end keeps its last TAIL_CHARS characters. */
const TAIL_MAX = 24

const TAIL_CHARS = 12

/**
 * Where `cut="middle"` splits a label: the part from its last separator on, when that is short, as
 * the ": Sheet 170" that tells a series apart; else its last words. 0 keeps it whole.
 */
export function labelTail(label: string): number {
    const at = Math.max(...TAIL_SEPARATORS.map((separator) => label.lastIndexOf(separator)))
    if (at > 0 && label.length - at <= TAIL_MAX) return at
    // From the start of the word the last TAIL_CHARS characters begin in, so no word is split; a
    // shorter label keeps its last word, so a column cuts its rows alike. One word stays whole.
    const word = label.lastIndexOf(' ', label.length - TAIL_CHARS)
    if (word <= 0) return Math.max(0, label.lastIndexOf(' '))
    return label.length - word <= TAIL_MAX ? word : label.length - TAIL_CHARS
}

/**
 * Where a middle cut may start its tail, longest first: `labelTail`'s split, then each word after it,
 * so a row too narrow for the whole tail keeps its last word or two rather than cutting at the end.
 */
export function tailStarts(label: string, from: number): number[] {
    const starts = [from]
    for (let at = label.indexOf(' ', from + 1); at > 0 && at < label.length - 1; at = label.indexOf(' ', at + 1)) starts.push(at)
    return starts
}

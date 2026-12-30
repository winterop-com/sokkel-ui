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

/** The known children of a node: from the app, from a load, or undefined when they are not loaded yet. */
export function childrenOf(node: TreeNode, loads: TreeLoads = NO_LOADS): readonly TreeNode[] | undefined {
    if (node.children !== undefined) return node.children
    const load = loads.get(node.id)
    return load?.state === 'done' ? load.children : undefined
}

/**
 * The lazy nodes in `rows` whose children are out of date, and must load again. Their load ended at a
 * version of the children that is different from the version that `versionOf` gives now.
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
 * The row that is the one tab stop of the tree. It is the current row if it shows. If it does not, as
 * after a scroll in a long tree, it is the first shown row. Thus Tab can still go to the tree.
 */
export function tabStop(shown: readonly TreeRow[], current: TreeRow | undefined): TreeRow | undefined {
    if (current !== undefined && shown.includes(current)) return current
    return shown.find((row) => row.status === undefined)
}

/** Whether a node can open: it has a list of children, also an empty one, or a mark that it has children to load. */
export function isBranch(node: TreeNode, _loads: TreeLoads = NO_LOADS): boolean {
    return node.children !== undefined || node.hasChildren === true
}

/**
 * The ids of every node that matches the query, and of their ancestors. A node matches when its label
 * or the label of a descendant matches.
 */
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

/** The ids of a node's ancestors, from the top level to its parent, or null when the node is not in the loaded tree. */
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
 * The part of a row that contains a point at `y`, from the top and height of the row. For a branch,
 * the middle half is inside, and the upper and lower quarters are before and after. A leaf splits at
 * its middle.
 */
export function dropPart(y: number, top: number, height: number, branch: boolean): TreeDropPart {
    const at = height > 0 ? (y - top) / height : 0.5
    if (!branch) return at < 0.5 ? 'before' : 'after'
    return at < 0.25 ? 'before' : at > 0.75 ? 'after' : 'inside'
}

/** The children of a branch, or the top level for null, if they are known. */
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

/**
 * The parent of a node (null for the top level) and its place among the children of the parent. Null
 * when the node is not in the loaded tree.
 */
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

/** The node with `id`, if it is in the loaded tree. */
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
 * The new place of a node after a drop on a part of a row. It is at the end of the row's branch, or
 * beside the row in the row's own level. `id` is the moved node, which the count leaves out, or null
 * for a thing from outside the tree.
 *
 * With an `order`, the place counts among the band of the node. The result is undefined for a place
 * beside a row of a different band, or beside any row in a sorted tree. It is also undefined when the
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

/** The new place of a node after a drop on the background of the tree. It is the end of the top level, among its band with an `order`. */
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
 * Whether a node can move to a place. It can never move into itself or below itself, or to its
 * current place. A place in its own level changes the order, except in a sorted tree, where it
 * changes nothing.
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
 * The place to which a key moves a node, or undefined when it cannot move that way. With an `order`,
 * the node moves by one place among its band. It goes in at the end of its band. It goes out beside
 * its parent when they have the same band, or else to the start of its band. In a sorted tree, it
 * only goes in and out, at the end of its band.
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
 * The tree after the node `id` moves to `target`, for an app that keeps its full tree. The node
 * leaves its old place and goes to its new place among the children of the target. If the target had
 * no children, it gets a list with the node. If the target is not in the tree, or is in the moved
 * node, the tree does not change.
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
    // `rest` has no part of the moved node, so a target in that node is not found here.
    if (target.into !== null && treeNode(rest, target.into) === undefined) return [...nodes]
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

/** The ids of every node with a selected node at any level below it. */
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
 * The rows that a reader sees: the children of the open nodes in order, or during a search every
 * match and its ancestors. An open node whose children are not loaded yet has a loading or a failed
 * row under it. An open branch without children has an empty row.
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
 * The index at which `cut="middle"` splits a label. The tail starts at the last separator, when the
 * part after it is short, such as the ": Sheet 170" that is different in each label of a series.
 * Otherwise the tail is the last words. 0 does not split the label.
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
 * The places where the tail of a middle cut can start, the longest tail first. They are the split of
 * `labelTail`, then each word after it. Thus a row that is too narrow for the full tail keeps its
 * last one or two words, and is not cut at the end.
 */
export function tailStarts(label: string, from: number): number[] {
    const starts = [from]
    for (let at = label.indexOf(' ', from + 1); at > 0 && at < label.length - 1; at = label.indexOf(' ', at + 1)) starts.push(at)
    return starts
}

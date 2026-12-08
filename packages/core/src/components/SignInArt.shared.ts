import type { FlowShape } from './SignInArt'

/** A stream of numbers in [0, 1) that is the same for the same seed, so a drawing never changes between renders. */
export function seeded(seed: number): () => number {
    let state = Math.trunc(seed) >>> 0 || 1
    return () => {
        state = (state + 0x6d2b79f5) >>> 0
        let mixed = state
        mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1)
        mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61)
        return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
    }
}

/** The heights, 0 to 1, of a row of level bars: a few soft peaks with some grain, the tallest at 1. */
export function levelHeights(count: number, seed: number): number[] {
    const random = seeded(seed)
    const peaks = Array.from({ length: 3 }, () => ({
        at: random() * count,
        width: 3 + random() * (count / 8),
        height: 0.45 + random() * 0.55,
    }))
    const raw = Array.from(
        { length: count },
        (_, index) =>
            0.08 + peaks.reduce((sum, peak) => sum + peak.height * Math.exp(-(((index - peak.at) / peak.width) ** 2)), 0) + random() * 0.14,
    )
    const top = Math.max(...raw)
    return raw.map((value) => Math.max(0.05, value / top))
}

export interface FlowNode {
    x: number
    y: number
    column: number
}

export interface FlowEdge {
    from: number
    to: number
    lit: boolean
}

export const WIDE = 720

export const HIGH = 560

export const NODE_W = 72

export const NODE_H = 36

/** A small graph of nodes in columns, each joined to its nearest neighbors on either side, with one lit path from the first to the last. */
export function flowGraph(seed: number, { columns: wanted = 6, rows = [2, 4] }: FlowShape = {}): { nodes: FlowNode[]; edges: FlowEdge[] } {
    const COLUMNS = Math.max(2, Math.round(wanted))
    const fewest = Math.max(1, Math.round(Math.min(rows[0], rows[1])))
    const most = Math.max(fewest, Math.round(Math.max(rows[0], rows[1])))
    const random = seeded(seed)
    const step = (WIDE - NODE_W - 16) / (COLUMNS - 1)
    const nodes: FlowNode[] = []
    const columns: number[][] = []
    for (let column = 0; column < COLUMNS; column += 1) {
        const ends = column === 0 || column === COLUMNS - 1
        const count = ends ? 1 : fewest + Math.floor(random() * (most - fewest + 1))
        const spacing = HIGH / (count + 1)
        columns.push([])
        for (let row = 0; row < count; row += 1) {
            const jitter = ends ? 0 : (random() - 0.5) * spacing * 0.4
            columns[column].push(nodes.length)
            nodes.push({ x: 8 + column * step, y: spacing * (row + 1) + jitter - NODE_H / 2, column })
        }
    }
    const keys = new Set<string>()
    const edges: FlowEdge[] = []
    const join = (from: number, to: number) => {
        const key = `${String(from)}-${String(to)}`
        if (keys.has(key)) return
        keys.add(key)
        edges.push({ from, to, lit: false })
    }
    const nearest = (y: number, among: number[]) =>
        among.reduce((best, index) => (Math.abs(nodes[index].y - y) < Math.abs(nodes[best].y - y) ? index : best))
    for (let column = 0; column < COLUMNS - 1; column += 1) {
        const here = columns[column]
        const next = columns[column + 1]
        for (const index of next) join(nearest(nodes[index].y, here), index)
        for (const index of here) join(index, nearest(nodes[index].y, next))
    }
    let at = columns[0][0]
    while (nodes[at].column < COLUMNS - 1) {
        const ways = edges.filter((edge) => edge.from === at)
        const way = ways[Math.floor(random() * ways.length)]
        way.lit = true
        at = way.to
    }
    return { nodes, edges }
}

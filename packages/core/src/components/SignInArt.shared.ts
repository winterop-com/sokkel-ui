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

/** One straight street across the whole map: an avenue as x = at + slope · y, a cross street as y = at + slope · x. */
export interface StreetLine {
    at: number
    slope: number
}

export interface StreetMap {
    avenues: StreetLine[]
    streets: StreetLine[]
    /** Short side streets, one block long, as [x1, y1, x2, y2]. */
    sides: [number, number, number, number][]
    /** The route's corners, from the start to the end, along the avenues and streets. */
    route: [number, number][]
}

/** How many streets run on past each edge of a street map, beyond those counted. */
const BEYOND = 3

/** Where avenue `avenue` crosses street `street`. */
export function crossing(avenue: StreetLine, street: StreetLine): [number, number] {
    const x = (avenue.at + avenue.slope * street.at) / (1 - avenue.slope * street.slope)
    return [x, street.at + street.slope * x]
}

/**
 * A small city of long avenues at a slight angle and cross streets about square to them, a few
 * one-block side streets between, and a route along them from low on the left to high on the
 * right, turning at crossings. The same seed gives the same city.
 */
export function streetMap(seed: number, { avenues: wantedAvenues = 6, streets: wantedStreets = 5 } = {}): StreetMap {
    const random = seeded(seed)
    const count = (wanted: number) => Math.max(3, Math.round(wanted))
    const tilt = (random() - 0.5) * 0.3
    // The counted streets fill the middle 70 percent of the map, where the route runs, so a box of any
    // shape that crops the map keeps it whole; as many again run on past each edge.
    const spread = (total: number, size: number, slope: () => number, across: number): StreetLine[] => {
        const step = (size * 0.7) / (total - 1)
        return Array.from({ length: total + 2 * BEYOND }, (_, index) => {
            const middle = size * 0.15 + step * (index - BEYOND) + (random() - 0.5) * step * 0.35
            const lean = slope()
            return { at: middle - (lean * across) / 2, slope: lean }
        })
    }
    const avenues = spread(count(wantedAvenues), WIDE, () => tilt + (random() - 0.5) * 0.06, HIGH)
    const streets = spread(count(wantedStreets), HIGH, () => -tilt + (random() - 0.5) * 0.06, WIDE)
    const sides: [number, number, number, number][] = []
    for (let index = 0; index + 1 < avenues.length; index += 1) {
        if (random() < 0.4) continue
        const street = Math.floor(random() * (streets.length - 1))
        const between = { at: (streets[street].at + streets[street + 1].at) / 2, slope: streets[street].slope }
        sides.push([...crossing(avenues[index], between), ...crossing(avenues[index + 1], between)])
    }
    for (let index = 0; index + 1 < streets.length; index += 1) {
        if (random() < 0.5) continue
        const avenue = Math.floor(random() * (avenues.length - 1))
        const between = { at: (avenues[avenue].at + avenues[avenue + 1].at) / 2, slope: avenues[avenue].slope }
        sides.push([...crossing(between, streets[index]), ...crossing(between, streets[index + 1])])
    }
    const first = { avenue: BEYOND + 1, street: streets.length - 2 - BEYOND }
    const last = { avenue: avenues.length - 2 - BEYOND, street: BEYOND + 1 }
    const across = last.avenue - first.avenue
    const up = first.street - last.street
    const turn = across > 1 ? 1 + Math.floor(random() * (across - 1)) : across
    const climb = up > 1 ? 1 + Math.floor(random() * (up - 1)) : up
    const corners: { avenue: number; street: number }[] = [first]
    const go = (avenue: number, street: number) => {
        const at = corners[corners.length - 1]
        if (at.avenue !== avenue || at.street !== street) corners.push({ avenue, street })
    }
    if (random() < 0.5) {
        go(first.avenue + turn, first.street)
        go(first.avenue + turn, first.street - climb)
        go(last.avenue, first.street - climb)
        go(last.avenue, last.street)
    } else {
        go(first.avenue, first.street - climb)
        go(first.avenue + turn, first.street - climb)
        go(first.avenue + turn, last.street)
        go(last.avenue, last.street)
    }
    const route = corners.map((corner) => crossing(avenues[corner.avenue], streets[corner.street]))
    return { avenues, streets, sides, route }
}

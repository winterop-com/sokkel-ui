import type { FlowShape } from './SignInArt'

/** A stream of numbers in [0, 1) that is the same for the same seed, so that a drawing never changes between renders. */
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

/** The heights of a row of level bars, from 0 to 1. They have a few soft peaks with some noise, and the tallest is 1. */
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

/**
 * A small graph of nodes in columns. Each node has lines to its nearest neighbors on both sides, and
 * one lit path goes from the first node to the last.
 */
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

/** One straight street across the full map. An avenue is x = at + slope · y, and a cross street is y = at + slope · x. */
export interface StreetLine {
    at: number
    slope: number
}

export interface StreetMap {
    avenues: StreetLine[]
    streets: StreetLine[]
    /** Short side streets that are one block long, as [x1, y1, x2, y2]. */
    sides: [number, number, number, number][]
    /** The corners of the route, from the start to the end, along the avenues and streets. */
    route: [number, number][]
}

/** How many streets run on past each edge of a street map, beyond those counted. */
const BEYOND = 3

/** The point where avenue `avenue` crosses street `street`. */
export function crossing(avenue: StreetLine, street: StreetLine): [number, number] {
    const x = (avenue.at + avenue.slope * street.at) / (1 - avenue.slope * street.slope)
    return [x, street.at + street.slope * x]
}

/**
 * A small city with long avenues at a small angle and cross streets almost perpendicular to them. A
 * few side streets, one block long, are between them. A route goes along them from low on the left
 * to high on the right, and turns at crossings. The same seed gives the same city.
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

/** A contour map: the lines of each level as one SVG path, the lit level, and the summit inside the lit line. */
export interface ContourMap {
    /** One path for each level, from the lowest to the highest. Each path is a series of short segments. */
    levels: string[]
    /** The index of the lit level, which is the one around the summit. */
    lit: number
    /** The highest point, in the box of the map. */
    summit: readonly [number, number]
}

/** The contours' reach past the map's edges, so none ends inside a box that crops it. */
const CONTOUR_REACH = 120

/** The grid the heights are read on, in the map's units. */
const CONTOUR_CELL = 10

/**
 * A map of low hills for the art of a sign-in screen. It has a few soft hills (`hills`, the tallest
 * in the middle third of the map) on a small slope. Marching squares cut it into `levels` contour
 * lines, and the same seed gives the same map. The lit level is the line around the summit that is
 * nearest to its top.
 */
export function contourMap(
    seed: number,
    { levels: wanted = 9, hills: hillCount = 4 }: { levels?: number; hills?: number } = {},
): ContourMap {
    const levels = Math.max(1, Math.round(wanted))
    const random = seeded(seed)
    const hills = Array.from({ length: Math.max(1, Math.round(hillCount)) }, (_, index) => {
        const first = index === 0
        return {
            x: first ? WIDE * (0.38 + random() * 0.24) : random() * WIDE,
            y: first ? HIGH * (0.36 + random() * 0.28) : random() * HIGH,
            spreadX: 90 + random() * (first ? 120 : 160),
            spreadY: 80 + random() * (first ? 100 : 140),
            angle: random() * Math.PI,
            height: first ? 1 : 0.3 + random() * 0.45,
        }
    })
    const tilt = { x: (random() - 0.5) * 0.4, y: (random() - 0.5) * 0.4 }
    const heightAt = (x: number, y: number) =>
        hills.reduce((sum, hill) => {
            const dx = x - hill.x
            const dy = y - hill.y
            const cos = Math.cos(hill.angle)
            const sin = Math.sin(hill.angle)
            const u = (dx * cos + dy * sin) / hill.spreadX
            const v = (dy * cos - dx * sin) / hill.spreadY
            return sum + hill.height * Math.exp(-(u * u + v * v))
        }, 0) +
        tilt.x * (x / WIDE - 0.5) +
        tilt.y * (y / HIGH - 0.5)
    const left = -CONTOUR_REACH
    const top = -CONTOUR_REACH
    const columns = Math.ceil((WIDE + 2 * CONTOUR_REACH) / CONTOUR_CELL) + 1
    const rows = Math.ceil((HIGH + 2 * CONTOUR_REACH) / CONTOUR_CELL) + 1
    const grid: number[][] = Array.from({ length: rows }, (_, row) =>
        Array.from({ length: columns }, (_, column) => heightAt(left + column * CONTOUR_CELL, top + row * CONTOUR_CELL)),
    )
    let low = Infinity
    let high = -Infinity
    let summit: readonly [number, number] = [WIDE / 2, HIGH / 2]
    for (let row = 0; row < rows; row++)
        for (let column = 0; column < columns; column++) {
            const value = grid[row][column]
            low = Math.min(low, value)
            if (value > high) {
                high = value
                summit = [left + column * CONTOUR_CELL, top + row * CONTOUR_CELL]
            }
        }
    const span = high - low || 1
    const thresholds = Array.from({ length: levels }, (_, index) => low + (span * (index + 1)) / (levels + 1))
    const point = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`
    const paths = thresholds.map((level) => {
        const parts: string[] = []
        for (let row = 0; row < rows - 1; row++) {
            for (let column = 0; column < columns - 1; column++) {
                const x = left + column * CONTOUR_CELL
                const y = top + row * CONTOUR_CELL
                const a = grid[row][column]
                const b = grid[row][column + 1]
                const c = grid[row + 1][column + 1]
                const d = grid[row + 1][column]
                const shape = (a > level ? 8 : 0) | (b > level ? 4 : 0) | (c > level ? 2 : 0) | (d > level ? 1 : 0)
                if (shape === 0 || shape === 15) continue
                const along = (from: number, to: number) => (level - from) / (to - from)
                const north = point(x + CONTOUR_CELL * along(a, b), y)
                const east = point(x + CONTOUR_CELL, y + CONTOUR_CELL * along(b, c))
                const south = point(x + CONTOUR_CELL * along(d, c), y + CONTOUR_CELL)
                const west = point(x, y + CONTOUR_CELL * along(a, d))
                const pairs: Record<number, [string, string][]> = {
                    1: [[west, south]],
                    2: [[south, east]],
                    3: [[west, east]],
                    4: [[north, east]],
                    5: [
                        [west, north],
                        [south, east],
                    ],
                    6: [[north, south]],
                    7: [[west, north]],
                    8: [[west, north]],
                    9: [[north, south]],
                    10: [
                        [west, south],
                        [north, east],
                    ],
                    11: [[north, east]],
                    12: [[west, east]],
                    13: [[south, east]],
                    14: [[west, south]],
                }
                for (const [from, to] of pairs[shape]) parts.push(`M${from}L${to}`)
            }
        }
        return parts.join('')
    })
    // The lit line rings the summit alone: a level over every other hill's top, close under the summit.
    const others = Math.max(-Infinity, ...hills.slice(1).map((hill) => heightAt(hill.x, hill.y)))
    const under = thresholds.findLastIndex((level) => level < high - span * 0.12)
    const alone = thresholds.findIndex((level) => level > others + span * 0.03 && level < high)
    const lit = Math.max(0, alone === -1 ? under : Math.max(alone, under))
    return { levels: paths, lit, summit }
}

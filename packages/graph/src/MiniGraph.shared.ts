import {
    type GraphShape,
    type PlacedGraph,
    type GraphDirection,
    type GraphRouting,
    type ElkEngine,
    shapeSignature,
    layoutGraph,
} from './layout'
import type { MiniGraphStep } from './MiniGraph'

/** The size of every step in the layout of a mini graph, before the drawing is scaled to its box. */
export const MINI_NODE = { width: 24, height: 12 }

/** The number of pixels for one unit of the drawing at its natural scale. */
export const MINI_SCALE = 0.6

/**
 * The shape of a mini graph. It has one box for each step, all with the same size. An edge goes to a step
 * from each step that it needs. With `reduce`, there is no edge where another path already gives the same
 * order. Thus a step that waits for all steps before it has one line and not many.
 */
export function miniGraphShape(steps: readonly MiniGraphStep[], reduce = false): GraphShape {
    const known = new Set(steps.map((step) => step.code))
    const seen = new Set<string>()
    const edges = steps.flatMap((step) =>
        step.needs.flatMap((need) => {
            const id = `${need}->${step.code}`
            if (!known.has(need) || need === step.code || seen.has(id)) return []
            seen.add(id)
            return [{ id, source: need, target: step.code }]
        }),
    )
    return { nodes: steps.map((step) => ({ id: step.code, ...MINI_NODE })), edges: reduce ? reduced(edges) : edges }
}

/** The edges whose target cannot be reached from their source by any other path. */
function reduced<Edge extends { source: string; target: string }>(edges: readonly Edge[]): Edge[] {
    const after = new Map<string, string[]>()
    for (const edge of edges) after.set(edge.source, [...(after.get(edge.source) ?? []), edge.target])
    const implied = (edge: Edge): boolean => {
        const seen = new Set<string>()
        const stack = (after.get(edge.source) ?? []).filter((next) => next !== edge.target)
        while (stack.length > 0) {
            const next = stack.pop() as string
            if (next === edge.target) return true
            if (seen.has(next)) continue
            seen.add(next)
            stack.push(...(after.get(next) ?? []))
        }
        return false
    }
    return edges.filter((edge) => !implied(edge))
}

/** The most placements kept; a list of many pipelines of one shape asks elk once. */
const KEPT = 400

export const placements = new Map<string, PlacedGraph>()

const asking = new Map<string, Promise<PlacedGraph>>()

/**
 * The shape of a mini graph with the positions from elk, compact and with the given routing. The function
 * stores the positions by signature. Thus elk runs only one time for many rows with the same pipeline.
 */
export function placeMiniGraph(
    shape: GraphShape,
    direction: GraphDirection = 'right',
    routing: GraphRouting = 'orthogonal',
    elk?: ElkEngine,
): Promise<PlacedGraph> {
    const signature = shapeSignature(shape, direction, { routing, spacing: 'compact' })
    const held = placements.get(signature)
    if (held !== undefined) return Promise.resolve(held)
    const pending = asking.get(signature)
    if (pending !== undefined) return pending
    const asked = layoutGraph(shape, direction, elk, { routing, spacing: 'compact' }).then(
        (placed) => {
            asking.delete(signature)
            if (placements.size >= KEPT) placements.delete(placements.keys().next().value as string)
            placements.set(signature, placed)
            return placed
        },
        (reason: unknown) => {
            asking.delete(signature)
            throw reason
        },
    )
    asking.set(signature, asked)
    return asked
}

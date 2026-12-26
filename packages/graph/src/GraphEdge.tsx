'use client'

import {
    BaseEdge,
    EdgeLabelRenderer,
    getBezierPath,
    getSmoothStepPath,
    getStraightPath,
    Position,
    useReactFlow,
    type Edge,
    type EdgeProps,
} from '@xyflow/react'
import { Plus } from 'lucide-react'
import { useContext } from 'react'

import type { Status } from '@winterop-com/sokkel-ui/StatusChip'
import { useStatus } from '@winterop-com/sokkel-ui/StatusProvider'

import { GraphBendContext, GraphEditingContext } from './context'
import { edgePath, midpointOf, type GraphPoint, type GraphRouting } from './layout'

/** The data of a graph edge: the route from elk, when there is one, and the look of the edge. */
export interface GraphEdgeData extends Record<string, unknown> {
    points?: GraphPoint[]
    /** How the edge draws its route, the same as the routing that elk got. The default is `orthogonal`. */
    routing?: GraphRouting
    labelAt?: GraphPoint
    label?: string
    /**
     * The strength of the line. `quiet` is dashed, for a path that is not taken yet. `strong` is darker, for
     * the path in use. A chosen edge has the foreground color.
     */
    tone?: 'plain' | 'quiet' | 'strong'
    /** A state whose hue the line gets, mixed strongly toward the normal line color. It is the final state of the source. */
    tint?: Status | (string & {})
    /**
     * The movement on the edge now. `flowing` shows dashes that move toward the target. `lit` is the same
     * line without movement, for reduced motion. `pulse` is one brighter pulse to the target, which then
     * stops.
     */
    motion?: GraphEdgeMotion
    /** Makes the line dashed, independent of its tone. By default, only a `quiet` edge is dashed. */
    dashed?: boolean
    /** Shows an arrowhead at the target end. */
    arrow?: boolean
    /** The edge starts and ends at the same node. It shows as a loop beside the node. */
    loop?: boolean
}

/** The movement on an edge. */
export type GraphEdgeMotion = 'flowing' | 'lit' | 'pulse'

/** The stroke of an edge data travels: the ink, over whatever it carries. */
const MOVING = 'color-mix(in oklab, var(--foreground) 75%, var(--graph-edge))'

/** The edge kind for which React Flow draws a graph edge. */
export type GraphEdgeKind = Edge<GraphEdgeData, 'graph'>

const ARROW = 7

/** The arrowhead at `tip`, pointing the way the edge last ran. */
function arrowPath(tip: GraphPoint, from: GraphPoint): string {
    const length = Math.hypot(tip.x - from.x, tip.y - from.y) || 1
    const ux = (tip.x - from.x) / length
    const uy = (tip.y - from.y) / length
    const base = { x: tip.x - ux * ARROW, y: tip.y - uy * ARROW }
    const half = ARROW / 2
    return `M ${String(tip.x)} ${String(tip.y)} L ${String(base.x - uy * half)} ${String(base.y + ux * half)} L ${String(base.x + uy * half)} ${String(base.y - ux * half)} Z`
}

/** The point an edge arriving on a side of a box comes from, one arrow's length out. */
function behind(tip: GraphPoint, side: Position): GraphPoint {
    if (side === Position.Left) return { x: tip.x - ARROW, y: tip.y }
    if (side === Position.Right) return { x: tip.x + ARROW, y: tip.y }
    if (side === Position.Top) return { x: tip.x, y: tip.y - ARROW }
    return { x: tip.x, y: tip.y + ARROW }
}

const LOOP = 36

/** A loop from a node's source handle back to its target handle: over the top drawn right, round the right side drawn down. */
function loopOf(sx: number, sy: number, tx: number, ty: number, down: boolean): { path: string; from: GraphPoint; labelAt: GraphPoint } {
    if (down) {
        const side = Math.max(sx, tx) + LOOP * 2
        return {
            path: `M ${String(sx)} ${String(sy)} C ${String(side)} ${String(sy + LOOP)}, ${String(side)} ${String(ty - LOOP)}, ${String(tx)} ${String(ty)}`,
            from: { x: tx + 4, y: ty - ARROW },
            labelAt: { x: side - LOOP / 2, y: (sy + ty) / 2 },
        }
    }
    const top = Math.min(sy, ty) - LOOP * 1.6
    return {
        path: `M ${String(sx)} ${String(sy)} C ${String(sx + LOOP)} ${String(top)}, ${String(tx - LOOP)} ${String(top)}, ${String(tx)} ${String(ty)}`,
        from: { x: tx - ARROW, y: ty - 4 },
        labelAt: { x: (sx + tx) / 2, y: top + LOOP * 0.4 },
    }
}

export type GraphEdgeProps = EdgeProps<GraphEdgeKind>

/**
 * One edge, along the route from elk. Until elk gives the route, it is a stepped line between the two
 * handles. A label is in the space that elk made for it, or at the middle of the line. On a canvas whose
 * `editing` has `onInsert`, an edge without a label shows an add button at its middle while it is hovered or
 * chosen.
 */
export function GraphEdge({
    id,
    source,
    target,
    data,
    selected,
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
}: GraphEdgeProps) {
    const points = data?.points
    const routed = points !== undefined && points.length >= 2 && data?.loop !== true
    const routing = data?.routing ?? 'orthogonal'
    const ends = { sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition }
    const bend = useContext(GraphBendContext)
    // Until elk has answered, the line between the two handles is drawn in the routing asked for.
    const [rough, middleX, middleY] =
        routing === 'splines'
            ? getBezierPath(ends)
            : routing === 'polyline'
              ? getStraightPath(ends)
              : getSmoothStepPath({ ...ends, borderRadius: bend })
    const loop = data?.loop === true ? loopOf(sourceX, sourceY, targetX, targetY, sourcePosition === Position.Bottom) : null
    const path = loop?.path ?? (routed ? edgePath(points, routing, bend) : rough)
    const tip = routed ? (points[points.length - 1] as GraphPoint) : { x: targetX, y: targetY }
    const from = loop?.from ?? (routed ? (points[points.length - 2] as GraphPoint) : behind(tip, targetPosition))
    const labelAt = loop?.labelAt ?? data?.labelAt ?? (routed ? midpointOf(points) : undefined) ?? { x: middleX, y: middleY }
    const tone = data?.tone ?? 'plain'
    const context = useContext(GraphEditingContext)
    const flow = useReactFlow()
    const onInsert =
        data?.label === undefined && data?.loop !== true && (selected === true || context?.hovered === id)
            ? context?.editing.onInsert
            : undefined
    const tint = useStatus(data?.tint ?? '')
    const motion = data?.motion
    const moving = motion === 'flowing' || motion === 'lit'
    const resting =
        tone === 'strong'
            ? 'var(--muted-foreground)'
            : data?.tint === undefined
              ? 'var(--xy-edge-stroke)'
              : `color-mix(in oklab, ${tint.css} 35%, var(--xy-edge-stroke))`
    const stroke = selected === true ? 'var(--foreground)' : moving ? MOVING : resting
    const dashed = data?.dashed ?? tone === 'quiet'
    return (
        <>
            <BaseEdge
                id={id}
                path={path}
                data-slot="graph-edge"
                data-tint={data?.tint}
                data-motion={motion}
                data-dashed={dashed || undefined}
                style={{
                    stroke,
                    strokeWidth: selected === true ? 2.25 : moving ? 2 : tone === 'strong' ? 1.75 : 1.4,
                    strokeDasharray: motion === 'flowing' ? '6 5' : dashed ? '4 4' : undefined,
                    animation:
                        motion === 'flowing'
                            ? 'graph-edge-flow 700ms linear infinite'
                            : motion === 'pulse'
                              ? 'graph-edge-pulse 600ms ease-out 1'
                              : undefined,
                }}
            />
            {data?.arrow === true && <path d={arrowPath(tip, from)} style={{ fill: stroke }} aria-hidden />}
            {data?.label !== undefined && (
                <EdgeLabelRenderer>
                    <span
                        className="nodrag nopan pointer-events-none absolute rounded-chip border border-border bg-card px-1 font-mono text-graph-small text-muted-foreground"
                        style={{ transform: `translate(-50%, -50%) translate(${String(labelAt.x)}px, ${String(labelAt.y)}px)` }}
                    >
                        {data.label}
                    </span>
                </EdgeLabelRenderer>
            )}
            {onInsert !== undefined && context !== null && (
                <EdgeLabelRenderer>
                    <button
                        type="button"
                        data-slot="graph-insert"
                        aria-label={context.words.insert}
                        title={context.words.insert}
                        onPointerEnter={() => context.hover(id)}
                        onPointerLeave={() => context.hover(null)}
                        onClick={(event) => {
                            event.stopPropagation()
                            context.hover(null)
                            const at = flow.screenToFlowPosition({ x: event.clientX, y: event.clientY })
                            onInsert({ id, source, target }, { clientX: event.clientX, clientY: event.clientY, ...at })
                        }}
                        className="nodrag nopan pointer-events-auto absolute flex size-4 items-center justify-center rounded-full border border-border-strong bg-card text-muted-foreground outline-none group-data-graph-connecting/graph:hidden hover:border-ring hover:bg-ring hover:text-background focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid"
                        style={{ transform: `translate(-50%, -50%) translate(${String(labelAt.x)}px, ${String(labelAt.y)}px)` }}
                    >
                        <Plus className="size-2.5" aria-hidden />
                    </button>
                </EdgeLabelRenderer>
            )}
        </>
    )
}

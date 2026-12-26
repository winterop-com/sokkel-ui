'use client'

import { useEffect, useMemo, useState, type CSSProperties } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import type { Status } from '@winterop-com/sokkel-ui/StatusChip'
import { useStatus } from '@winterop-com/sokkel-ui/StatusProvider'
import {
    boundsOf,
    edgePath,
    rankLayout,
    roughRoute,
    shapeSignature,
    type GraphDirection,
    type GraphRouting,
    type GraphShape,
    type PlacedGraph,
    type PlacedNode,
} from './layout'
import { MINI_SCALE, miniGraphShape, placeMiniGraph, placements } from './MiniGraph.shared'

export { MINI_NODE, MINI_SCALE, miniGraphShape, placeMiniGraph } from './MiniGraph.shared'

/**
 * One step of a mini graph: its code, an optional name, the steps that it needs and its state. A `RunStep` or
 * a `PipelineStep` is also such a step.
 */
export interface MiniGraphStep {
    code: string
    name?: string
    needs: readonly string[]
    /** A run state, or a state that the app names in the status map. Its color fills the box of the step. */
    status?: Status | (string & {})
    /** The step fans out into many runs. A second box shows behind its own box. */
    fanOut?: boolean
    /** The step is the source of the pipeline's data. Its box is dashed and has no fill, whatever its state is. */
    source?: boolean
    /** The text on hover over the step in place of its name, such as its code and what it runs. */
    hint?: string
}

/** How far the box behind a step that fans out stands from the step's own, in the drawing's units. */
const MINI_FAN = 3

/** The ground kept around the drawing, in the drawing's own units, so the strokes at its edges show whole. */
const MINI_PAD = 2

/** The states a run has not reached, drawn as an outline in their color rather than filled. */
const AHEAD: ReadonlySet<string> = new Set(['queued', 'pending', 'waiting', 'skipped', 'cancelled'])

/** A placement elk already gave for a signature, if one is kept. */
function heldPlacement(signature: string): PlacedGraph | undefined {
    return placements.get(signature)
}

/** The placement a mini graph draws: elk's when it has one for the shape, else the rank layout until it answers. */
function useMiniPlacement(shape: GraphShape, direction: GraphDirection, routing: GraphRouting): PlacedGraph {
    const signature = shapeSignature(shape, direction, { routing, spacing: 'compact' })
    const [answer, setAnswer] = useState<{ signature: string; placed: PlacedGraph } | null>(null)
    useEffect(() => {
        if (heldPlacement(signature) !== undefined) return
        let current = true
        placeMiniGraph(shape, direction, routing).then(
            (placed) => {
                if (current) setAnswer({ signature, placed })
            },
            () => undefined,
        )
        return () => {
            current = false
        }
        // The placement is a function of the signature alone.
        // oxlint-disable-next-line react/exhaustive-deps
    }, [signature])
    // oxlint-disable-next-line react/exhaustive-deps
    const rough = useMemo(() => rankLayout(shape, direction, 'compact'), [signature])
    return heldPlacement(signature) ?? (answer?.signature === signature ? answer.placed : rough)
}

export interface MiniGraphProps {
    steps: readonly MiniGraphStep[]
    /** The default is `right`. */
    direction?: GraphDirection
    /** The routes of the edges, as on the full graph. The default is `orthogonal`. */
    routing?: GraphRouting
    /**
     * The scale of the drawing. `fill` (the default) scales it to fill its box, so a small pipeline is large.
     * `natural` uses one scale for all pipelines, so a longer strip is a longer pipeline. It only makes a
     * drawing smaller when it is too large for the box.
     */
    scale?: 'fill' | 'natural'
    /**
     * The minimum size of a drawing at the natural scale along its direction, as a share of its natural size.
     * The default is 0.5. The box cuts off the end of a longer pipeline, because smaller boxes would be too
     * small to see.
     */
    minScale?: number
    /** The position of the drawing in its box, across its direction: `center` (the default) or `start`. */
    align?: 'center' | 'start'
    /** Removes an edge when another path already gives the same order. */
    reduce?: boolean
    /** The accessible name of the drawing, such as the name of the pipeline. */
    label?: string
    className?: string
}

/**
 * A small drawing of a pipeline, for a list row, a card or a preview. It has one box for each step, in the
 * color of its state, and the edges between the steps. elk lays it out as it does the full graph, and the
 * drawing is scaled to fit its box.
 *
 * It is a static SVG drawing, without pan, zoom or press. Thus a list can show many, with one layout for each
 * shape. The name of a step shows on hover. The box is as wide as its container and `h-8` tall, unless a
 * class sets its size.
 *
 * The root has `data-slot="mini-graph"` and the class. At the `fill` scale, the root is the drawing itself.
 * At the `natural` scale, it is a box that contains the drawing.
 */
export function MiniGraph({
    steps,
    direction = 'right',
    routing = 'orthogonal',
    scale = 'fill',
    align = 'center',
    reduce = false,
    minScale = 0.5,
    label,
    className,
}: MiniGraphProps) {
    const shape = useMemo(() => miniGraphShape(steps, reduce), [steps, reduce])
    const placed = useMiniPlacement(shape, direction, routing)
    const byId = useMemo(() => new Map(placed.nodes.map((node) => [node.id, node])), [placed])
    const bounds = boundsOf(placed.nodes)
    const fan = steps.some((step) => step.fanOut === true) ? MINI_FAN : 0
    const width = bounds.width + MINI_PAD * 2 + fan
    const height = bounds.height + MINI_PAD * 2 + fan
    const natural = scale === 'natural'
    const viewBox =
        placed.nodes.length === 0
            ? undefined
            : `${String(bounds.x - MINI_PAD)} ${String(bounds.y - MINI_PAD)} ${String(width)} ${String(height)}`
    const sources = new Set(steps.filter((step) => step.source === true).map((step) => step.code))
    const start = align === 'start'
    const down = direction === 'down'
    const floor =
        natural && viewBox !== undefined
            ? down
                ? { minHeight: height * MINI_SCALE * minScale }
                : { minWidth: width * MINI_SCALE * minScale }
            : undefined
    const drawing = (
        <svg
            data-slot={natural ? undefined : 'mini-graph'}
            role="img"
            aria-label={label}
            viewBox={viewBox}
            width={natural && viewBox !== undefined ? width * MINI_SCALE : undefined}
            height={natural && viewBox !== undefined ? height * MINI_SCALE : undefined}
            preserveAspectRatio={start ? (down ? 'xMidYMin meet' : 'xMinYMid meet') : 'xMidYMid meet'}
            style={floor}
            className={natural ? 'block max-h-full max-w-full min-w-0 shrink-0' : cn('block h-8 w-full min-w-0', className)}
        >
            <g fill="none" style={EDGE}>
                {placed.edges.map((edge) => {
                    const source = byId.get(edge.source)
                    const target = byId.get(edge.target)
                    if (source === undefined || target === undefined) return null
                    const routed = edge.points ?? roughRoute(source, target, direction, routing)
                    const points = sources.has(edge.source) ? leaving(routed, MINI_PAD) : routed
                    return <path key={edge.id} d={edgePath(points, routing)} vectorEffect="non-scaling-stroke" />
                })}
            </g>
            {steps.map((step) => {
                const node = byId.get(step.code)
                return node === undefined ? null : <MiniStep key={step.code} step={step} node={node} />
            })}
        </svg>
    )
    if (!natural) return drawing
    return (
        <div
            data-slot="mini-graph"
            className={cn(
                'flex h-8 w-full min-w-0 overflow-hidden',
                down ? 'flex-col items-center' : 'items-center',
                start ? 'justify-start' : 'justify-center',
                className,
            )}
        >
            {drawing}
        </div>
    )
}

/** An edge's route with its first stretch drawn back from where it leaves its box, so no end shows through a dashed outline. */
function leaving(points: readonly { x: number; y: number }[], by: number): { x: number; y: number }[] {
    const [first, next] = points
    if (first === undefined || next === undefined) return [...points]
    const length = Math.hypot(next.x - first.x, next.y - first.y)
    if (length <= by * 2) return [...points]
    const share = by / length
    return [{ x: first.x + (next.x - first.x) * share, y: first.y + (next.y - first.y) * share }, ...points.slice(1)]
}

/** How a mini graph's edges are stroked, in the edge color the full graph draws them in. */
const EDGE: CSSProperties = {
    stroke: 'color-mix(in oklab, var(--graph-edge) 70%, var(--muted-foreground))',
    strokeWidth: 1,
}

/**
 * One step's box: filled in its state's color, outlined in it for a state not reached, plain without
 * one. A source is dashed and unfilled; a step that fans out has a second box behind it.
 */
function MiniStep({ step, node }: { step: MiniGraphStep; node: PlacedNode }) {
    const look = useStatus(step.status ?? '')
    const has = step.status !== undefined
    const ahead = has && AHEAD.has(step.status as string)
    const source = step.source === true
    const style = {
        fill: source ? 'var(--card)' : !has || ahead ? 'var(--node)' : look.css,
        stroke: !has ? 'var(--node-line)' : look.css,
        strokeWidth: 1,
        strokeDasharray: source ? '3 2' : step.status === 'skipped' ? '2 2' : undefined,
        rx: 'calc(var(--radius-node) / 2)',
    } as CSSProperties
    const name = step.hint ?? step.name ?? step.code
    return (
        <g data-status={step.status} data-source={source || undefined} data-fan-out={step.fanOut === true || undefined}>
            <title>{has ? `${name}: ${look.label}` : name}</title>
            {step.fanOut === true && (
                <rect
                    x={node.x + MINI_FAN}
                    y={node.y + MINI_FAN}
                    width={node.width}
                    height={node.height}
                    style={{ ...style, strokeDasharray: undefined }}
                    vectorEffect="non-scaling-stroke"
                />
            )}
            <rect x={node.x} y={node.y} width={node.width} height={node.height} style={style} vectorEffect="non-scaling-stroke" />
        </g>
    )
}

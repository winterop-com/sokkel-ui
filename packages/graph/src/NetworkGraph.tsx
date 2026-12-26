'use client'

import {
    BaseEdge,
    EdgeLabelRenderer,
    Handle,
    Position,
    type Edge,
    type EdgeProps,
    type EdgeTypes,
    type Node,
    type NodeProps,
    type NodeTypes,
} from '@xyflow/react'
import { createContext, useContext, useEffect, useMemo, useState, type CSSProperties } from 'react'

import { useReducedMotion } from '@winterop-com/sokkel-ui/hooks/use-reduced-motion'
import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { KIND_FILL, kindOf, type KindColor } from '@winterop-com/sokkel-ui/lib/kind'
import { useForceLayout } from './force'
import { GraphCanvas, type GraphViewProps } from './GraphCanvas'
import { layoutNetwork, NETWORK_EDGE, spiralLayout, type GraphShape, type LayoutNode, type PlacedGraph } from './layout'
import { dotSize } from './NetworkGraph.shared'

export { dotSize } from './NetworkGraph.shared'

/** One node of a network: a note, a person, a service. */
export interface NetworkNode {
    id: string
    label: string
    /** The group of the node, such as its folder, which sets its color. Without groups, all nodes have one color. */
    group?: string
    /** The color of the node, in place of the color from its group. Thus an app can give each group its own color. */
    color?: KindColor
    /** Makes the node quieter, for example a note that has links to it but does not exist yet. */
    faint?: boolean
}

/** One link between two nodes. It has no direction unless it is `directed`. */
export interface NetworkLink {
    source: string
    target: string
    /** The name of the link, at the middle of its line: `owns`, `manages`. */
    label?: string
    /** The link goes from `source` to `target`, with an arrowhead at the dot of the target. */
    directed?: boolean
    /** Makes the line dashed, for example for a link that is only a guess. */
    dashed?: boolean
}

export type NetworkGraphProps = Omit<GraphViewProps, 'direction'> & {
    nodes: readonly NetworkNode[]
    links: readonly NetworkLink[]
    /** The node where the user is, such as the open note. It has a ring and a strong name. */
    current?: string | null
    /**
     * The layout of the network. With `stress`, elk lays out the network one time.
     *
     * With `force`, a force simulation keeps the network live. Linked dots pull together and all dots push
     * apart, until they settle. When the user drags a dot, its neighbors follow it, and the network settles
     * again after the drop.
     */
    layout?: NetworkLayout
}

/** The layout method of a network: one time by stress, or live by forces, where the user can drag a dot. */
export type NetworkLayout = 'stress' | 'force'

interface DotData extends Record<string, unknown> {
    label: string
    size: number
    fill: string
    faint: boolean
    current: boolean
    /** Another node is pointed at and this one is not linked to it. */
    dim: boolean
}

/** The width a node's name may take under its dot, and the height of its line. */
const NAME_WIDTH = 120
const NAME_LINE = 15
const NAME_GAP = 4

/** How far a fit zooms out, so a network is seen whole even on a phone; its names are small marks anyway. */
const NETWORK_FIT_ZOOM = 0.35

/** Which node the pointer rests on, told by each dot to the network around it. */
const HoverContext = createContext<(id: string | null) => void>(() => undefined)

/** The edge's two ends meet at the middle of the dot, so every link runs center to center. */
const CENTER: CSSProperties = { top: '50%', left: '50%', width: 1, height: 1, minWidth: 0, minHeight: 0, border: 0 }

/** A node: a dot in its group's color over its name, its handles at the dot's middle. */
function NetworkDot({ id, data, selected }: NodeProps<Node<DotData>>) {
    const hover = useContext(HoverContext)
    return (
        <div
            className={cn('flex w-full flex-col items-center gap-1 transition-opacity', data.dim && 'opacity-25')}
            onPointerEnter={() => hover(id)}
            onPointerLeave={() => hover(null)}
        >
            <span
                className={cn(
                    'relative block shrink-0 rounded-full',
                    data.fill,
                    data.faint && 'opacity-50',
                    (selected || data.current) && 'ring-2 ring-ring ring-offset-2 ring-offset-canvas',
                )}
                style={{ width: data.size, height: data.size }}
            >
                <Handle type="target" position={Position.Top} isConnectable={false} className="invisible" style={CENTER} />
                <Handle type="source" position={Position.Top} isConnectable={false} className="invisible" style={CENTER} />
            </span>
            <span
                className={cn(
                    'max-w-full truncate text-center text-graph-title',
                    data.faint ? 'text-muted-foreground' : 'text-foreground',
                    data.current && 'font-semibold',
                )}
            >
                {data.label}
            </span>
        </div>
    )
}

const NODE_TYPES: NodeTypes = { dot: NetworkDot }

interface LineData extends Record<string, unknown> {
    label?: string
    directed: boolean
    dashed: boolean
    /** How far each end stops short of its dot's middle: the dot's radius, and a gap at an arrow's tip. */
    fromGap: number
    toGap: number
    /** `lit` touches the node pointed at; `dim` does not, while one is. */
    tone: 'plain' | 'lit' | 'dim'
}

/** The length of a link's arrowhead, and its width. */
const ARROW = 7

/**
 * A link: a straight line between two dots, stopping at their edges, an arrowhead at the target's
 * dot when it is directed, and its label at its middle.
 */
function NetworkLine({ id, sourceX, sourceY, targetX, targetY, data, selected }: EdgeProps<Edge<LineData>>) {
    const length = Math.hypot(targetX - sourceX, targetY - sourceY) || 1
    const ux = (targetX - sourceX) / length
    const uy = (targetY - sourceY) / length
    const fromGap = data?.fromGap ?? 0
    const toGap = (data?.toGap ?? 0) + (data?.directed === true ? 2 : 0)
    const short = fromGap + toGap >= length
    const start = { x: sourceX + ux * fromGap, y: sourceY + uy * fromGap }
    const tip = { x: targetX - ux * toGap, y: targetY - uy * toGap }
    const base = { x: tip.x - ux * ARROW, y: tip.y - uy * ARROW }
    const end = data?.directed === true ? base : tip
    const tone = data?.tone ?? 'plain'
    const stroke = selected === true || tone === 'lit' ? 'var(--foreground)' : 'var(--xy-edge-stroke)'
    const opacity = tone === 'dim' ? 0.15 : 1
    const half = ARROW / 2
    const middle = { x: (sourceX + targetX) / 2, y: (sourceY + targetY) / 2 }
    if (short) return null
    return (
        <>
            <BaseEdge
                id={id}
                path={`M ${String(start.x)} ${String(start.y)} L ${String(end.x)} ${String(end.y)}`}
                data-slot="network-link"
                style={{
                    stroke,
                    strokeWidth: tone === 'lit' ? 1.5 : 1.25,
                    strokeDasharray: data?.dashed === true ? '4 4' : undefined,
                    opacity,
                    transition: 'opacity 150ms',
                }}
            />
            {data?.directed === true && (
                <path
                    aria-hidden
                    data-slot="network-arrow"
                    d={`M ${String(tip.x)} ${String(tip.y)} L ${String(base.x - uy * half)} ${String(base.y + ux * half)} L ${String(base.x + uy * half)} ${String(base.y - ux * half)} Z`}
                    style={{ fill: stroke, opacity, transition: 'opacity 150ms' }}
                />
            )}
            {data?.label !== undefined && data.label !== '' && (
                <EdgeLabelRenderer>
                    <span
                        data-slot="network-link-label"
                        className={cn(
                            'nodrag nopan pointer-events-none absolute max-w-32 truncate rounded-chip border border-border bg-card px-1 text-graph-small text-muted-foreground transition-opacity',
                            tone === 'lit' && 'text-foreground',
                            tone === 'dim' && 'opacity-15',
                        )}
                        style={{ transform: `translate(-50%, -50%) translate(${String(middle.x)}px, ${String(middle.y)}px)` }}
                    >
                        {data.label}
                    </span>
                </EdgeLabelRenderer>
            )}
        </>
    )
}

const EDGE_TYPES: EdgeTypes = { line: NetworkLine }

/** The middle of a node's dot, from its top-left corner: the point a force layout moves. */
const dotMiddle = (node: LayoutNode) => ({ x: node.width / 2, y: (node.height - NAME_GAP - NAME_LINE) / 2 })

/** How far a dot keeps the others from its middle in a force layout, with room for the names under them. */
const dotRoom = (node: LayoutNode) => (node.height - NAME_GAP - NAME_LINE) / 2 + 38

/** What a network's placement is a function of: its nodes, their sizes and its links. */
function networkSignature(shape: GraphShape): string {
    return `${shape.nodes.map((node) => `${node.id}:${String(node.height)}`).join(',')}|${shape.edges.map((edge) => edge.id).join(',')}`
}

/** How long elk keeps a labeled network's edges, so a label has room between the dots. */
const LABELED_EDGE = NETWORK_EDGE * 1.6

/** A network's placement: a spiral at once, then where elk puts it once it answers; nothing is asked of elk while `enabled` is false. */
function useNetworkLayout(shape: GraphShape, enabled: boolean, edgeLength: number): PlacedGraph & { settled: boolean } {
    const signature = `${networkSignature(shape)}|${String(edgeLength)}`
    const [answer, setAnswer] = useState<{ signature: string; placed: PlacedGraph | null } | null>(null)
    useEffect(() => {
        if (!enabled) return
        let current = true
        layoutNetwork(shape, undefined, edgeLength).then(
            (placed) => {
                if (current) setAnswer({ signature, placed })
            },
            () => {
                if (current) setAnswer({ signature, placed: null })
            },
        )
        return () => {
            current = false
        }
        // The placement is a function of the signature alone.
        // oxlint-disable-next-line react/exhaustive-deps
    }, [signature, enabled])
    // oxlint-disable-next-line react/exhaustive-deps
    const rough = useMemo(() => spiralLayout(shape), [signature])
    const settled = answer?.signature === signature
    const placed = settled && answer.placed !== null ? answer.placed : rough
    return useMemo(() => ({ ...placed, settled }), [placed, settled])
}

/**
 * Things and the links between them, such as notes that link to each other. Each thing is a dot in the color
 * of its group, with its name below it. A dot with more links is larger.
 *
 * Each link is a straight line between two dots. The `label` of a link is at its middle, such as the relation
 * between the two things. A `directed` link has an arrowhead at the dot of its target, and a `dashed` link
 * has a dashed line.
 *
 * elk lays out the network by stress, so linked things are near each other and the others are apart. Each
 * separate part has its own layout, and the nodes without links are in a row below them. A spiral shows until
 * elk gives the layout. The view zooms out as far as necessary to show the full network.
 *
 * When the pointer is on a dot, the dot, its links and its neighbors are highlighted, and the others fade.
 * `current` puts a ring around the node where the user is. A click on a dot calls `onSelect`, for example to
 * open its note.
 *
 * `layout="force"` keeps the network live with d3-force, which loads with the first such network. Linked dots
 * pull together, every dot pushes the others away, and the network settles in place. With reduced motion, it
 * settles immediately. When the user drags a dot, its neighbors follow and the others make room. After the
 * drop, the dot settles among them. A drag stops the fit of the view, as a pan does.
 */
export function NetworkGraph({
    nodes,
    links,
    current = null,
    layout = 'stress',
    selected = null,
    onSelect,
    frame = 'stage',
    zoomOnDoubleClick,
    fitMinZoom,
    narrowFit,
    tallFit,
    onControls,
    nodeMenu,
    paneMenu,
    fillFloor,
    controls,
    words,
    className,
}: NetworkGraphProps) {
    const [hovered, setHovered] = useState<string | null>(null)
    const known = useMemo(() => new Set(nodes.map((node) => node.id)), [nodes])
    const kept = useMemo(
        () => links.filter((link) => link.source !== link.target && known.has(link.source) && known.has(link.target)),
        [links, known],
    )
    const degree = useMemo(() => {
        const count = new Map<string, number>()
        for (const link of kept) {
            count.set(link.source, (count.get(link.source) ?? 0) + 1)
            count.set(link.target, (count.get(link.target) ?? 0) + 1)
        }
        return count
    }, [kept])
    const shape = useMemo<GraphShape>(
        () => ({
            nodes: nodes.map((node) => ({
                id: node.id,
                width: NAME_WIDTH,
                height: dotSize(degree.get(node.id) ?? 0) + NAME_GAP + NAME_LINE,
            })),
            edges: kept.map((link, index) => ({
                id: `${link.source}~${link.target}~${String(index)}`,
                source: link.source,
                target: link.target,
            })),
        }),
        [nodes, kept, degree],
    )
    const force = layout === 'force'
    const reduced = useReducedMotion()
    const labeled = kept.some((link) => link.label !== undefined && link.label !== '')
    const stressed = useNetworkLayout(shape, !force, labeled ? LABELED_EDGE : NETWORK_EDGE)
    const live = useForceLayout(shape, force ? networkSignature(shape) : '', {
        enabled: force,
        anchor: dotMiddle,
        radius: dotRoom,
        rough: () => spiralLayout(shape),
        reduced,
    })
    const placed = force ? live.placed : stressed
    const lit = useMemo(() => {
        if (hovered === null) return null
        const near = new Set([hovered])
        for (const link of kept) {
            if (link.source === hovered) near.add(link.target)
            if (link.target === hovered) near.add(link.source)
        }
        return near
    }, [hovered, kept])

    const drawn = useMemo<Node<DotData>[]>(() => {
        const byId = new Map(nodes.map((node) => [node.id, node]))
        return placed.nodes.flatMap((spot) => {
            const node = byId.get(spot.id)
            if (node === undefined) return []
            return [
                {
                    id: node.id,
                    type: 'dot',
                    position: { x: spot.x, y: spot.y },
                    width: spot.width,
                    height: spot.height,
                    measured: { width: spot.width, height: spot.height },
                    selected: node.id === selected,
                    className:
                        'rounded-node outline-none focus-visible:outline-focus focus-visible:outline-solid focus-visible:outline-offset-4 focus-visible:outline-ring',
                    data: {
                        label: node.label,
                        size: dotSize(degree.get(node.id) ?? 0),
                        fill:
                            node.color !== undefined
                                ? KIND_FILL[node.color]
                                : node.group === undefined
                                  ? 'bg-muted-foreground'
                                  : KIND_FILL[kindOf(node.group)],
                        faint: node.faint === true,
                        current: node.id === current,
                        dim: lit !== null && !lit.has(node.id),
                    },
                },
            ]
        })
    }, [nodes, placed, selected, current, degree, lit])

    const lines = useMemo<Edge<LineData>[]>(
        () =>
            shape.edges.map((edge, index) => {
                const link = kept[index]
                const touches = hovered !== null && (edge.source === hovered || edge.target === hovered)
                return {
                    id: edge.id,
                    source: edge.source,
                    target: edge.target,
                    type: 'line',
                    data: {
                        ...(link?.label === undefined ? {} : { label: link.label }),
                        directed: link?.directed === true,
                        dashed: link?.dashed === true,
                        fromGap: dotSize(degree.get(edge.source) ?? 0) / 2,
                        toGap: dotSize(degree.get(edge.target) ?? 0) / 2,
                        tone: touches ? 'lit' : hovered === null ? 'plain' : 'dim',
                    },
                }
            }),
        [shape, kept, degree, hovered],
    )

    return (
        <HoverContext value={setHovered}>
            <GraphCanvas
                nodes={drawn}
                edges={lines}
                nodeTypes={NODE_TYPES}
                edgeTypes={EDGE_TYPES}
                settled={placed.settled}
                fitMinZoom={fitMinZoom ?? NETWORK_FIT_ZOOM}
                frame={frame}
                zoomOnDoubleClick={zoomOnDoubleClick}
                narrowFit={narrowFit}
                tallFit={tallFit}
                onControls={onControls}
                nodeMenu={nodeMenu}
                paneMenu={paneMenu}
                fillFloor={fillFloor}
                controls={controls}
                onNodeDrag={
                    force
                        ? (id, at, phase) => {
                              if (phase === 'start') live.grab(id, at)
                              else if (phase === 'move') live.drag(id, at)
                              else live.drop(id)
                          }
                        : undefined
                }
                onSelect={onSelect}
                words={words}
                className={className}
            />
        </HoverContext>
    )
}

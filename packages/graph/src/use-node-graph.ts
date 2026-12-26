'use client'

import type { Edge, Node } from '@xyflow/react'
import { useMemo } from 'react'

import type { GraphEdgeData } from './GraphEdge'
import { type GraphNodeData } from './GraphNode'
import { graphNodeSize } from './GraphNode.shared'
import type { GraphDirection, GraphLayoutStyle, GraphShape } from './layout'
import { useMeasure } from './measure'
import { useGraphLayout } from './use-graph-layout'

/** The limits for the width of the node boxes in a graph. The width of each box comes from its words, between the two limits. */
export interface GraphSizing {
    /** The minimum width of a box. The default is 96. */
    minNodeWidth?: number
    /** The maximum width of a box. The default is 280. An ellipsis cuts longer words, and the full text shows on hover. */
    maxNodeWidth?: number
}

/** One node of a graph given as data. It is a node box by default, or another node kind of the canvas with its own size. */
export interface GraphItem {
    id: string
    data: GraphNodeData
    /** A node kind that the canvas knows. The default is `box`. */
    type?: string
    /** The size of a node of another kind. The size of a box comes from its words. */
    size?: { width: number; height: number }
    /** False for a node that the user cannot choose, such as a marker. */
    selectable?: boolean
}

/** One edge of a graph given as data. */
export interface GraphLink {
    source: string
    target: string
    label?: string
    tone?: GraphEdgeData['tone']
    /** The state whose hue the line gets. */
    tint?: GraphEdgeData['tint']
    /** The movement on the edge now. */
    motion?: GraphEdgeData['motion']
    /** Makes the line dashed, independent of its tone. */
    dashed?: boolean
    arrow?: boolean
}

/** The room a label's chip takes around its words. */
const LABEL_CHROME = { width: 10, height: 17 }

/**
 * Changes a graph given as data into the nodes and edges of React Flow for `GraphCanvas`, with measured sizes
 * and positions. `selected` marks the chosen nodes. The hook measures the nodes in the fonts of the page
 * after these load. `settled` becomes true when elk has placed the measured shape.
 */
export function useNodeGraph(
    items: readonly GraphItem[],
    links: readonly GraphLink[],
    {
        direction = 'right',
        selected = null,
        positions,
        routing,
        spacing,
        wrapWidth,
        wrapRoom,
        minNodeWidth,
        maxNodeWidth,
    }: {
        direction?: GraphDirection
        /** The id of the chosen node, or the ids of all chosen nodes. */
        selected?: string | readonly string[] | null
        /** The positions of the nodes that the user moved, by id. They replace the positions from the layout. */
        positions?: Readonly<Record<string, { x: number; y: number }>>
    } & GraphLayoutStyle &
        GraphSizing = {},
): { nodes: Node[]; edges: Edge[]; settled: boolean } {
    const { measure, ready } = useMeasure()

    const ids = useMemo(() => {
        const seen = new Map<string, number>()
        return links.map((link) => {
            const base = `${link.source}->${link.target}`
            const count = seen.get(base) ?? 0
            seen.set(base, count + 1)
            return count === 0 ? base : `${base}#${String(count)}`
        })
    }, [links])

    const shape = useMemo<GraphShape>(
        () => ({
            nodes: items.map((item) => ({
                id: item.id,
                ...(item.size ?? graphNodeSize(item.data, measure, { min: minNodeWidth, max: maxNodeWidth })),
            })),
            edges: links.map((link, index) => ({
                id: ids[index] as string,
                source: link.source,
                target: link.target,
                ...(link.label === undefined
                    ? {}
                    : {
                          label: {
                              text: link.label,
                              width: Math.ceil(measure(link.label, 'small-mono') + LABEL_CHROME.width),
                              height: LABEL_CHROME.height,
                          },
                      }),
            })),
        }),
        [items, links, ids, measure, minNodeWidth, maxNodeWidth],
    )

    const roomWidth = wrapRoom?.width
    const roomHeight = wrapRoom?.height
    const style = useMemo<GraphLayoutStyle>(
        () => ({
            routing,
            spacing,
            wrapWidth,
            wrapRoom: roomWidth === undefined || roomHeight === undefined ? undefined : { width: roomWidth, height: roomHeight },
        }),
        [routing, spacing, wrapWidth, roomWidth, roomHeight],
    )
    const placed = useGraphLayout(shape, direction, ready, style)

    const nodes = useMemo<Node[]>(() => {
        const byId = new Map(items.map((item) => [item.id, item]))
        const chosen = new Set(selected === null ? [] : typeof selected === 'string' ? [selected] : selected)
        return placed.nodes.flatMap((node) => {
            const item = byId.get(node.id)
            if (item === undefined) return []
            return [
                {
                    id: node.id,
                    type: item.type ?? 'box',
                    position: positions?.[node.id] ?? { x: node.x, y: node.y },
                    width: node.width,
                    height: node.height,
                    measured: { width: node.width, height: node.height },
                    selected: chosen.has(node.id),
                    selectable: item.selectable ?? true,
                    focusable: item.selectable ?? true,
                    className:
                        'group/node rounded-node outline-none focus-visible:outline-focus focus-visible:outline-solid focus-visible:outline-offset-4 focus-visible:outline-ring',
                    data: item.data,
                },
            ]
        })
    }, [items, placed, selected, positions])

    const edges = useMemo<Edge[]>(() => {
        const byId = new Map(placed.edges.map((edge) => [edge.id, edge]))
        return links.flatMap((link, index) => {
            const id = ids[index] as string
            // A link from a node to itself is not placed; it is drawn as a loop beside its node.
            const edge = link.source === link.target ? { id, source: link.source, target: link.target } : byId.get(id)
            if (edge === undefined) return []
            // A route elk drew no longer fits an edge whose node was moved.
            const routed = positions?.[edge.source] === undefined && positions?.[edge.target] === undefined
            const data: GraphEdgeData = {
                ...(routing === undefined ? {} : { routing }),
                ...(edge.points === undefined || !routed ? {} : { points: edge.points }),
                ...(edge.labelAt === undefined || !routed ? {} : { labelAt: edge.labelAt }),
                ...(link.label === undefined ? {} : { label: link.label }),
                ...(link.tone === undefined ? {} : { tone: link.tone }),
                ...(link.tint === undefined ? {} : { tint: link.tint }),
                ...(link.motion === undefined ? {} : { motion: link.motion }),
                ...(link.dashed === undefined ? {} : { dashed: link.dashed }),
                ...(link.arrow === undefined ? {} : { arrow: link.arrow }),
                ...(link.source === link.target ? { loop: true } : {}),
            }
            return [{ id: edge.id, source: edge.source, target: edge.target, type: 'graph', data }]
        })
    }, [links, ids, placed, positions, routing])

    return { nodes, edges, settled: placed.settled }
}

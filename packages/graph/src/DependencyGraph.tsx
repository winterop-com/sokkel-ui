'use client'

import { Cog, Database } from 'lucide-react'
import { useMemo, useState } from 'react'

import type { Status } from '@winterop-com/sokkel-ui/StatusChip'
import { GraphCanvas, type GraphViewProps } from './GraphCanvas'
import { fitDirection, wrapFor } from './GraphCanvas.shared'
import { FIT_MIN_ZOOM } from './layout'
import { useNodeGraph, type GraphItem, type GraphLink } from './use-node-graph'

/** One node of a lineage: a dataset, or a job that reads datasets and writes others. */
export interface LineageNode {
    code: string
    name?: string
    /** Whether the node is a dataset or a job. Each has its own shape and icon. */
    role: 'dataset' | 'job'
    /** The kind of dataset or job, on the code line. */
    kind?: string
    status?: Status
}

/** One edge of a lineage, where `from` feeds `to`. A job reads a dataset, or a job writes a dataset. */
export interface LineageEdge {
    from: string
    to: string
}

export type DependencyGraphProps = GraphViewProps & { nodes: LineageNode[]; edges: LineageEdge[] }

/**
 * A lineage of datasets and jobs, each after the nodes that feed it. A dataset has round corners and a
 * cylinder icon. A job is a plain box with a cog icon. Thus the two are different without color.
 */
export function DependencyGraph({
    nodes,
    edges,
    selected = null,
    onSelect,
    direction: given,
    frame = 'stage',
    zoomOnDoubleClick,
    fitMinZoom,
    narrowFit,
    tallFit,
    onControls,
    nodeMenu,
    paneMenu,
    fillFloor,
    wrapToCanvas,
    controls,
    wrapWidth,
    routing,
    spacing,
    minNodeWidth,
    maxNodeWidth,
    words,
    className,
}: DependencyGraphProps) {
    const [size, setSize] = useState<{ width: number; height: number }>()
    const direction = given ?? fitDirection(size?.width)
    const wrap = wrapFor(
        wrapWidth,
        wrapToCanvas,
        size === undefined ? undefined : { width: size.width, height: frame === 'fitted' ? 0 : size.height },
        fitMinZoom ?? FIT_MIN_ZOOM,
        { tallFit, narrowFit },
    )
    const items = useMemo<GraphItem[]>(
        () =>
            nodes.map((node) => ({
                id: node.code,
                data: {
                    code: node.code,
                    name: node.name,
                    kind: node.kind,
                    status: node.status,
                    icon: node.role === 'dataset' ? Database : Cog,
                    shape: node.role === 'dataset' ? 'round' : 'box',
                },
            })),
        [nodes],
    )
    const links = useMemo<GraphLink[]>(() => edges.map((edge) => ({ source: edge.from, target: edge.to, arrow: true })), [edges])
    const graph = useNodeGraph(items, links, { direction, selected, routing, spacing, ...wrap, minNodeWidth, maxNodeWidth })
    return (
        <GraphCanvas
            nodes={graph.nodes}
            edges={graph.edges}
            settled={graph.settled}
            direction={direction}
            onSize={setSize}
            frame={frame}
            zoomOnDoubleClick={zoomOnDoubleClick}
            narrowFit={narrowFit}
            tallFit={tallFit}
            onControls={onControls}
            nodeMenu={nodeMenu}
            paneMenu={paneMenu}
            fillFloor={fillFloor}
            controls={controls}
            fitMinZoom={fitMinZoom}
            layoutKey={`${String(routing)}|${String(spacing)}|${String(wrapWidth)}|${String(wrapToCanvas)}`}
            onSelect={onSelect}
            words={words}
            className={className}
        />
    )
}

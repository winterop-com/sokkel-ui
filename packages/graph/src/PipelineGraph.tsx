'use client'

import { useMemo, useState, type ComponentType, type ReactNode } from 'react'

import type { Issue } from '@winterop-com/sokkel-ui/IssueMark'
import { GraphCanvas, type GraphEditing, type GraphViewProps } from './GraphCanvas'
import { fitDirection, wrapFor } from './GraphCanvas.shared'
import type { GraphNodeData } from './GraphNode'
import { FIT_MIN_ZOOM } from './layout'
import { useNodeGraph, type GraphItem } from './use-node-graph'
import { stepLinks } from './PipelineGraph.shared'

export { stepLinks } from './PipelineGraph.shared'

/**
 * One step of a pipeline: its code, an optional name and kind, and the codes of the steps that it needs. It
 * can also have other words for its box.
 */
export interface PipelineStep extends Pick<
    GraphNodeData,
    | 'hint'
    | 'lineHint'
    | 'source'
    | 'count'
    | 'countIcon'
    | 'countTitle'
    | 'countPlacement'
    | 'reserve'
    | 'badge'
    | 'reserveBadges'
    | 'reserveIssue'
> {
    code: string
    name?: string
    kind?: string
    needs: string[]
    /** An icon before the title, such as that of its block. */
    icon?: ComponentType<{ className?: string }>
    /** The problems of the step, as a mark on its box. */
    issues?: readonly Issue[]
}

export type PipelineGraphProps = Omit<GraphViewProps, 'selected'> & {
    steps: PipelineStep[]
    /** The code of the chosen step. With `onSelectedChange`, the codes of all chosen steps. */
    selected?: string | readonly string[] | null
    /** Called with all chosen steps when the choice changes. With this handler, the user can choose more than one step. */
    onSelectedChange?: (codes: string[]) => void
    /** Makes the graph an editor. The graph reports each gesture, and the steps change only when the app changes them. */
    editing?: GraphEditing
    /** The positions of the steps that the user moved, by code. They replace the positions from the layout. */
    positions?: Readonly<Record<string, { x: number; y: number }>>
    /** With false, hides the zoom buttons, for a toolbar that has them. */
    controls?: boolean
    /** The app's own buttons after the zoom buttons, in the same group, such as one that adds a step. */
    extraControls?: ReactNode
    /** A bar on top of the canvas at its top-left corner, such as a `GraphToolbar`. */
    toolbar?: ReactNode
    /** The content of the canvas while it has no steps, such as a button that adds the first step. */
    emptyAction?: ReactNode
    /** The content on top of the drawing, such as a `GraphOverlay`. */
    children?: ReactNode
}

/**
 * The steps of a pipeline as a graph, with each step after the steps that it needs. By default, the user can
 * only choose steps. `editing` makes the graph an editor. With `onSelectedChange`, `selected` is a list and
 * the user can choose more than one step. `onSelect` still gets the step that the user pressed.
 */
export function PipelineGraph({
    steps,
    selected = null,
    onSelect,
    onSelectedChange,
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
    wrapWidth,
    editing,
    positions,
    controls,
    extraControls,
    toolbar,
    emptyAction,
    routing,
    spacing,
    minNodeWidth,
    maxNodeWidth,
    words,
    className,
    children,
}: PipelineGraphProps) {
    const [size, setSize] = useState<{ width: number; height: number }>()
    const direction = given ?? fitDirection(size?.width)
    const wrap = wrapFor(
        wrapWidth,
        wrapToCanvas,
        size === undefined ? undefined : { width: size.width, height: frame === 'fitted' ? 0 : size.height },
        fitMinZoom ?? FIT_MIN_ZOOM,
        { tallFit, narrowFit },
    )
    const items = useMemo<GraphItem[]>(() => steps.map(({ needs: _needs, ...step }) => ({ id: step.code, data: step })), [steps])
    const links = useMemo(() => stepLinks(steps), [steps])
    const graph = useNodeGraph(items, links, {
        direction,
        selected,
        positions,
        routing,
        spacing,
        ...wrap,
        minNodeWidth,
        maxNodeWidth,
    })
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
            fitMinZoom={fitMinZoom}
            layoutKey={`${String(routing)}|${String(spacing)}|${String(wrapWidth)}|${String(wrapToCanvas)}`}
            onSelect={onSelect}
            onSelectedChange={onSelectedChange}
            editing={editing}
            controls={controls}
            extraControls={extraControls}
            toolbar={toolbar}
            emptyAction={emptyAction}
            words={words}
            className={className}
        >
            {children}
        </GraphCanvas>
    )
}

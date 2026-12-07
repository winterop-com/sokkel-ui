import { useMemo, useState, type ComponentType, type ReactNode } from 'react'

import type { Issue } from '@winterop-com/sokkel-ui/IssueMark'
import { fitDirection, GraphCanvas, wrapFor, type GraphEditing, type GraphViewProps } from './GraphCanvas'
import type { GraphNodeData } from './GraphNode'
import { FIT_MIN_ZOOM } from './layout'
import { useNodeGraph, type GraphItem, type GraphLink } from './use-node-graph'

/**
 * One step of a pipeline: its code, an optional name and kind, and the codes of the steps it needs,
 * with any other words its box says.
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
    /** A glyph ahead of the title, such as its block's. */
    icon?: ComponentType<{ className?: string }>
    /** What is wrong with the step, marked on its box. */
    issues?: readonly Issue[]
}

/** The edges of a set of steps: one from every step a step needs, to it. */
export function stepLinks(steps: readonly PipelineStep[]): GraphLink[] {
    return steps.flatMap((step) => step.needs.map((need) => ({ source: need, target: step.code })))
}

export type PipelineGraphProps = Omit<GraphViewProps, 'selected'> & {
    steps: PipelineStep[]
    /** The chosen step, or with `onSelectedChange` every chosen step, by code. */
    selected?: string | readonly string[] | null
    /** Called with every chosen step when the choice changes; given this, several can be chosen at once. */
    onSelectedChange?: (codes: string[]) => void
    /** Makes the graph an editor; each gesture is reported and the steps change only when the app changes them. */
    editing?: GraphEditing
    /** Where steps were moved to, by code, over where the layout put them. */
    positions?: Readonly<Record<string, { x: number; y: number }>>
    /** False hides the zoom buttons, for a toolbar that carries them. */
    controls?: boolean
    /** The app's own buttons after the zoom buttons, in their cluster, such as one that adds a step. */
    extraControls?: ReactNode
    /** A bar over the canvas's top-left corner, such as a `GraphToolbar`. */
    toolbar?: ReactNode
    /** What the canvas offers while it has no steps, such as a button that adds the first. */
    emptyAction?: ReactNode
    /** What the canvas holds over the drawing, such as a `GraphOverlay`. */
    children?: ReactNode
}

/**
 * A pipeline's steps as a graph, each step after the steps it needs. It selects only, unless given
 * `editing`. Given `onSelectedChange`, `selected` is a list and several steps are chosen at once;
 * `onSelect` still hears the one pressed.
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

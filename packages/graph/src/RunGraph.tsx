'use client'

import { useEffect, useMemo, useRef, useState } from 'react'

import { useReducedMotion } from '@winterop-com/sokkel-ui/hooks/use-reduced-motion'
import type { Status } from '@winterop-com/sokkel-ui/StatusChip'
import { GraphCanvas, type GraphViewProps } from './GraphCanvas'
import { fitDirection, wrapFor } from './GraphCanvas.shared'
import { type GraphNodeData } from './GraphNode'
import { formatDuration as sayDuration } from './GraphNode.shared'
import type { PipelineStep } from './PipelineGraph'
import { FIT_MIN_ZOOM } from './layout'
import { useNodeGraph, type GraphItem, type GraphLink } from './use-node-graph'
import { PRODUCED, runLink } from './RunGraph.shared'

export { runLink } from './RunGraph.shared'

/** One step of a run: the step of the pipeline, with its progress. */
export interface RunStep
    extends PipelineStep, Pick<GraphNodeData, 'hint' | 'lineHint' | 'source' | 'count' | 'items' | 'itemsSummary' | 'reserve'> {
    /** A run state, or a state that the app names in the status map. */
    status: Status | (string & {})
    duration_ms?: number
    /** The progress of the step, from 0 to 1, along the bottom of its box in the color of its state. */
    progress?: number
}

/** How long a handover's pulse is held on its edges, a little past its animation. */
const PULSE_MS = 700

/**
 * The steps that have just produced their output: in the state the graph saw before, they had not.
 * A step the graph had not seen has handed nothing over, so opening a finished run pulses nothing.
 */
function useHandovers(steps: readonly RunStep[]): ReadonlySet<string> {
    const before = useRef<Map<string, string> | null>(null)
    const timer = useRef<number | undefined>(undefined)
    const [handing, setHanding] = useState<ReadonlySet<string>>(() => new Set())
    useEffect(() => {
        const held = before.current
        before.current = new Map(steps.map((step) => [step.code, step.status]))
        if (held === null) return
        const now = steps
            .filter((step) => {
                const was = held.get(step.code)
                return was !== undefined && !PRODUCED.has(was) && PRODUCED.has(step.status)
            })
            .map((step) => step.code)
        if (now.length === 0) return
        setHanding(new Set(now))
        // The reset outlives the steps changing again, as a live run's do every second; only a new handover restarts it.
        window.clearTimeout(timer.current)
        timer.current = window.setTimeout(() => setHanding(new Set()), PULSE_MS)
    }, [steps])
    useEffect(() => () => window.clearTimeout(timer.current), [])
    return handing
}

export type RunGraphProps = GraphViewProps & { steps: RunStep[]; formatDuration?: (ms: number) => string }

/**
 * A run of a pipeline as a graph. Each step shows its status, its duration and its progress, and the items of
 * a fan-out are in its box. The edges show the path of the run (see `runLink`).
 *
 * A box reserves space for a duration and for the words in `reserve`. Thus a step that changes its state or
 * shows more words moves no node. Only a change of the steps, their words or their items moves nodes.
 */
export function RunGraph({
    steps,
    selected = null,
    onSelect,
    direction: given,
    frame = 'stage',
    formatDuration = sayDuration,
    routing,
    spacing,
    minNodeWidth,
    maxNodeWidth,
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
    words,
    className,
}: RunGraphProps) {
    const [size, setSize] = useState<{ width: number; height: number }>()
    const direction = given ?? fitDirection(size?.width)
    const wrap = wrapFor(
        wrapWidth,
        wrapToCanvas,
        size === undefined ? undefined : { width: size.width, height: frame === 'fitted' ? 0 : size.height },
        fitMinZoom ?? FIT_MIN_ZOOM,
        { tallFit, narrowFit },
    )
    const reduced = useReducedMotion()
    const handing = useHandovers(steps)
    const items = useMemo<GraphItem[]>(
        () =>
            steps.map((step) => ({
                id: step.code,
                data: {
                    code: step.code,
                    name: step.name,
                    kind: step.kind,
                    icon: step.icon,
                    issues: step.issues,
                    badge: step.badge,
                    reserveBadges: step.reserveBadges,
                    reserveIssue: step.reserveIssue,
                    status: step.status,
                    duration_ms: step.duration_ms,
                    progress: step.progress,
                    hint: step.hint,
                    lineHint: step.lineHint,
                    source: step.source,
                    count: step.count,
                    countIcon: step.countIcon,
                    countTitle: step.countTitle,
                    countPlacement: step.countPlacement,
                    items: step.items,
                    itemsSummary: step.itemsSummary,
                    reserve: step.reserve,
                    formatDuration,
                },
            })),
        [steps, formatDuration],
    )
    const links = useMemo<GraphLink[]>(() => {
        const status = new Map(steps.map((step) => [step.code, step.status]))
        return steps.flatMap((step) =>
            step.needs.map((need) => ({
                source: need,
                target: step.code,
                ...runLink(status.get(need), status.get(step.code), { handing: handing.has(need), reduced }),
            })),
        )
    }, [steps, handing, reduced])
    const graph = useNodeGraph(items, links, { direction, selected, routing, spacing, ...wrap, minNodeWidth, maxNodeWidth })
    return (
        <GraphCanvas
            nodes={graph.nodes}
            edges={graph.edges}
            settled={graph.settled}
            direction={direction}
            onSize={setSize}
            frame={frame}
            onSelect={onSelect}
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
            words={words}
            className={className}
        />
    )
}

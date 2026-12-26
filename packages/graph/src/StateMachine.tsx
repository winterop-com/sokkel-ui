'use client'

import type { NodeTypes } from '@xyflow/react'
import { useMemo, useState } from 'react'

import { GraphCanvas, type GraphViewProps } from './GraphCanvas'
import { wrapFor } from './GraphCanvas.shared'
import { GraphHandles } from './GraphNode'
import { FIT_MIN_ZOOM } from './layout'
import { useNodeGraph, type GraphItem, type GraphLink } from './use-node-graph'

/** One state of a machine. A final state has an edge to the final marker. */
export interface MachineState {
    code: string
    name?: string
    final?: boolean
}

/** One transition between two states. Its label is the event that causes it. */
export interface MachineTransition {
    from: string
    to: string
    label?: string
}

/** The marker the initial state is entered from: a filled dot. */
function InitialMarker() {
    return (
        <>
            <GraphHandles />
            <span className="block size-full rounded-full bg-foreground" aria-hidden />
        </>
    )
}

/** The marker a final state leads to: a dot in a ring. */
function FinalMarker() {
    return (
        <>
            <GraphHandles />
            <span className="flex size-full items-center justify-center rounded-full border-2 border-foreground" aria-hidden>
                <span className="size-2 rounded-full bg-foreground" />
            </span>
        </>
    )
}

const MARKERS: NodeTypes = {
    initial: InitialMarker,
    final: FinalMarker,
}

/** The ids the two markers stand under, which no state's code may take. */
const INITIAL = '~initial'
const FINAL = '~final'

export type StateMachineProps = GraphViewProps & {
    states: MachineState[]
    transitions: MachineTransition[]
    /** The code of the state in which the machine starts. */
    initial?: string
    /** The code of the machine's state now. */
    current?: string | null
}

/**
 * A state machine: its states and its transitions with labels. A marker has an edge to the initial state, and
 * every final state has an edge to another marker. The `current` state shows as running, in the status color,
 * which is the only color of a node. A transition from a state to itself is a loop beside the state.
 */
export function StateMachine({
    states,
    transitions,
    initial,
    current = null,
    selected = null,
    onSelect,
    direction = 'right',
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
}: StateMachineProps) {
    const [size, setSize] = useState<{ width: number; height: number }>()
    const finals = useMemo(() => states.filter((state) => state.final === true), [states])
    const items = useMemo<GraphItem[]>(
        () => [
            ...(initial === undefined
                ? []
                : [{ id: INITIAL, type: 'initial', size: { width: 14, height: 14 }, selectable: false, data: { code: '' } }]),
            ...states.map((state) => ({
                id: state.code,
                // Every state keeps the current one's room, so the current state moving repaints and lays nothing out again.
                data: {
                    code: state.code,
                    name: state.name,
                    reserveStatus: true,
                    ...(state.code === current ? { status: 'running' as const } : {}),
                },
            })),
            ...(finals.length === 0
                ? []
                : [{ id: FINAL, type: 'final', size: { width: 18, height: 18 }, selectable: false, data: { code: '' } }]),
        ],
        [states, finals, initial, current],
    )
    const links = useMemo<GraphLink[]>(
        () => [
            ...(initial === undefined ? [] : [{ source: INITIAL, target: initial, arrow: true }]),
            ...transitions.map((transition) => ({ source: transition.from, target: transition.to, label: transition.label, arrow: true })),
            ...finals.map((state) => ({ source: state.code, target: FINAL, arrow: true })),
        ],
        [transitions, finals, initial],
    )
    const wrap = wrapFor(
        wrapWidth,
        wrapToCanvas,
        size === undefined ? undefined : { width: size.width, height: frame === 'fitted' ? 0 : size.height },
        fitMinZoom ?? FIT_MIN_ZOOM,
        { tallFit, narrowFit },
    )
    const graph = useNodeGraph(items, links, { direction, selected, routing, spacing, ...wrap, minNodeWidth, maxNodeWidth })
    return (
        <GraphCanvas
            nodes={graph.nodes}
            edges={graph.edges}
            settled={graph.settled}
            nodeTypes={MARKERS}
            direction={direction}
            frame={frame}
            zoomOnDoubleClick={zoomOnDoubleClick}
            narrowFit={narrowFit}
            tallFit={tallFit}
            onControls={onControls}
            nodeMenu={nodeMenu}
            paneMenu={paneMenu}
            fillFloor={fillFloor}
            onSize={wrapToCanvas === true ? setSize : undefined}
            controls={controls}
            fitMinZoom={fitMinZoom}
            layoutKey={`${String(routing)}|${String(spacing)}|${String(wrapWidth)}|${String(wrapToCanvas)}`}
            onSelect={onSelect}
            words={words}
            className={className}
        />
    )
}

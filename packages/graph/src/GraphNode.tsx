'use client'

import { Handle, Position, useNodeId, useReactFlow, type Node, type NodeProps } from '@xyflow/react'
import { Plus } from 'lucide-react'
import { useContext, type ComponentType } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { IssueMark, type Issue } from '@winterop-com/sokkel-ui/IssueMark'
import { worst } from '@winterop-com/sokkel-ui/IssueMark.shared'
import type { Status } from '@winterop-com/sokkel-ui/StatusChip'
import { useStatus } from '@winterop-com/sokkel-ui/StatusProvider'
import { RUN_STATUSES, type RunStatus } from '@winterop-com/sokkel-ui/lib/status'
import { GraphEditableContext, GraphEditingContext, useGraphDirection } from './context'
import { LINE_GAP, linesOf } from './GraphNode.shared'

export { LINE_GAP, NODE_HEIGHT, NODE_HEIGHT_SHORT, NODE_MAX_WIDTH, NODE_MIN_WIDTH, formatDuration, graphNodeSize } from './GraphNode.shared'

/** The content of one node box. */
export interface GraphNodeData extends Record<string, unknown> {
    /** The key of the node, in the code face. */
    code: string
    /** A title for people. The default title is the code. */
    name?: string
    /** The kind of the node, on the code line after the code. */
    kind?: string
    /** A run state, or a state that the app names in the status map. The box shows it in the color from the map. */
    status?: Status | (string & {})
    duration_ms?: number
    /** The progress of the node, from 0 to 1, as a line along the bottom of the box. */
    progress?: number
    /** An icon before the title. */
    icon?: ComponentType<{ className?: string }>
    /** `round` gives the box wider corners, to show a second kind of node without color. */
    shape?: 'box' | 'round'
    /** The problems of the node, as for a form field. The box gets the edge of the worst issue, and a mark opens the list. */
    issues?: readonly Issue[]
    formatDuration?: (ms: number) => string
    /** The text on hover over the box, such as what the step does now. It comes after the title of the word below the pointer. */
    hint?: string
    /** The text on hover over the code line, in place of its words, such as the input that a source waits for. */
    lineHint?: string
    /** Marks a node where data enters, and not a step that runs. The box is dashed and has the background of the canvas. */
    source?: boolean
    /** A count before the status dot, such as the number of items in a fan-out. */
    count?: string
    /** An icon before the count, such as one for a fan-out. */
    countIcon?: ComponentType<{ className?: string }>
    /** The text on hover over the count, in place of the box's `hint`. */
    countTitle?: string
    /** The position of the count: on the title line before the status dot (the default), or at the end of the code line. */
    countPlacement?: 'title' | 'line'
    /**
     * The items of a fan-out, as chips below the two lines. Each chip has the dot of its state, its label and
     * an optional note. The chips wrap onto more lines, and the box gets taller.
     */
    items?: readonly GraphNodeItem[]
    /**
     * One line in place of the chips. Examples are the counts by state when there are too many items, or what
     * the fan-out waits for.
     */
    itemsSummary?: string
    /**
     * Other words that the code line can show later, or an item's note at its maximum width. The box reserves
     * space for the widest of them. Thus the box does not grow during a run, and the graph is not laid out
     * again.
     */
    reserve?: readonly string[]
    /** A short word at the end of the title line, such as "edited", in a quiet tone or the tone of an issue. */
    badge?: GraphNodeBadge
    /** The badges that the box can have later. The title line reserves space for the widest, so a new badge moves nothing. */
    reserveBadges?: readonly string[]
    /** Reserves space for an issue mark while the box has none, so a new issue moves nothing. */
    reserveIssue?: boolean
    /**
     * Reserves space for a status dot while the box has no status, and for the duration on the line below the
     * title. Thus a status that comes or goes moves nothing, as with the current state of a state machine.
     */
    reserveStatus?: boolean
}

/** A short word on the title line of a node box. */
export interface GraphNodeBadge {
    label: string
    /**
     * The default is neutral. A critical or warning badge also gives the box the edge of an issue with that
     * tone. Thus the graph shows a step that cannot run, also when the step has no issue.
     */
    tone?: 'neutral' | 'critical' | 'warning'
    /** The text on hover over the badge. */
    title?: string
}

/** One item of a fan-out, as a chip in its node. */
export interface GraphNodeItem {
    id: string
    label: string
    status?: Status | (string & {})
    /** A short word after the label, such as the countdown to a retry. */
    note?: string
    /**
     * The note at its maximum width, such as the longest text of a countdown. The chip reserves space for it,
     * so a change of the note moves nothing.
     */
    reserve?: string
}

/** The node kind for which React Flow draws a node box. */
export type GraphNodeKind = Node<GraphNodeData, 'box'>

/**
 * The minimum and maximum width of the node boxes in a graph. The width of each box comes from its words,
 * between these limits. In a box at the maximum width, an ellipsis cuts the words, and the full text shows on
 * hover. With the same number for both, all boxes have one width.
 */
export interface NodeWidthBounds {
    /** The default is 96. */
    min?: number
    /** The default is 280. */
    max?: number
}

/** The edge an issue gives a box, as it gives a form field's input. */
const ISSUE_BOX = {
    critical: 'border-critical/80 hover:border-critical',
    warning: 'border-warning/80 hover:border-warning',
} as const

/** The worst of a box's tones that take an edge: critical over warning, and null when none does. */
function worstTone(tones: readonly (string | null | undefined)[]): keyof typeof ISSUE_BOX | null {
    return tones.includes('critical') ? 'critical' : tones.includes('warning') ? 'warning' : null
}

/**
 * The border and ground each status gives a box: an ended state its ink, a live one its hue, a
 * failure a heavier edge over a wash, and a skip dashed on no ground. Nothing else takes a color.
 */
const BOX: Partial<Record<Status, string>> = {
    succeeded: 'border-status-succeeded-ink',
    failed: 'border-2 border-status-failed-ink bg-[color-mix(in_oklab,var(--status-failed)_12%,var(--node))]',
    running: 'border-status-running',
    waiting: 'border-status-waiting',
    completed_with_errors: 'border-status-completed-with-errors-ink',
    skipped: 'border-dashed bg-transparent text-muted-foreground shadow-none',
    cancelled: 'text-muted-foreground',
}

/** A badge's tone, as a chip wears it. */
const BADGE_TONE = {
    neutral: 'bg-faint/15 text-muted-foreground',
    critical: 'bg-critical/15 text-critical-ink',
    warning: 'bg-warning/15 text-warning-ink',
} as const

/** A source's box: dashed on the canvas's own ground. */
const SOURCE = 'border-dashed bg-canvas shadow-none'

const DOT_TONE: Record<RunStatus, string> = {
    succeeded: 'bg-status-succeeded',
    failed: 'bg-status-failed',
    running: 'bg-status-running motion-safe:animate-pulse',
    queued: 'bg-status-queued',
    pending: 'bg-status-pending',
    waiting: 'bg-status-waiting',
    cancelled: 'bg-status-cancelled',
    skipped: 'bg-status-skipped',
    completed_with_errors: 'bg-status-completed-with-errors',
}

const isRunStatus = (value: string): value is RunStatus => (RUN_STATUSES as readonly string[]).includes(value)

export interface GraphHandlesProps {
    selected?: boolean
}

/**
 * The two handles of a node, where its edges end. React Flow routes an edge only to a handle, so a box has
 * two. The direction of the graph sets the sides that they are on.
 *
 * In a view, the handles are invisible and the user cannot connect them. On an editable canvas, they are the
 * ports between which the user draws a connection. On a canvas whose `editing` has `onAppend`, the output
 * port becomes an add button while the node is hovered or chosen. A click on it adds the next step, and a
 * drag from it still makes a connection.
 */
export function GraphHandles({ selected = false }: GraphHandlesProps) {
    const down = useGraphDirection() === 'down'
    const editable = useContext(GraphEditableContext)
    const context = useContext(GraphEditingContext)
    const id = useNodeId()
    const flow = useReactFlow()
    const port = editable ? PORT : 'invisible'
    const onAppend = context?.editing.onAppend
    const appends = editable && id !== null && onAppend !== undefined && context?.editing.canAppend?.(id) !== false
    return (
        <>
            <Handle type="target" position={down ? Position.Top : Position.Left} isConnectable={editable} className={port} />
            <Handle
                type="source"
                position={down ? Position.Bottom : Position.Right}
                isConnectable={editable}
                className={cn(port, appends && APPEND, appends && selected && APPEND_SHOWN)}
                data-slot={appends ? 'graph-append' : undefined}
                role={appends ? 'button' : undefined}
                title={appends ? context?.words.append : undefined}
                aria-label={appends ? context?.words.append : undefined}
                onClick={
                    appends
                        ? (event) => {
                              event.stopPropagation()
                              const at = flow.screenToFlowPosition({ x: event.clientX, y: event.clientY })
                              onAppend(id, { clientX: event.clientX, clientY: event.clientY, ...at })
                          }
                        : undefined
                }
            >
                {appends && <Plus className="pointer-events-none size-2.5 opacity-0 transition-opacity" aria-hidden />}
            </Handle>
        </>
    )
}

/** An output port that adds a step: it grows into a plus while its node is hovered. */
const APPEND =
    'flex! items-center! justify-center! cursor-pointer! text-muted-foreground transition-[width,height,background-color,border-color] group-hover/node:size-4! group-hover/node:[&_svg]:opacity-100 hover:text-background'
/** The same, held open while its node is chosen. */
const APPEND_SHOWN = 'size-4! [&_svg]:opacity-100'

/** A port on an editable canvas: a quiet dot that takes the ring tone under the pointer and while any connection is drawn. */
const PORT =
    'z-10! size-2.5! rounded-chip! border! border-border-strong! bg-card! transition-colors hover:border-ring! hover:bg-ring! group-data-graph-connecting/graph:border-ring! group-data-graph-connecting/graph:bg-[color-mix(in_oklab,var(--ring)_45%,var(--card))]!'

export interface GraphNodeBoxProps {
    data: GraphNodeData
    selected?: boolean
    className?: string
}

/**
 * One node as a box. The first line has the title, an optional icon and a status dot. The title is the name,
 * or the code in the code face when there is no name. The second line has the code and the kind in the mono
 * face, with the duration at its right. The progress line is along the bottom. The only color of the box is
 * that of its status, and a chosen box has a neutral ring.
 */
export function GraphNodeBox({ data, selected = false, className }: GraphNodeBoxProps) {
    const { title, named, line, duration } = linesOf(data)
    const Icon = data.icon
    const status = data.status
    const look = useStatus(status ?? '')
    // A run state wears its own classes; an app's state the run state its color is, or the edge an issue of its color gives.
    const run = status === undefined ? undefined : isRunStatus(status) ? status : isRunStatus(look.color) ? look.color : undefined
    const progress = data.progress === undefined ? null : Math.min(1, Math.max(0, data.progress))
    const issue = data.issues === undefined ? null : worst(data.issues)
    // The edge is the worst tone among the issues, the badge and an app's state with no run color.
    const edge = worstTone([issue, data.badge?.tone, run === undefined ? look.color : undefined])
    const hint = data.hint === undefined || data.hint === '' ? undefined : data.hint
    // What the box is doing has no line of its own, so it follows whichever word is pointed at.
    const titled = (words: string) => (hint === undefined ? words : `${words}\n${hint}`)
    const countOnLine = data.countPlacement === 'line' && data.count !== undefined
    const count = data.count === undefined ? null : <GraphNodeCount data={data} />
    return (
        <div
            data-slot="graph-node"
            data-status={status}
            data-source={data.source === true || undefined}
            data-issue={issue ?? undefined}
            data-selected={selected}
            title={hint}
            className={cn(
                'relative flex h-full w-full flex-col justify-center gap-0.5 overflow-hidden border border-node-line bg-node px-2.5 text-left text-foreground shadow-node transition-[border-color,box-shadow] duration-fast hover:border-muted-foreground',
                data.shape === 'round' ? 'rounded-[calc(var(--radius-node)*3)] px-3.5' : 'rounded-node',
                data.source === true && SOURCE,
                run !== undefined && BOX[run],
                edge !== null && ISSUE_BOX[edge],
                selected && 'outline-2 outline-offset-2 outline-foreground outline-solid',
                className,
            )}
        >
            <div className="flex min-w-0 items-center gap-1.5">
                {Icon !== undefined && <Icon className="size-3 shrink-0 text-muted-foreground" aria-hidden />}
                <span
                    data-slot="graph-node-title"
                    title={titled(title)}
                    className={cn('min-w-0 truncate text-graph-title font-semibold', !named && 'font-mono')}
                >
                    {title}
                </span>
                {(data.badge !== undefined || (count !== null && !countOnLine) || status !== undefined || issue !== null) && (
                    <span className="ml-auto flex shrink-0 items-center gap-1.5">
                        {data.badge !== undefined && (
                            <span
                                data-slot="graph-node-badge"
                                data-tone={data.badge.tone ?? 'neutral'}
                                title={data.badge.title}
                                className={cn(
                                    'rounded-chip px-1.5 text-graph-small leading-4 whitespace-nowrap',
                                    BADGE_TONE[data.badge.tone ?? 'neutral'],
                                )}
                            >
                                {data.badge.label}
                            </span>
                        )}
                        {!countOnLine && count}
                        {status !== undefined && (
                            <span
                                role="img"
                                aria-label={look.label}
                                title={look.label}
                                className={cn('size-2 rounded-full', run !== undefined && DOT_TONE[run])}
                                style={run === undefined ? { background: look.css } : undefined}
                            />
                        )}
                        {issue !== null && data.issues !== undefined && (
                            <IssueMark issues={data.issues} className="nodrag nopan static -my-1 -mr-1.5 size-5 shrink-0" />
                        )}
                    </span>
                )}
            </div>
            {(line !== '' ||
                duration !== null ||
                status !== undefined ||
                data.reserveStatus === true ||
                countOnLine ||
                (data.reserve ?? []).length > 0) && (
                <div
                    data-slot="graph-node-line"
                    className={cn(
                        'flex min-h-4 min-w-0 items-baseline font-mono text-graph-small text-muted-foreground',
                        LINE_GAP.className,
                    )}
                >
                    <span title={titled(data.lineHint ?? line)} className="min-w-0 truncate">
                        {line}
                    </span>
                    {(duration !== null || countOnLine) && (
                        <span className="ml-auto flex shrink-0 items-center gap-1.5 self-center">
                            {duration !== null && <span className="text-faint">{duration}</span>}
                            {countOnLine && count}
                        </span>
                    )}
                </div>
            )}
            {data.itemsSummary !== undefined ? (
                <span
                    data-slot="graph-node-strip"
                    title={titled(data.itemsSummary)}
                    className="truncate text-graph-small text-muted-foreground"
                >
                    {data.itemsSummary}
                </span>
            ) : (
                data.items !== undefined &&
                data.items.length > 0 && (
                    <div data-slot="graph-node-strip" className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
                        {data.items.map((item) => (
                            <GraphNodeChip key={item.id} item={item} />
                        ))}
                    </div>
                )
            )}
            {progress !== null && (
                <span
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(progress * 100)}
                    aria-label={look.label === '' ? undefined : look.label}
                    className="absolute inset-x-0 bottom-0 h-0.5"
                    style={{
                        background: `color-mix(in oklab, ${status === undefined ? 'var(--status-running)' : look.css} 18%, transparent)`,
                    }}
                >
                    <span
                        className="block h-full transition-[width] duration-300"
                        style={{
                            width: `${String(progress * 100)}%`,
                            background: status === undefined ? 'var(--status-running)' : look.css,
                        }}
                    />
                </span>
            )}
        </div>
    )
}

/**
 * A box's count, after its glyph. Its title is its own: pointing at it says `countTitle` alone, and
 * without one the box's hint.
 */
function GraphNodeCount({ data }: { data: GraphNodeData }) {
    const Icon = data.countIcon
    return (
        <span
            data-slot="graph-node-count"
            data-placement={data.countPlacement ?? 'title'}
            title={data.countTitle}
            className="flex shrink-0 items-center gap-0.5 font-mono text-graph-small text-faint"
        >
            {Icon !== undefined && <Icon className="size-3 shrink-0" aria-hidden />}
            {data.count}
        </span>
    )
}

/** One item of a fan-out: its state's dot, its label in the code face, and its note. */
function GraphNodeChip({ item }: { item: GraphNodeItem }) {
    const look = useStatus(item.status ?? '')
    return (
        <span
            data-slot="graph-node-item"
            data-status={item.status}
            className="flex h-4 max-w-full min-w-0 items-center gap-1 text-graph-small text-muted-foreground"
        >
            {item.status !== undefined && (
                <span
                    role="img"
                    aria-label={look.label}
                    title={look.label}
                    className="size-1.5 shrink-0 rounded-full"
                    style={{ background: look.css }}
                />
            )}
            <span title={item.label} className="min-w-0 truncate font-mono">
                {item.label}
            </span>
            {item.note !== undefined && <span className="shrink-0 text-faint">{item.note}</span>}
        </span>
    )
}

export type GraphNodeProps = NodeProps<GraphNodeKind>

/** A node box as a node component of React Flow, with the handles for its edges. */
export function GraphNode({ data, selected }: GraphNodeProps) {
    return (
        <>
            <GraphHandles selected={selected} />
            <GraphNodeBox data={data} selected={selected} />
        </>
    )
}

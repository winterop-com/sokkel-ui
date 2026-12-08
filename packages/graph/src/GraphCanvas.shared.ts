import { GRAPH_VIEW_WORDS, GRAPH_VIEW_PART } from './GraphViewButtons.shared'
import type { WordsPart } from '@winterop-com/sokkel-ui/lib/words'
import { FIT_MIN_ZOOM, type GraphLayoutStyle, NARROW_GRAPH, NARROW_FIT_MIN_ZOOM, FIT_PADDING, type GraphDirection } from './layout'
import type { NodeChange, Edge } from '@xyflow/react'
import type { GraphWords, GraphMenuItems, GraphMenu } from './GraphCanvas'

export const GRAPH_WORDS: GraphWords = {
    label: 'Graph',
    ...GRAPH_VIEW_WORDS,
    empty: 'Nothing to show',
    select: 'Press enter or space to select it.',
    append: 'Add a step after this one',
    insert: 'Add a step here',
}

/** Where a catalog holds a graph's words; its view buttons' are those buttons' own. */
export const GRAPH_PART: WordsPart<GraphWords> = { id: 'graph', words: GRAPH_WORDS, from: [GRAPH_VIEW_PART] }

/** The rows and head a canvas's menu was given, or null for an empty one. */
export function graphMenu(given: GraphMenuItems): GraphMenu | null {
    if (given === null) return null
    const menu: GraphMenu = 'items' in given ? given : { items: given }
    return menu.items.length === 0 ? null : menu
}

/** Whether a box, in the graph's own pixels, is wholly in a canvas of this size under this view. */
export function boxInView(
    box: { x: number; y: number; width: number; height: number },
    view: { x: number; y: number; zoom: number },
    canvas: { width: number; height: number },
): boolean {
    const left = box.x * view.zoom + view.x
    const top = box.y * view.zoom + view.y
    return left >= 0 && top >= 0 && left + box.width * view.zoom <= canvas.width && top + box.height * view.zoom <= canvas.height
}

/** How finely a canvas's room is told apart for wrapping, so a resize lays the graph out again only past a step. */
const ROOM_STEP = 48

/**
 * What a view wraps a graph running right by: `wrapWidth` alone, or with `toCanvas` the canvas's
 * room too, in the graph's own pixels at the least zoom a fit goes to: across at `leastZoom` (on a
 * narrow canvas with `narrowFit`, the narrow fit's floor), since a fit goes under it only for height,
 * and down at the lower of it and `tallFit`. A graph that fits there stays whole. A canvas as tall
 * as its drawing, `fitted`, gives no height to wrap by.
 */
export function wrapFor(
    wrapWidth: number | undefined,
    toCanvas: boolean | undefined,
    canvas: { width: number; height: number } | undefined,
    leastZoom: number = FIT_MIN_ZOOM,
    { tallFit = leastZoom, narrowFit = true }: { tallFit?: number; narrowFit?: boolean } = {},
): Pick<GraphLayoutStyle, 'wrapWidth' | 'wrapRoom'> {
    if (toCanvas !== true || canvas === undefined || canvas.width <= 0) return { wrapWidth }
    const across = narrowFit && canvas.width < NARROW_GRAPH ? Math.min(leastZoom, NARROW_FIT_MIN_ZOOM) : leastZoom
    const room = (length: number, zoom: number) => Math.floor((length * (1 - 2 * FIT_PADDING)) / zoom / ROOM_STEP) * ROOM_STEP
    return { wrapWidth, wrapRoom: { width: room(canvas.width, across), height: room(canvas.height, Math.min(leastZoom, tallFit)) } }
}

/** The direction a flow is laid out in for the width its canvas has: down when narrow, else right. */
export function fitDirection(width: number | undefined): GraphDirection {
    return width !== undefined && width > 0 && width < NARROW_GRAPH ? 'down' : 'right'
}

/**
 * The node a batch of React Flow's changes chooses, or undefined when it chooses none. A batch that
 * only lets a node go, such as React Flow's own Escape on a focused node, is not reported: the choice
 * is let go of by a press on the ground, so an Escape meant for the window around the canvas keeps it.
 */
export function pickedNode(changes: readonly NodeChange[]): string | undefined {
    for (const change of changes) if (change.type === 'select' && change.selected) return change.id
    return undefined
}

/**
 * Whether a click on an edge makes it the only choice, letting go of the chosen nodes so a delete
 * removes the edge alone: it does unless the key that adds to a choice is held where several may be chosen.
 */
export function edgeClickAlone(event: { shiftKey: boolean; metaKey: boolean; ctrlKey: boolean }, multiple: boolean): boolean {
    return !(multiple && (event.shiftKey || event.metaKey || event.ctrlKey))
}

/**
 * The edges with the route elk drew dropped from each one whose end is being dragged, so it follows
 * the box as a line between their handles rather than staying where the box was.
 */
export function edgesWhileDragged<E extends Edge>(edges: readonly E[], dragged: Readonly<Record<string, unknown>>): E[] {
    return edges.map((edge) => {
        if (dragged[edge.source] === undefined && dragged[edge.target] === undefined) return edge
        const data = edge.data as { points?: unknown; labelAt?: unknown } | undefined
        if (data?.points === undefined && data?.labelAt === undefined) return edge
        const { points: _points, labelAt: _labelAt, ...rest } = data
        return { ...edge, data: rest }
    })
}

/**
 * The boxes let go whose drop the app has answered: each is gone from `nodes` or stands somewhere
 * other than where it stood when it was let go. `waiting` holds that earlier place by node id.
 */
export function answeredDrops(
    nodes: readonly { id: string; position: { x: number; y: number } }[],
    waiting: Readonly<Record<string, { x: number; y: number }>>,
): string[] {
    const at = new Map(nodes.map((node) => [node.id, node.position]))
    return Object.keys(waiting).filter((id) => {
        const now = at.get(id)
        return now === undefined || now.x !== waiting[id].x || now.y !== waiting[id].y
    })
}

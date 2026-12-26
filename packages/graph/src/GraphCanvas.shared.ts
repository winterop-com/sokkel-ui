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

/** The rows and the head of a canvas menu, or null for an empty menu. */
export function graphMenu(given: GraphMenuItems): GraphMenu | null {
    if (given === null) return null
    const menu: GraphMenu = 'items' in given ? given : { items: given }
    return menu.items.length === 0 ? null : menu
}

/** Whether a box is fully in a canvas of this size with this view. The box is in the graph's own pixels. */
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
 * The limits at which a view wraps a graph that runs right. The result has `wrapWidth`, and with `toCanvas`
 * also the room of the canvas, in the graph's own pixels at the minimum zoom of a fit.
 *
 * - The width of the room is for `leastZoom`, because a fit goes below that zoom only for the height. On a
 *   narrow canvas with `narrowFit`, it is for the minimum zoom of a narrow fit.
 * - The height of the room is for the lower of `leastZoom` and `tallFit`.
 *
 * A graph that fits in the room does not wrap. A `fitted` canvas is as tall as its drawing, so it has no
 * height to wrap by.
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

/** The layout direction for a canvas of this width: down when the canvas is narrow, else right. */
export function fitDirection(width: number | undefined): GraphDirection {
    return width !== undefined && width > 0 && width < NARROW_GRAPH ? 'down' : 'right'
}

/**
 * The node that a batch of React Flow changes selects, or undefined when it selects none. The function does
 * not report a batch that only clears a selection, such as React Flow's own Escape on a focused node. Only a
 * press on the background clears the choice. Thus an Escape for the window around the canvas does not change
 * the choice.
 */
export function pickedNode(changes: readonly NodeChange[]): string | undefined {
    for (const change of changes) if (change.type === 'select' && change.selected) return change.id
    return undefined
}

/**
 * Whether a click on an edge makes that edge the only choice. The chosen nodes are then no longer chosen, so
 * a delete removes only the edge. The result is false when more than one item can be chosen and the user
 * holds a key that adds to the choice.
 */
export function edgeClickAlone(event: { shiftKey: boolean; metaKey: boolean; ctrlKey: boolean }, multiple: boolean): boolean {
    return !(multiple && (event.shiftKey || event.metaKey || event.ctrlKey))
}

/**
 * The edges, without the route from elk where the user drags one end. Such an edge follows the box as a line
 * between the two handles, and does not stay at the old position of the box.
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
 * The dropped boxes for which the app gave an answer. Such a box is no longer in `nodes`, or its position is
 * different from the position at the drop. `waiting` contains that earlier position by node id.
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

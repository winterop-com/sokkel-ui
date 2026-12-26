/** The direction of a graph's ranks: left to right, or top to bottom. */
export type GraphDirection = 'right' | 'down'

/** One node to place, with its drawn size. */
export interface LayoutNode {
    id: string
    width: number
    height: number
}

/** One edge to place, from `source` to `target`. If it has a label, the edge includes the words and the size of the label. */
export interface LayoutEdge {
    id: string
    source: string
    target: string
    label?: { text: string; width: number; height: number }
}

/** The data of a graph that is necessary to place it. */
export interface GraphShape {
    nodes: LayoutNode[]
    edges: LayoutEdge[]
}

/** A point in the graph's own coordinates. */
export interface GraphPoint {
    x: number
    y: number
}

/** One node with its position, which is its top-left corner. */
export interface PlacedNode extends LayoutNode {
    x: number
    y: number
}

/** One edge, with the route and the label center from elk when elk has given them. */
export interface PlacedEdge {
    id: string
    source: string
    target: string
    points?: GraphPoint[]
    labelAt?: GraphPoint
}

/** A full graph with its positions. */
export interface PlacedGraph {
    nodes: PlacedNode[]
    edges: PlacedEdge[]
}

/** The gap between two ranks, and between two nodes of one rank, at the normal spacing. */
export const RANK_GAP = 40
export const NODE_GAP = 20

/**
 * The routes of the edges between ranks. `orthogonal` has steps with right angles and rounded corners.
 * `polyline` has straight lines that bend only where necessary. `splines` has curves.
 */
export type GraphRouting = 'orthogonal' | 'polyline' | 'splines'

/** The space that a graph has between its ranks, its nodes and its edges. */
export type GraphSpacing = 'compact' | 'normal' | 'roomy'

/** The layout of a graph, other than its direction. */
export interface GraphLayoutStyle {
    /** The default is `orthogonal`. */
    routing?: GraphRouting
    /** The default is `normal`. */
    spacing?: GraphSpacing
    /**
     * The maximum width of the graph in pixels, before it is cut into rows. The default is no cut.
     *
     * A graph that runs right and is wider becomes rows, one below the other. Each row is approximately this
     * wide, and continues from the row above. In a graph that runs down, a rank that is wider becomes rows,
     * each with as many nodes as fit.
     */
    wrapWidth?: number
    /**
     * The room for the graph, such as that of its canvas, in the graph's own pixels at the minimum zoom of a
     * fit.
     *
     * A graph that fits across the room is not cut. In a graph that does not fit, a graph that runs right is
     * cut into rows. In a graph that runs down, the wide ranks are cut into rows. The result is the layout
     * that fits the room at the larger zoom. Thus the graph stays in one piece when a cut only adds height.
     * With a height of 0, only the width sets the cut.
     */
    wrapRoom?: { width: number; height: number }
}

/** What elk is told to cut a graph too wide into rows by. */
const WRAP_OPTIONS: Record<string, string> = {
    'elk.layered.wrapping.strategy': 'MULTI_EDGE',
    'elk.layered.wrapping.additionalEdgeSpacing': '24',
}

/**
 * What elk is told when it found no cut: not to move a cut to where fewer edges cross it, which
 * leaves a graph whose ranks fan out with no cut at all.
 */
const LOOSE_WRAP_OPTIONS: Record<string, string> = { 'elk.layered.wrapping.multiEdge.improveCuts': 'false' }

/** How finely a wrap's width is told apart: a width that moves less lays nothing out again. */
const WRAP_STEP = 48

/** How many layouts a wrap tries to find the shape whose rows are as wide as it lets them be. */
const WRAP_TRIES = 6

/** The widest a graph running right is let be before it is cut, from its wrap width and its room. */
function wrapLimit(style: GraphLayoutStyle): number {
    return Math.min(style.wrapWidth ?? Infinity, style.wrapRoom?.width ?? Infinity)
}

/** Whether a graph may need cutting into rows at all, from the rank layout, which is never narrower than elk's. */
function mayWrap(shape: GraphShape, direction: GraphDirection, style: GraphLayoutStyle): boolean {
    const limit = wrapLimit(style)
    if (!(limit > 0) || limit === Infinity || shape.nodes.length < 2) return false
    return boundsOf(rankLayout(shape, direction, style.spacing).nodes).width > limit
}

/**
 * The maximum number of nodes side by side in one rank of a graph that runs down, for a width of `limit`. It
 * is the number of nodes that fit, with their gaps, when all are as wide as the widest node. It is never less
 * than one.
 */
export function rankBound(shape: GraphShape, limit: number, spacing: GraphSpacing = 'normal'): number {
    const widest = Math.max(1, ...shape.nodes.map((node) => node.width))
    const gap = GRAPH_SPACING[spacing].node
    return Math.max(1, Math.floor((limit + gap) / (widest + gap)))
}

/** The width and height of a placed graph, with the bends of its edges. */
export function placedBounds(placed: PlacedGraph): { x: number; y: number; width: number; height: number } {
    const points = placed.edges.flatMap((each) => each.points ?? [])
    return boundsOf([...placed.nodes, ...points.map((point) => ({ ...point, width: 0, height: 0 }))])
}

/** The gaps of one spacing, in pixels: between ranks, between the nodes of a rank, and around edges. */
export interface SpacingGaps {
    rank: number
    node: number
    edgeNode: number
    edgeEdge: number
}

/** The gaps of each spacing. */
export const GRAPH_SPACING: Record<GraphSpacing, SpacingGaps> = {
    compact: { rank: 24, node: 12, edgeNode: 8, edgeEdge: 6 },
    normal: { rank: RANK_GAP, node: NODE_GAP, edgeNode: 14, edgeEdge: 10 },
    roomy: { rank: 72, node: 36, edgeNode: 20, edgeEdge: 14 },
}

/** The name elk gives each routing. */
const ELK_ROUTING: Record<GraphRouting, string> = { orthogonal: 'ORTHOGONAL', polyline: 'POLYLINE', splines: 'SPLINES' }

/** The edges whose two ends are both in the shape, which are the only ones that can be placed. */
function knownEdges(shape: GraphShape): LayoutEdge[] {
    const known = new Set(shape.nodes.map((node) => node.id))
    return shape.edges.filter((edge) => known.has(edge.source) && known.has(edge.target) && edge.source !== edge.target)
}

/**
 * The rank of each node. It is one more than the highest rank of the nodes before it, by the longest path.
 * The count ignores an edge that closes a cycle. The function finds such edges when it goes through the nodes
 * in the given order.
 */
export function ranksOf(shape: GraphShape): Map<string, number> {
    const edges = knownEdges(shape)
    const after = new Map<string, string[]>()
    for (const edge of edges) after.set(edge.source, [...(after.get(edge.source) ?? []), edge.target])

    const back = new Set<string>()
    const state = new Map<string, 'open' | 'done'>()
    const visit = (id: string) => {
        state.set(id, 'open')
        for (const next of after.get(id) ?? []) {
            const seen = state.get(next)
            if (seen === 'open') back.add(`${id}\u0000${next}`)
            else if (seen === undefined) visit(next)
        }
        state.set(id, 'done')
    }
    for (const node of shape.nodes) if (!state.has(node.id)) visit(node.id)

    const before = new Map<string, string[]>()
    for (const edge of edges) {
        if (back.has(`${edge.source}\u0000${edge.target}`)) continue
        before.set(edge.target, [...(before.get(edge.target) ?? []), edge.source])
    }
    const ranks = new Map<string, number>()
    const rankOf = (id: string): number => {
        const held = ranks.get(id)
        if (held !== undefined) return held
        const rank = (before.get(id) ?? []).reduce((most, from) => Math.max(most, rankOf(from) + 1), 0)
        ranks.set(id, rank)
        return rank
    }
    for (const node of shape.nodes) rankOf(node.id)
    return ranks
}

/** The widest label on any edge, along the axis the ranks run on, which the gap between ranks makes room for. */
function labelRoom(shape: GraphShape, direction: GraphDirection): number {
    return shape.edges.reduce((most, edge) => {
        if (edge.label === undefined) return most
        return Math.max(most, direction === 'right' ? edge.label.width : edge.label.height)
    }, 0)
}

/**
 * The shape with positions, made without elk and by the longest path. Each rank is one column, or one row
 * when the graph runs down. The nodes of a rank are in the given order, and centered on the widest rank. It
 * does not prevent edges that cross. A canvas draws this layout until elk gives its own.
 */
export function rankLayout(shape: GraphShape, direction: GraphDirection = 'right', spacing: GraphSpacing = 'normal'): PlacedGraph {
    const ranks = ranksOf(shape)
    const down = direction === 'down'
    const along = (node: LayoutNode) => (down ? node.height : node.width)
    const across = (node: LayoutNode) => (down ? node.width : node.height)
    const gaps = GRAPH_SPACING[spacing]
    const gap = gaps.rank + labelRoom(shape, direction)

    const groups: LayoutNode[][] = []
    for (const node of shape.nodes) {
        const rank = ranks.get(node.id) ?? 0
        groups[rank] = [...(groups[rank] ?? []), node]
    }
    const columns = Array.from(groups, (group) => group ?? [])
    const depth = columns.map((group) => group.reduce((most, node) => Math.max(most, along(node)), 0))
    const breadth = columns.map((group) => group.reduce((sum, node) => sum + across(node), 0) + Math.max(0, group.length - 1) * gaps.node)
    const widest = Math.max(0, ...breadth)

    const placed = new Map<string, PlacedNode>()
    let start = 0
    columns.forEach((group, rank) => {
        let offset = (widest - (breadth[rank] ?? 0)) / 2
        for (const node of group) {
            const main = start + ((depth[rank] ?? 0) - along(node)) / 2
            placed.set(node.id, { ...node, x: down ? offset : main, y: down ? main : offset })
            offset += across(node) + gaps.node
        }
        start += (depth[rank] ?? 0) + gap
    })

    return {
        nodes: shape.nodes.map((node) => placed.get(node.id) ?? { ...node, x: 0, y: 0 }),
        edges: knownEdges(shape).map((edge) => ({ id: edge.id, source: edge.source, target: edge.target })),
    }
}

/** The part of elk's graph that this module makes. */
export interface ElkGraph {
    id: string
    layoutOptions: Record<string, string>
    children: { id: string; width: number; height: number }[]
    edges: { id: string; sources: string[]; targets: string[]; labels?: { id: string; text: string; width: number; height: number }[] }[]
}

/** One section of a routed edge in elk's answer. */
interface ElkSection {
    startPoint: GraphPoint
    endPoint: GraphPoint
    bendPoints?: GraphPoint[]
}

/** The part of elk's answer that this module reads. */
export interface ElkLaidOut {
    children?: { id: string; x?: number; y?: number; width?: number; height?: number }[]
    edges?: { id: string; sections?: ElkSection[]; labels?: { x?: number; y?: number; width?: number; height?: number }[] }[]
}

/** The part of elk that is necessary to place a graph. */
export interface ElkEngine {
    layout: (graph: ElkGraph) => Promise<ElkLaidOut>
}

/**
 * The options for elk's layered layout. The layout has the given order of nodes and edges, and the routing
 * and spacing of the style.
 */
export function elkOptions(
    direction: GraphDirection,
    { routing = 'orthogonal', spacing = 'normal' }: GraphLayoutStyle = {},
): Record<string, string> {
    const gaps = GRAPH_SPACING[spacing]
    return {
        'elk.algorithm': 'layered',
        'elk.direction': direction === 'right' ? 'RIGHT' : 'DOWN',
        'elk.layered.nodePlacement.strategy': 'NETWORK_SIMPLEX',
        'elk.layered.considerModelOrder.strategy': 'NODES_AND_EDGES',
        'elk.layered.cycleBreaking.strategy': 'MODEL_ORDER',
        'elk.layered.spacing.nodeNodeBetweenLayers': String(gaps.rank),
        'elk.spacing.nodeNode': String(gaps.node),
        'elk.edgeRouting': ELK_ROUTING[routing],
        'elk.spacing.edgeNode': String(gaps.edgeNode),
        'elk.spacing.edgeEdge': String(gaps.edgeEdge),
        'elk.layered.spacing.edgeNodeBetweenLayers': String(gaps.edgeNode),
        'elk.layered.spacing.edgeEdgeBetweenLayers': String(gaps.edgeEdge),
        'elk.spacing.edgeLabel': '4',
        'elk.edgeLabels.placement': 'CENTER',
    }
}

/**
 * The graph for elk, from a shape. With `wrapAspect`, elk cuts the graph into rows with approximately that
 * aspect ratio. `loose` lets elk cut where more edges cross, for a graph that it would not cut without this.
 */
export function toElk(
    shape: GraphShape,
    direction: GraphDirection = 'right',
    style: GraphLayoutStyle = {},
    wrapAspect?: number,
    loose = false,
): ElkGraph {
    return {
        id: 'root',
        layoutOptions:
            wrapAspect === undefined
                ? elkOptions(direction, style)
                : {
                      ...elkOptions(direction, style),
                      ...WRAP_OPTIONS,
                      ...(loose ? LOOSE_WRAP_OPTIONS : {}),
                      'elk.aspectRatio': wrapAspect.toFixed(4),
                  },
        children: shape.nodes.map((node) => ({ id: node.id, width: node.width, height: node.height })),
        edges: knownEdges(shape).map((edge) => ({
            id: edge.id,
            sources: [edge.source],
            targets: [edge.target],
            // elk places a label only when it has words.
            ...(edge.label === undefined ? {} : { labels: [{ id: `${edge.id}:label`, ...edge.label, text: edge.label.text || ' ' }] }),
        })),
    }
}

/** Changes elk's answer into a placed graph. A node to which elk gave no position is at the origin, and is not lost. */
export function fromElk(shape: GraphShape, laid: ElkLaidOut): PlacedGraph {
    const children = new Map((laid.children ?? []).map((child) => [child.id, child]))
    const routes = new Map((laid.edges ?? []).map((edge) => [edge.id, edge]))
    return {
        nodes: shape.nodes.map((node) => {
            const child = children.get(node.id)
            return { ...node, x: child?.x ?? 0, y: child?.y ?? 0 }
        }),
        edges: knownEdges(shape).map((edge) => {
            const routed = routes.get(edge.id)
            const points = (routed?.sections ?? []).flatMap((section, index) => [
                ...(index === 0 ? [section.startPoint] : []),
                ...(section.bendPoints ?? []),
                section.endPoint,
            ])
            const label = routed?.labels?.[0]
            return {
                id: edge.id,
                source: edge.source,
                target: edge.target,
                ...(points.length >= 2 ? { points } : {}),
                ...(label?.x === undefined || label.y === undefined
                    ? {}
                    : { labelAt: { x: label.x + (label.width ?? 0) / 2, y: label.y + (label.height ?? 0) / 2 } }),
            }
        }),
    }
}

let engine: Promise<ElkEngine> | null = null
let makeEngine: (() => ElkEngine | Promise<ElkEngine>) | null = null

/**
 * Sets the function that makes elk for all graphs. Call it before the first graph gets its layout. An app
 * gives `() => elkInWorker(() => new Worker(...))` to run layouts outside the main thread. By default, and
 * with null, elk is part of the bundle and runs on the main thread.
 */
export function setElkEngine(make: (() => ElkEngine | Promise<ElkEngine>) | null): void {
    makeEngine = make
    engine = null
}

/**
 * An elk that does the layout in the worker from the factory. The factory makes a worker that runs
 * `elkjs/lib/elk-worker.min.js`. An example is Vite's `new ElkWorker()` from
 * `import ElkWorker from 'elkjs/lib/elk-worker.min.js?worker'`. Only elk's small promise wrapper loads on the
 * main thread.
 */
export function elkInWorker(workerFactory: () => Worker): Promise<ElkEngine> {
    return import('elkjs/lib/elk-api.js').then((module) => new module.default({ workerFactory }) as unknown as ElkEngine)
}

/**
 * The elk engine: the app's own, or the one in the bundle. It is made when the first graph gets its layout,
 * and stays for the life of the page.
 */
export function loadElk(): Promise<ElkEngine> {
    const make = makeEngine
    engine ??= (
        make === null
            ? import('elkjs/lib/elk.bundled.js').then((module) => new module.default() as unknown as ElkEngine)
            : Promise.resolve().then(make)
    ).then(
        (made) => made,
        (reason: unknown) => {
            engine = null
            throw reason
        },
    )
    return engine
}

/** The error with which a stopped layout rejects, after its signal is aborted. */
export class LayoutAbandoned extends Error {
    constructor() {
        super('The graph layout was given up on.')
        this.name = 'LayoutAbandoned'
    }
}

/** An engine that asks for no more layouts once the signal is aborted, so a run of tries given up on stops at the next. */
function abandonable(engine: ElkEngine, signal: AbortSignal | undefined): ElkEngine {
    if (signal === undefined) return engine
    return { layout: (graph) => (signal.aborted ? Promise.reject(new LayoutAbandoned()) : engine.layout(graph)) }
}

/**
 * Places a graph with elk. If you give no engine, the function loads elk first. A cut into rows can need more
 * than one layout. After an abort of `signal`, for example because there is a newer shape, no more layouts
 * start and the promise rejects with `LayoutAbandoned`.
 */
export async function layoutGraph(
    shape: GraphShape,
    direction: GraphDirection = 'right',
    elk?: ElkEngine,
    style: GraphLayoutStyle = {},
    signal?: AbortSignal,
): Promise<PlacedGraph> {
    if (shape.nodes.length === 0) return { nodes: [], edges: [] }
    const using = abandonable(elk ?? (await loadElk()), signal)
    const flat = fromElk(shape, await using.layout(toElk(shape, direction, style)))
    if (!mayWrap(shape, direction, style)) return flat
    if (direction === 'down') return narrowed(shape, style, using, flat)
    return wrapped(shape, direction, style, using, flat)
}

/**
 * A graph running down whose ranks are too wide, its wide ranks cut into rows: each rank holds at
 * most as many nodes as fit across the limit, the rest moved to ranks of their own under it, where
 * a long chain running right is cut into rows, each row centered under the one above. The bound
 * is stepped down while the drawing, its edges included, is still too wide. Given a room, the cut is kept only when it fits the room at
 * a larger zoom than the graph whole, so a cut that only adds height is not.
 */
async function narrowed(shape: GraphShape, style: GraphLayoutStyle, using: ElkEngine, flat: PlacedGraph): Promise<PlacedGraph> {
    const limit = wrapLimit(style)
    const size = placedBounds(flat)
    if (size.width <= limit) return flat
    const lay = async (bound: number) => {
        const graph = toElk(shape, 'down', style)
        const placed = fromElk(
            shape,
            await using.layout({
                ...graph,
                layoutOptions: {
                    ...graph.layoutOptions,
                    'elk.layered.layering.strategy': 'COFFMAN_GRAHAM',
                    'elk.layered.layering.coffmanGraham.layerBound': String(bound),
                    // Each row stands centered under the one above, rather than shifted aside to keep edges straight.
                    'elk.layered.nodePlacement.strategy': 'SIMPLE',
                },
            }),
        )
        return { placed, ...placedBounds(placed) }
    }
    let best: { placed: PlacedGraph; width: number; height: number } | null = null
    for (let bound = rankBound(shape, limit, style.spacing), tries = 0; bound >= 1 && tries < WRAP_TRIES; bound -= 1, tries += 1) {
        const laid = await lay(bound)
        if (best === null || laid.width < best.width) best = laid
        if (laid.width <= limit) break
    }
    if (best === null || best.width >= size.width) return flat
    const room = style.wrapRoom
    if (room === undefined || room.height <= 0) return best.placed
    const zoomOf = (drawn: { width: number; height: number }) =>
        Math.min(room.width / Math.max(1, drawn.width), room.height / Math.max(1, drawn.height))
    const whole = size.width <= (style.wrapWidth ?? Infinity)
    return whole && zoomOf(size) >= zoomOf(best) ? flat : best.placed
}

/**
 * A graph cut into rows, judged by elk's own layout, its edges' bends included. Given a room, it
 * stays in one row when that fits across the room. Otherwise it is cut into rows that fit across
 * the room, laid out in the room's shape when that fits and searched for when not, and the cut or
 * the whole graph is kept by which fits the room at the larger zoom, so a cut that only adds height
 * is not. Rows are kept under `wrapWidth` and the room's width; when no cut gets under them, the
 * narrowest one found is kept.
 */
async function wrapped(
    shape: GraphShape,
    direction: GraphDirection,
    style: GraphLayoutStyle,
    using: ElkEngine,
    flat: PlacedGraph,
): Promise<PlacedGraph> {
    const limit = wrapLimit(style)
    const cap = style.wrapWidth ?? Infinity
    const room = style.wrapRoom
    const size = placedBounds(flat)
    if (size.width <= limit) return flat
    const layWith = (loose: boolean) => async (aspect: number) => {
        const placed = fromElk(shape, await using.layout(toElk(shape, direction, style, aspect, loose)))
        return { placed, ...placedBounds(placed) }
    }
    const lay = layWith(false)
    // Cuts where fewest edges cross first; only a graph elk will not cut that way is cut loosely.
    const search = async () => {
        const strict = await cutTo(limit, size, lay)
        if (strict !== null && strict.width <= limit) return strict
        const loose = await cutTo(limit, size, layWith(true))
        if (loose === null) return strict
        if (strict === null) return loose
        return loose.width <= limit || loose.width < strict.width ? loose : strict
    }
    if (room === undefined || room.height <= 0) return (await search())?.placed ?? flat
    const zoomOf = (drawn: { width: number; height: number }) =>
        Math.min(room.width / Math.max(1, drawn.width), room.height / Math.max(1, drawn.height))
    const shaped = await lay(room.width / room.height)
    const searched = shaped.width <= limit ? shaped : await search()
    const cut = searched === null || shaped.width < searched.width ? shaped : searched
    const whole = size.width <= cap ? { placed: flat, ...size } : null
    return [cut, whole].filter((each) => each !== null).reduce((best, each) => (zoomOf(each) > zoomOf(best) ? each : best)).placed
}

/**
 * The cut whose rows are as wide as `limit` lets them be, or when none gets under it the narrowest
 * cut found, if narrower than the graph whole. elk aims at a shape rather than a count of rows, so
 * the shape is searched for: wider while the rows fit, narrower while they do not.
 */
async function cutTo<Laid extends { placed: PlacedGraph; width: number }>(
    limit: number,
    size: { width: number; height: number },
    lay: (aspect: number) => Promise<Laid>,
): Promise<Laid | null> {
    if (limit === Infinity) return null
    const rows = Math.max(2, Math.ceil(size.width / limit))
    // n rows of a graph W wide and H tall stand about W/n wide and n·H tall.
    const guess = size.width / (rows * rows * Math.max(1, size.height))
    let low = guess / 16
    let high = guess * 16
    let aspect = guess
    let best: Laid | null = null
    let narrowest: Laid | null = null
    for (let tries = 0; tries < WRAP_TRIES; tries += 1) {
        const laid = await lay(aspect)
        if (narrowest === null || laid.width < narrowest.width) narrowest = laid
        if (laid.width <= limit) {
            if (best === null || laid.width > best.width) best = laid
            if (laid.width >= limit * 0.9) break
            low = aspect
        } else high = aspect
        aspect = Math.sqrt(low * high)
    }
    return best ?? (narrowest !== null && narrowest.width < size.width ? narrowest : null)
}

/** The length that elk tries to give each edge of a network, from center to center. */
export const NETWORK_EDGE = 130

/**
 * The options for elk's layout of a network, by stress. Every edge has approximately the same length, so
 * linked nodes are near each other and the others are apart. Each separate part of the network has its own
 * layout, and the parts are side by side. The nodes without an edge are in a row below them.
 */
export function networkOptions(edgeLength = NETWORK_EDGE): Record<string, string> {
    return {
        'elk.algorithm': 'stress',
        'elk.stress.desiredEdgeLength': String(edgeLength),
        'elk.spacing.nodeNode': String(NODE_GAP),
        'elk.separateConnectedComponents': 'true',
        'elk.spacing.componentComponent': String(RANK_GAP),
    }
}

/**
 * The positions of a network immediately, before elk gives its layout. The nodes are on a spiral from the
 * center. The nodes with the most edges are nearest to the center, so the first frame already looks like a
 * cluster.
 */
export function spiralLayout(shape: GraphShape): PlacedGraph {
    const edges = knownEdges(shape)
    const degree = new Map<string, number>()
    for (const edge of edges) {
        degree.set(edge.source, (degree.get(edge.source) ?? 0) + 1)
        degree.set(edge.target, (degree.get(edge.target) ?? 0) + 1)
    }
    const order = shape.nodes
        .map((node, index) => ({ node, index }))
        .sort((a, b) => (degree.get(b.node.id) ?? 0) - (degree.get(a.node.id) ?? 0) || a.index - b.index)
    // The golden angle spreads a spiral's points evenly without lining any up.
    const turn = Math.PI * (3 - Math.sqrt(5))
    const placed = new Map(
        order.map(({ node }, rank) => {
            const radius = NETWORK_EDGE * 0.6 * Math.sqrt(rank)
            return [node.id, { ...node, x: Math.round(radius * Math.cos(rank * turn)), y: Math.round(radius * Math.sin(rank * turn)) }]
        }),
    )
    return {
        nodes: shape.nodes.map((node) => placed.get(node.id) ?? { ...node, x: 0, y: 0 }),
        edges: edges.map((edge) => ({ id: edge.id, source: edge.source, target: edge.target })),
    }
}

/**
 * Places a network with elk. If you give no engine, the function loads elk first. Each edge has a length of
 * approximately `edgeLength`. The edges are straight lines, so the function does not read their routes.
 */
export async function layoutNetwork(shape: GraphShape, elk?: ElkEngine, edgeLength = NETWORK_EDGE): Promise<PlacedGraph> {
    if (shape.nodes.length === 0) return { nodes: [], edges: [] }
    const using = elk ?? (await loadElk())
    const graph: ElkGraph = { ...toElk(shape), layoutOptions: networkOptions(edgeLength) }
    const laid = await using.layout(graph)
    const placed = fromElk(shape, laid)
    return { ...placed, edges: placed.edges.map((edge) => ({ id: edge.id, source: edge.source, target: edge.target })) }
}

/**
 * A text that identifies the geometry of a graph: its nodes and their sizes, its edges and labels, its
 * direction, routing and spacing.
 */
export function shapeSignature(shape: GraphShape, direction: GraphDirection, style: GraphLayoutStyle = {}): string {
    return [
        direction,
        style.routing ?? 'orthogonal',
        style.spacing ?? 'normal',
        // A width that cannot cut the graph, or moves less than a step, lays nothing out again.
        mayWrap(shape, direction, style)
            ? [style.wrapWidth, style.wrapRoom?.width, style.wrapRoom?.height]
                  .map((each) => (each === undefined ? '-' : String(Math.floor(each / WRAP_STEP))))
                  .join(':')
            : '',
        shape.nodes.map((node) => `${node.id}:${String(node.width)}x${String(node.height)}`).join(','),
        shape.edges
            .map((edge) => `${edge.source}>${edge.target}${edge.label === undefined ? '' : `:${String(edge.label.width)}`}`)
            .join(','),
    ].join('|')
}

/** The radius of the bends of an edge when no theme sets one. It is for the base theme, with a `--radius` of 4.5px. */
export const EDGE_BEND = 6

/** The radius of the bends for a theme's `--radius` in pixels. It is one third larger, so a square theme has square bends. */
export function bendOf(radius: number): number {
    return Math.max(0, Math.round(radius * (4 / 3) * 10) / 10)
}

/** The SVG path for a route from elk: straight lines, with a small radius at each bend. */
export function routedPath(points: readonly GraphPoint[], radius = EDGE_BEND): string {
    const first = points[0]
    const last = points[points.length - 1]
    if (first === undefined || last === undefined || points.length < 2) return ''
    const at = (point: GraphPoint) => `${String(Math.round(point.x * 10) / 10)} ${String(Math.round(point.y * 10) / 10)}`
    const toward = (from: GraphPoint, to: GraphPoint, by: number): GraphPoint => {
        const length = Math.hypot(to.x - from.x, to.y - from.y)
        return length === 0 ? from : { x: from.x + ((to.x - from.x) * by) / length, y: from.y + ((to.y - from.y) * by) / length }
    }
    const parts = [`M ${at(first)}`]
    for (let index = 1; index < points.length - 1; index += 1) {
        const before = points[index - 1] as GraphPoint
        const corner = points[index] as GraphPoint
        const after = points[index + 1] as GraphPoint
        const inward = Math.min(
            radius,
            Math.hypot(corner.x - before.x, corner.y - before.y) / 2,
            Math.hypot(after.x - corner.x, after.y - corner.y) / 2,
        )
        parts.push(`L ${at(toward(corner, before, inward))}`, `Q ${at(corner)} ${at(toward(corner, after, inward))}`)
    }
    parts.push(`L ${at(last)}`)
    return parts.join(' ')
}

/** The SVG path for a route: straight lines between its points. */
export function polylinePath(points: readonly GraphPoint[]): string {
    if (points.length < 2) return ''
    return points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${pointAt(point)}`).join(' ')
}

/**
 * The SVG path for a curved route. A spline from elk is a start and groups of three points (two controls and
 * an end). They become cubic curves. Any other list of points becomes a smooth curve through each point.
 */
export function splinePath(points: readonly GraphPoint[]): string {
    const first = points[0]
    if (first === undefined || points.length < 2) return ''
    if (points.length === 2) return polylinePath(points)
    const parts = [`M ${pointAt(first)}`]
    if ((points.length - 1) % 3 === 0) {
        for (let index = 1; index < points.length; index += 3)
            parts.push(
                `C ${pointAt(points[index] as GraphPoint)} ${pointAt(points[index + 1] as GraphPoint)} ${pointAt(points[index + 2] as GraphPoint)}`,
            )
        return parts.join(' ')
    }
    // Catmull-Rom through every point, as cubic curves.
    for (let index = 0; index < points.length - 1; index += 1) {
        const before = points[Math.max(0, index - 1)] as GraphPoint
        const from = points[index] as GraphPoint
        const to = points[index + 1] as GraphPoint
        const after = points[Math.min(points.length - 1, index + 2)] as GraphPoint
        const one = { x: from.x + (to.x - before.x) / 6, y: from.y + (to.y - before.y) / 6 }
        const two = { x: to.x - (after.x - from.x) / 6, y: to.y - (after.y - from.y) / 6 }
        parts.push(`C ${pointAt(one)} ${pointAt(two)} ${pointAt(to)}`)
    }
    return parts.join(' ')
}

/** The SVG path for a route with a given routing. `bend` is the radius of the bends of an orthogonal route. */
export function edgePath(points: readonly GraphPoint[], routing: GraphRouting = 'orthogonal', bend = EDGE_BEND): string {
    if (routing === 'splines') return splinePath(points)
    if (routing === 'polyline') return polylinePath(points)
    return routedPath(points, bend)
}

/**
 * A route between two placed nodes, for use before elk gives one. It leaves the far side of the source and
 * enters the near side of the target. For a polyline it is a straight line. For the other routings it has two
 * more points at the middle. They make a step in an orthogonal route and an S in a spline.
 */
export function roughRoute(
    source: { x: number; y: number; width: number; height: number },
    target: { x: number; y: number; width: number; height: number },
    direction: GraphDirection = 'right',
    routing: GraphRouting = 'orthogonal',
): GraphPoint[] {
    const down = direction === 'down'
    const start = down
        ? { x: source.x + source.width / 2, y: source.y + source.height }
        : { x: source.x + source.width, y: source.y + source.height / 2 }
    const end = down ? { x: target.x + target.width / 2, y: target.y } : { x: target.x, y: target.y + target.height / 2 }
    if (routing === 'polyline') return [start, end]
    if (down) {
        const middle = (start.y + end.y) / 2
        return [start, { x: start.x, y: middle }, { x: end.x, y: middle }, end]
    }
    const middle = (start.x + end.x) / 2
    return [start, { x: middle, y: start.y }, { x: middle, y: end.y }, end]
}

/** A point as a path writes it, to a tenth of a pixel. */
function pointAt(point: GraphPoint): string {
    return `${String(Math.round(point.x * 10) / 10)} ${String(Math.round(point.y * 10) / 10)}`
}

/** The middle of a route, by length. A label is there until elk gives its position. */
export function midpointOf(points: readonly GraphPoint[]): GraphPoint | undefined {
    if (points.length < 2) return points[0]
    const lengths = points.slice(1).map((point, index) => Math.hypot(point.x - (points[index]?.x ?? 0), point.y - (points[index]?.y ?? 0)))
    let left = lengths.reduce((sum, length) => sum + length, 0) / 2
    for (const [index, length] of lengths.entries()) {
        const from = points[index] as GraphPoint
        const to = points[index + 1] as GraphPoint
        if (left <= length) {
            const share = length === 0 ? 0 : left / length
            return { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share }
        }
        left -= length
    }
    return points[points.length - 1]
}

/** The space around a fitted graph, as a fraction of the canvas. */
export const FIT_PADDING = 0.12

/** `FIT_PADDING` as the share of the canvas that React Flow leaves on each side, which fits the drawing at the same zoom. */
export const FIT_PADDING_SIDE = `${(FIT_PADDING / (2 * (1 + FIT_PADDING))) * 100}%` as `${number}%`

/**
 * The maximum and minimum zoom of a fit. A fit never makes a graph larger than its own size, or smaller than
 * a size at which its words are legible.
 */
export const FIT_MAX_ZOOM = 1
export const FIT_MIN_ZOOM = 0.75

/** The minimum and maximum zoom that the user can set. */
export const MIN_ZOOM = 0.25
export const MAX_ZOOM = 2

/** The factor of one press of a zoom button. */
export const ZOOM_STEP = 1.4

/**
 * The time in milliseconds after one notch of the wheel of a filled canvas in which no other notch zooms.
 * Thus the many events of a trackpad make one step.
 */
export const GRAPH_WHEEL_STEP_MS = 160

/**
 * The distance from the edge of the canvas to the start of a graph that is too large at the minimum zoom of a
 * fit. It is in pixels.
 */
export const OVERFLOW_MARGIN = 24

/**
 * The background space above and below the drawing of a fitted frame together, and the minimum height of the
 * frame, in pixels.
 */
export const FITTED_GROUND = 40
export const FITTED_MIN_HEIGHT = 120

/** A zoom, limited to the two bounds of a fit. */
export function fittedZoom(zoom: number, minZoom: number = FIT_MIN_ZOOM): number {
    return Math.min(FIT_MAX_ZOOM, Math.max(minZoom, zoom))
}

/** The canvas width in pixels below which a flow runs top to bottom. Thus its later steps stay on the screen of a phone. */
export const NARROW_GRAPH = 560

/** The minimum zoom of a narrow canvas to make the width of a graph fit. The words are still legible at this zoom. */
export const NARROW_FIT_MIN_ZOOM = 0.6

/**
 * The minimum zoom of a fit on a canvas of this width. It is `minZoom`. On a narrow canvas with `narrowFit`,
 * it can be lower to fit the width of the drawing, but not below 0.6.
 */
export function fitFloor(canvasWidth: number, drawingWidth: number, minZoom: number = FIT_MIN_ZOOM, narrowFit = true): number {
    if (!narrowFit || canvasWidth >= NARROW_GRAPH) return minZoom
    const fitsAcross = drawingWidth > 0 ? (canvasWidth * (1 - 2 * FIT_PADDING)) / drawingWidth : minZoom
    return Math.min(minZoom, Math.max(NARROW_FIT_MIN_ZOOM, fitsAcross))
}

/**
 * The minimum zoom of a first fit. It is `fitFloor`, or a lower zoom down to `tallFit` when the drawing is
 * too high. The lower zoom applies only when the width of the drawing fits at the zoom that shows its full
 * height. If that zoom is below `tallFit`, the width must fit at `tallFit`.
 */
export function fitLeast(
    canvas: { width: number; height: number },
    drawing: { width: number; height: number },
    minZoom: number = FIT_MIN_ZOOM,
    narrowFit = true,
    tallFit: number = minZoom,
): number {
    const room = 1 - 2 * FIT_PADDING
    const least = fitFloor(canvas.width, drawing.width, minZoom, narrowFit)
    const fitsAcross = drawing.width > 0 ? (canvas.width * room) / drawing.width : least
    const fitsDown = drawing.height > 0 ? (canvas.height * room) / drawing.height : least
    if (tallFit >= least || fitsDown >= least) return least
    const tall = Math.max(tallFit, fitsDown)
    return fitsAcross >= tall ? tall : least
}

/** The zoom after one press of a zoom button. */
export function steppedZoom(zoom: number, way: 'in' | 'out'): number {
    return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, way === 'in' ? zoom * ZOOM_STEP : zoom / ZOOM_STEP))
}

/**
 * The factor by which one wheel event zooms, where the wheel zooms. A pinch gives many small deltas, and a
 * mouse wheel gives notches of approximately a hundred pixels. The limit for each event is 15% in or out.
 */
export function wheelZoomFactor(deltaY: number, deltaMode = 0): number {
    const pixels = deltaMode === 1 ? deltaY * 16 : deltaMode === 2 ? deltaY * 400 : deltaY
    return Math.min(1.15, Math.max(1 / 1.15, Math.exp(-pixels * 0.01)))
}

/** The box around a set of placed nodes. */
export function boundsOf(nodes: readonly { x: number; y: number; width: number; height: number }[]): {
    x: number
    y: number
    width: number
    height: number
} {
    if (nodes.length === 0) return { x: 0, y: 0, width: 0, height: 0 }
    const left = Math.min(...nodes.map((node) => node.x))
    const top = Math.min(...nodes.map((node) => node.y))
    const right = Math.max(...nodes.map((node) => node.x + node.width))
    const bottom = Math.max(...nodes.map((node) => node.y + node.height))
    return { x: left, y: top, width: right - left, height: bottom - top }
}

/**
 * The height of a fitted frame at its available width. It is the height of the drawing, with the bends of its
 * edges, at the zoom of a fit with the same minimum. The background space above and below is added, and does
 * not change with the height of the drawing.
 */
export function fittedHeight(
    drawing: { width: number; height: number },
    width: number,
    minZoom: number = FIT_MIN_ZOOM,
    narrowFit = true,
): number {
    if (drawing.width <= 0 || drawing.height <= 0 || width <= 0) return FITTED_MIN_HEIGHT
    const zoom = fittedZoom(width / (drawing.width * (1 + FIT_PADDING)), fitFloor(width, drawing.width, minZoom, narrowFit))
    return Math.max(FITTED_MIN_HEIGHT, Math.ceil(drawing.height * zoom + FITTED_GROUND))
}

/** A pan and a zoom, as React Flow stores them. */
export interface GraphView {
    x: number
    y: number
    zoom: number
}

/**
 * A fitted view in which the part that does not fit continues past the far edges. On an axis where the
 * drawing fits, it stays centered. On an axis where it does not fit, the start of the graph is at the margin.
 */
export function startOfOverflow(
    view: GraphView,
    bounds: { x: number; y: number; width: number; height: number },
    canvas: { width: number; height: number },
): GraphView {
    const place = (at: number, start: number, length: number, room: number) =>
        length * view.zoom <= room ? at : OVERFLOW_MARGIN - start * view.zoom
    return {
        x: place(view.x, bounds.x, bounds.width, canvas.width),
        y: place(view.y, bounds.y, bounds.height, canvas.height),
        zoom: view.zoom,
    }
}

'use client'

import '@xyflow/react/dist/base.css'

import {
    Background,
    BackgroundVariant,
    Panel,
    ReactFlow,
    useConnection,
    useReactFlow,
    useReactFlowStoreApi,
    useUpdateNodeInternals,
    useViewport,
    type Edge,
    type EdgeTypes,
    type Node,
    type NodeChangeset,
    type NodeTypes,
    type ReactFlowInstance,
    type Viewport,
    getViewportForBounds,
} from '@xyflow/react'
import { CircleAlert } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type DragEvent, type ReactNode } from 'react'

import { useIsMobile } from '@winterop-com/sokkel-ui/hooks/use-mobile'
import { PointMenu, type PointMenuItem } from '@winterop-com/sokkel-ui/PointMenu'
import { menuPoint } from '@winterop-com/sokkel-ui/PointMenu.shared'
import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { useWords } from '@winterop-com/sokkel-ui/lib/words'
import { GRAPH_DRAG_TYPE } from './blocks'
import {
    GraphBendContext,
    GraphControlsContext,
    GraphDirectionContext,
    GraphEditableContext,
    GraphEditingContext,
    useGraphDirection,
    type GraphControls,
} from './context'
import { GraphEdge } from './GraphEdge'
import { GraphNode } from './GraphNode'
import {
    bendOf,
    boundsOf,
    EDGE_BEND,
    FIT_MAX_ZOOM,
    FIT_MIN_ZOOM,
    FIT_PADDING_SIDE,
    FITTED_GROUND,
    fitLeast,
    fittedHeight,
    GRAPH_WHEEL_STEP_MS,
    MAX_ZOOM,
    MIN_ZOOM,
    startOfOverflow,
    steppedZoom,
    wheelZoomFactor,
    type GraphDirection,
    type GraphLayoutStyle,
    type GraphPoint,
} from './layout'
import type { GraphSizing } from './use-node-graph'
import { GraphViewButtons, type GraphViewWords } from './GraphViewButtons'
import { GRAPH_PART, answeredDrops, boxInView, edgeClickAlone, edgesWhileDragged, graphMenu, pickedNode } from './GraphCanvas.shared'

export {
    GRAPH_PART,
    GRAPH_WORDS,
    answeredDrops,
    boxInView,
    edgeClickAlone,
    edgesWhileDragged,
    fitDirection,
    graphMenu,
    pickedNode,
    wrapFor,
} from './GraphCanvas.shared'

export type { GraphBox, GraphControls } from './context'

/**
 * How a canvas fits in its place.
 *
 * - A `stage` fills its box, and the wheel zooms it.
 * - A `fitted` canvas is as tall as its drawing at the available width. The wheel scrolls the page past it.
 *   The wheel with ctrl or cmd zooms the canvas, and a pinch also does.
 * - A `filled` canvas fills its box on the background of the panel, with no dots. It is at least as tall as
 *   its drawing, up to a limit (`fillFloor`). Each notch of the wheel zooms one step at the pointer, and a
 *   pinch zooms smoothly. On a phone, one finger scrolls the page past the canvas.
 */
export type GraphFrame = 'stage' | 'fitted' | 'filled'

/** The words of a canvas. */
export interface GraphWords extends GraphViewWords {
    /** The accessible name of the canvas. */
    label: string
    /** The text of an empty canvas. */
    empty: string
    /** The instruction on a node for a person who uses the keyboard. */
    select: string
    /** The name of the add button at the output of a node, on an editor. */
    append: string
    /** The name of the add button at the middle of an edge, on an editor. */
    insert: string
}

/** The point where a gesture ended, on the screen and in the graph's own coordinates. */
export interface GraphPointer {
    clientX: number
    clientY: number
    x: number
    y: number
}

/** The menu that a canvas opens on a right click: its rows, and a line above them in the code face that names the target. */
export interface GraphMenu {
    head?: ReactNode
    items: readonly PointMenuItem[]
}

/** The menu for a right click on a canvas: only the rows, a menu with its head, or null for no menu. */
export type GraphMenuItems = GraphMenu | readonly PointMenuItem[] | null

/**
 * The menus that a canvas opens on a right click, or on the menu key with a chosen box. The canvas can be
 * editable or not. The canvas asks for the rows when it opens a menu, and shows them in a `PointMenu`.
 */
export interface GraphMenus {
    /**
     * Gives the rows in the menu of a box, such as Run from here or Remove. With null or no rows, the browser
     * shows its own menu.
     */
    nodeMenu?: (node: string, at: GraphPointer) => GraphMenuItems
    /**
     * Gives the rows in the menu of the background, such as Add a step here. With null or no rows, the
     * browser shows its own menu.
     */
    paneMenu?: (at: GraphPointer) => GraphMenuItems
}

/**
 * The handlers for the gestures of an editable canvas. The canvas itself changes nothing. The app owns the
 * graph, applies the changes that it accepts, and gives the result to the canvas.
 */
export interface GraphEditing {
    /** Called when the user draws an edge from the port of one node to the port of another node. */
    onConnect: (source: string, target: string) => void
    /** Called when the user deletes a chosen edge. */
    onDisconnect: (edge: string, source: string, target: string) => void
    /**
     * Called when the user deletes a chosen node. The edges of the node go with it, and the canvas does not
     * report them separately.
     */
    onRemove: (node: string) => void
    /** Called when the user drags a box and drops it at `position`, its top-left corner in the graph's coordinates. */
    onMove?: (node: string, position: { x: number; y: number }) => void
    /** Called on a right click on a box. */
    onNodeMenu?: (node: string, at: GraphPointer) => void
    /** Called on a right click on the background, for example to add a step at the pointer. */
    onPaneMenu?: (at: GraphPointer) => void
    /** Called when the user drops a connection from the output of a node on the empty background. */
    onDrop?: (source: string, at: GraphPointer) => void
    /**
     * Gives the reason to refuse an edge from `source` to `target`, or null to allow it. The canvas calls it
     * while the user draws a connection, and shows the reason beside the pointer.
     */
    canConnect?: (source: string, target: string) => string | null
    /** Called when the user drops a connection on a node that it cannot connect to, with the reason from `canConnect`. */
    onRefuse?: (source: string, target: string, reason: string) => void
    /**
     * Called on a press of the add button at the middle of an edge. With this handler, an edge shows the
     * button while it is hovered or chosen.
     */
    onInsert?: (edge: { id: string; source: string; target: string }, at: GraphPointer) => void
    /**
     * Called on a press of the add button at the output of a node. With this handler, a hovered or chosen
     * node shows the button.
     */
    onAppend?: (node: string, at: GraphPointer) => void
    /** Whether a node has the add button at its output. The default is that every node has it. */
    canAppend?: (node: string) => boolean
    /**
     * Called when the user drops an item from outside on the canvas. The drag must contain `GRAPH_DRAG_TYPE`
     * data, such as a block from a palette.
     */
    onDropItem?: (item: string, at: GraphPointer) => void
}

/** How long after a resize a new placement counts as the graph laid out anew for it. */
const RELAYOUT_AFTER_RESIZE_MS = 1000

/**
 * The props that all ready-made graph views have, other than their data. They are for the choice, the
 * direction, the frame, the routes of the edges and the space in the layout (`routing`, `spacing`). They also
 * limit the width of each node box, which comes from its words (`minNodeWidth`, `maxNodeWidth`).
 */
export interface GraphViewProps extends GraphLayoutStyle, GraphSizing, GraphMenus {
    /** The id of the chosen node, or null for none. */
    selected?: string | null
    /** Called with the id of the chosen node, or with null on a click on the background. */
    onSelect?: (id: string | null) => void
    /**
     * The direction of the graph at every width. Without it, the graph runs down when the canvas is narrower
     * than 560px, and right when it is wider.
     */
    direction?: GraphDirection
    frame?: GraphFrame
    /** The minimum zoom of a fit. The default is 0.75. */
    fitMinZoom?: number
    /**
     * With false, the fit of a narrow canvas stays at or above `fitMinZoom`. By default, it can go down to
     * 0.6 so that the width fits.
     */
    narrowFit?: boolean
    /**
     * The minimum zoom of a fit when the width of the drawing fits and only the height does not. With it, a
     * drawing that is a little too tall shows in full, and does not continue past the bottom. The default is
     * `fitMinZoom`.
     */
    tallFit?: number
    /** With false, hides the canvas's own zoom buttons, for controls that the app shows elsewhere through `onControls`. */
    controls?: boolean
    /** The maximum height that a `filled` frame reserves for its drawing. A shorter drawing reserves less. The default is 360. */
    fillFloor?: number
    /**
     * Cuts a graph that runs right into rows. Each row is as wide as the canvas permits at the minimum zoom
     * of a fit, so the graph does not go past the edges. `wrapWidth` also limits the width of a row.
     */
    wrapToCanvas?: boolean
    /**
     * Called with the controls of the view after the canvas is drawn, and with null when the canvas goes
     * away. The head of a section can then zoom and fit the view.
     */
    onControls?: (controls: GraphControls | null) => void
    /** With this, a double click or a double tap on a stage zooms in one step at that point. The default is off. */
    zoomOnDoubleClick?: boolean
    words?: Partial<GraphWords>
    className?: string
}

/** The node and edge kinds every canvas knows, whatever else it is handed. */
const NODE_TYPES: NodeTypes = { box: GraphNode }
const EDGE_TYPES: EdgeTypes = { graph: GraphEdge }
const EDGE_DEFAULTS = { type: 'graph', selectable: false, focusable: false }
const PRO_OPTIONS = { hideAttribution: true }
const DELETE_KEYS = ['Delete', 'Backspace']
const MULTI_KEYS = ['Shift', 'Meta', 'Control']
const CONNECTION_LINE = { stroke: 'var(--ring)', strokeWidth: 2, strokeDasharray: '5 4' }

/** React Flow's colors, pointed at the tokens. */
const THEME = {
    '--xy-background-color': 'var(--canvas)',
    '--xy-background-pattern-dots-color': 'var(--panel-dot)',
    '--xy-edge-stroke': 'color-mix(in oklab, var(--graph-edge) 70%, var(--muted-foreground))',
    '--xy-edge-stroke-selected': 'var(--foreground)',
    '--xy-node-border-radius': 'var(--radius-node)',
    '--xy-selection-background-color': 'color-mix(in oklab, var(--foreground) 8%, transparent)',
    '--xy-selection-border': '1px dashed var(--foreground)',
    '--xy-handle-background-color': 'transparent',
    '--xy-handle-border-color': 'transparent',
} as CSSProperties

/** React Flow takes its light or dark from the page rather than the system. */
const FLOW_STYLE: CSSProperties = { colorScheme: 'inherit' }

/** The height the zoom buttons take in a fitted frame, laid out in a row. */
const BUTTON_ROW = 36

/** The tallest a filled frame insists on for its drawing when not told; past it the drawing fits its box. */
const FILLED_FLOOR = 360

/** The id of the node under a point on the screen, if any. */
function nodeAt(clientX: number, clientY: number): string | null {
    const found = document.elementFromPoint(clientX, clientY)?.closest('.react-flow__node')
    return found?.getAttribute('data-id') ?? null
}

/**
 * Fit the graph within the fit's zoom bounds, then hang what does not fit off the far edges, start
 * first. `top` keeps that many pixels at the top clear, for a toolbar over the canvas. A `fitted`
 * frame, as tall as its drawing, keeps its fixed ground above and below rather than a share of
 * its height.
 */
async function fitGraph(
    flow: ReactFlowInstance,
    whole: { width: number; height: number },
    minZoom: number,
    narrowFit = true,
    tallFit = minZoom,
    top = 0,
    fitted = false,
): Promise<void> {
    const nodes = flow.getNodes()
    const canvas = { width: whole.width, height: whole.height - top }
    if (nodes.length === 0 || canvas.width <= 0 || canvas.height <= 0) return
    const drawing = drawingBounds(flow)
    // On a narrow canvas the width fits first, a little under the usual least zoom if it must; a
    // tall graph then reads down and scrolls rather than hanging off the side. A drawing only too
    // tall goes under the least zoom, to `tallFit`, to be seen whole.
    const least = fitLeast(canvas, drawing, minZoom, narrowFit, tallFit)
    const padding = fitted ? { x: FIT_PADDING_SIDE, y: `${FITTED_GROUND / 2}px` as const } : FIT_PADDING_SIDE
    const view = getViewportForBounds(drawing, canvas.width, canvas.height, least, FIT_MAX_ZOOM, padding)
    const placed = startOfOverflow(view, drawing, canvas)
    await flow.setViewport({ ...placed, y: placed.y + top }, { duration: 0 })
}

/** The bends of routed edges. */
function edgePoints(edges: readonly Edge[]): readonly GraphPoint[] {
    return edges.flatMap((edge) => ((edge.data as { points?: readonly GraphPoint[] } | undefined)?.points ?? []) as readonly GraphPoint[])
}

/** Where the nodes and the bends of their edges are drawn, so a fit keeps an edge that runs round the outside in view. */
function drawingBounds(flow: ReactFlowInstance): { x: number; y: number; width: number; height: number } {
    const nodes = flow.getNodesBounds(flow.getNodes())
    const points = edgePoints(flow.getEdges())
    return boundsOf([nodes, ...points.map((point) => ({ ...point, width: 0, height: 0 }))])
}

/** How long a box let go stays where it was dropped when the app does not move it, as when the app refuses the move. */
const DROP_WAIT = 1500

/** The words, kept as the same object while each says the same, so words written inline do not draw every node and edge again. */
function useKeptWords(words: Partial<GraphWords> | undefined): GraphWords {
    const given = useWords(GRAPH_PART, words)
    const [kept, setKept] = useState(given)
    const keys = Object.keys(given) as (keyof GraphWords)[]
    const same = keys.length === Object.keys(kept).length && keys.every((key) => given[key] === kept[key])
    if (!same) setKept(given)
    return same ? kept : given
}

/** The nodes' ids, places and sizes as one string, which is what a fit is redone on. */
function placementKey(nodes: readonly Node[]): string {
    return nodes
        .map(
            (node) =>
                `${node.id}@${String(node.position.x)},${String(node.position.y)}:${String(node.width ?? 0)}x${String(node.height ?? 0)}`,
        )
        .join('|')
}

export interface GraphCanvasProps<N extends Node = Node, E extends Edge = Edge> extends GraphMenus {
    nodes: N[]
    edges: E[]
    /** Node kinds in addition to `box`, the node box. */
    nodeTypes?: NodeTypes
    /** Edge kinds in addition to `graph`, the routed edge that is the default for every edge. */
    edgeTypes?: EdgeTypes
    direction?: GraphDirection
    frame?: GraphFrame
    settled?: boolean
    /** Called with the size of the canvas when it changes, so that a view can lay out its graph to fit. */
    onSize?: (size: { width: number; height: number }) => void
    /** The content below the words of an empty canvas, such as a button that adds the first step. */
    emptyAction?: ReactNode
    /** Called with the id of the chosen node, or with null on a click on the background. */
    onSelect?: (id: string | null) => void
    /** Called with all chosen nodes when the choice changes. With this handler, the user can choose more than one node. */
    onSelectedChange?: (ids: string[]) => void
    /**
     * Makes the canvas an editor: ports to connect, boxes to drag, and Delete to remove. Without it, the user
     * can only choose nodes.
     */
    editing?: GraphEditing
    /**
     * Lets the user drag the nodes on a canvas that is not an editor. An example is a live layout, which
     * moves the other nodes around the dragged one. Called when a drag starts, when it moves and when it
     * ends, with the top-left corner of the node in the graph's coordinates. The canvas itself moves nothing.
     */
    onNodeDrag?: (node: string, position: GraphPoint, phase: 'start' | 'move' | 'end') => void
    /** With false, hides the zoom buttons, for a toolbar that has them. */
    controls?: boolean
    /**
     * The app's own buttons after the zoom buttons, in the same group, such as `GraphControlButton`s. They
     * stay while the canvas is empty.
     */
    extraControls?: ReactNode
    /** A bar on top of the canvas at its top-left corner. In the bar, `useGraphControls` gives the controls of the view. */
    toolbar?: ReactNode
    /**
     * The minimum zoom of a fit. A graph that is too large at this zoom continues past the far edges. The
     * default is 0.75, so that the words of a box stay legible. Use a lower value for a view of small marks
     * that must show in full.
     */
    fitMinZoom?: number
    /**
     * With false, the fit of a narrow canvas stays at or above `fitMinZoom`. By default, it can go down to
     * 0.6 so that the width fits.
     */
    narrowFit?: boolean
    /** The minimum zoom of a fit when only the height of the drawing does not fit. The default is `fitMinZoom`. */
    tallFit?: number
    /** Called with the controls of the view after the canvas is drawn, and with null when the canvas goes away. */
    onControls?: (controls: GraphControls | null) => void
    /** The maximum height that a `filled` frame reserves for its drawing. A shorter drawing reserves less. The default is 360. */
    fillFloor?: number
    /**
     * A value that changes with the chosen layout (routing, spacing). When it changes, the view fits again,
     * also after the user moved it.
     */
    layoutKey?: string
    /** With this, a double click or a double tap on a stage zooms in one step at that point. The default is off. */
    zoomOnDoubleClick?: boolean
    words?: Partial<GraphWords>
    className?: string
    /** The content on top of the drawing. */
    children?: ReactNode
}

/**
 * The canvas for a graph: React Flow with the library's tokens, in either color scheme.
 *
 * The canvas fits the full graph when the nodes or the size of the canvas change, until the user pans or
 * zooms. The fit button starts this again. By default, the user can only choose nodes, and cannot drag,
 * connect or delete them. `editing` makes the canvas an editor. `onNodeDrag` lets the user drag a node, and a
 * drag stops the fit as a pan does.
 *
 * `settled` tells that the nodes are at their final positions. When this is so and the view has fitted them,
 * the frame has the attribute `data-graph-settled`. The frame also gets it when the user has moved the view.
 * A test waits for this attribute before it reads the position of a node.
 *
 * With `onSelectedChange`, the user can choose more than one node. Shift and a drag on the background draws a
 * box around nodes. A click with Shift, Cmd or Ctrl adds a node to the choice, or removes it.
 */
export function GraphCanvas<N extends Node = Node, E extends Edge = Edge>({
    nodes,
    edges,
    nodeTypes,
    edgeTypes,
    direction = 'right',
    frame = 'stage',
    settled = true,
    onSelect,
    onSelectedChange,
    editing,
    onNodeDrag,
    nodeMenu,
    paneMenu,
    controls = true,
    extraControls,
    toolbar,
    fitMinZoom = FIT_MIN_ZOOM,
    narrowFit = true,
    tallFit,
    onControls,
    fillFloor = FILLED_FLOOR,
    layoutKey = '',
    zoomOnDoubleClick = false,
    onSize,
    emptyAction,
    words,
    className,
    children,
}: GraphCanvasProps<N, E>) {
    const said = useKeptWords(words)
    const box = useRef<HTMLDivElement | null>(null)
    const [width, setWidth] = useState(0)
    const [bend, setBend] = useState(EDGE_BEND)
    // The edges' bends follow the theme's --radius, read again as the document's theme changes.
    useEffect(() => {
        const read = () => {
            const element = box.current
            if (element === null) return
            const given = getComputedStyle(element).getPropertyValue('--radius').trim()
            const radius =
                Number.parseFloat(given) *
                (given.endsWith('rem') ? Number.parseFloat(getComputedStyle(document.documentElement).fontSize) : 1)
            setBend(Number.isFinite(radius) ? bendOf(radius) : EDGE_BEND)
        }
        read()
        const watch = new MutationObserver(read)
        watch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class', 'style'] })
        return () => watch.disconnect()
    }, [])
    const [moved, setMoved] = useState(false)
    const [fittedFor, setFittedFor] = useState<string | null>(null)
    const gesture = useRef<Viewport | null>(null)
    const mobile = useIsMobile()
    const fitted = frame === 'fitted'
    const filled = frame === 'filled'
    // A fit keeps the toolbar's height clear at the top, so the bar never covers the first boxes.
    const [toolbarBox, setToolbarBox] = useState<HTMLDivElement | null>(null)
    const [toolbarRoom, setToolbarRoom] = useState(0)
    useEffect(() => {
        if (toolbarBox === null) {
            setToolbarRoom(0)
            return
        }
        const measure = () => setToolbarRoom(Math.ceil(toolbarBox.offsetTop + toolbarBox.offsetHeight))
        measure()
        const observer = new ResizeObserver(measure)
        observer.observe(toolbarBox)
        return () => observer.disconnect()
    }, [toolbarBox])
    // A new layout chosen fits the view again, even one the reader had moved.
    const laidOut = `${direction}|${layoutKey}`
    const [fitLayout, setFitLayout] = useState(laidOut)
    if (fitLayout !== laidOut) {
        setFitLayout(laidOut)
        setMoved(false)
    }
    const editable = editing !== undefined
    const [dragged, setDragged] = useState<Record<string, { x: number; y: number }>>({})
    // The boxes let go and not yet answered, with where `nodes` had each when it was let go.
    const waiting = useRef<Record<string, { x: number; y: number }>>({})
    const waitTimer = useRef<number | undefined>(undefined)
    const release = useCallback((ids: readonly string[]) => {
        if (ids.length === 0) return
        for (const id of ids) delete waiting.current[id]
        setDragged((held) => {
            const next = { ...held }
            for (const id of ids) delete next[id]
            return next
        })
    }, [])
    // A drop is answered when the app moves the box; until then it stands where it was let go.
    useEffect(() => release(answeredDrops(nodes, waiting.current)), [nodes, release])
    useEffect(() => () => window.clearTimeout(waitTimer.current), [])
    const [chosenEdge, setChosenEdge] = useState<string | null>(null)
    const [connecting, setConnecting] = useState(false)
    const [dropping, setDropping] = useState(false)
    const multiple = onSelectedChange !== undefined
    const [hoveredEdge, setHoveredEdge] = useState<string | null>(null)
    const leaving = useRef<number | undefined>(undefined)
    // The add button sits over the edge in another layer, so leaving the line for the button waits a moment before it hides.
    const hoverEdge = useCallback((edge: string | null) => {
        window.clearTimeout(leaving.current)
        if (edge !== null) setHoveredEdge(edge)
        else
            leaving.current = window.setTimeout(() => {
                if (box.current?.querySelector('[data-slot=graph-insert]:hover') == null) setHoveredEdge(null)
            }, 180)
    }, [])
    useEffect(() => () => window.clearTimeout(leaving.current), [])
    const editingContext = useMemo(
        () => (editing === undefined ? null : { editing, words: said, hovered: hoveredEdge, hover: hoverEdge }),
        [editing, said, hoveredEdge, hoverEdge],
    )
    const flowRef = useRef<ReactFlowInstance<N, E> | null>(null)
    const allNodeTypes = useMemo(() => ({ ...NODE_TYPES, ...nodeTypes }), [nodeTypes])
    const allEdgeTypes = useMemo(() => ({ ...EDGE_TYPES, ...edgeTypes }), [edgeTypes])

    // A box being dragged stands where the pointer has it until the app answers the drop.
    const drawn = useMemo(
        () =>
            Object.keys(dragged).length === 0
                ? nodes
                : nodes.map((node) => (dragged[node.id] === undefined ? node : { ...node, position: dragged[node.id] })),
        [nodes, dragged],
    )
    const lines = useMemo(() => {
        const following = Object.keys(dragged).length === 0 ? edges : edgesWhileDragged(edges, dragged)
        return !editable
            ? following
            : following.map((edge) => ({ ...edge, selectable: true, focusable: true, selected: edge.id === chosenEdge }))
    }, [edges, editable, chosenEdge, dragged])
    const key = placementKey(nodes)
    const empty = nodes.length === 0
    const pointer = (event: { clientX: number; clientY: number }): GraphPointer => {
        const at = flowRef.current?.screenToFlowPosition({ x: event.clientX, y: event.clientY }) ?? { x: 0, y: 0 }
        return { clientX: event.clientX, clientY: event.clientY, ...at }
    }
    // The menu open at a right click, with the point it opened at.
    const [menu, setMenu] = useState<{ x: number; y: number; menu: GraphMenu } | null>(null)
    const [lastMenu, setLastMenu] = useState<GraphMenu | null>(null)
    if (menu !== null && menu.menu !== lastMenu) setLastMenu(menu.menu)
    /** Opens a menu at a right click when it has rows, keeping the browser's own menu away; one from the menu key opens at the element. */
    const openMenu = (
        event: { clientX: number; clientY: number; currentTarget?: EventTarget | null; preventDefault: () => void },
        ask: (at: GraphPointer) => GraphMenuItems,
    ): boolean => {
        const point = menuPoint(event)
        const rows = graphMenu(ask(pointer({ clientX: point.x, clientY: point.y })))
        if (rows === null) return false
        event.preventDefault()
        setMenu({ ...point, menu: rows })
        return true
    }

    const reportSize = useRef(onSize)
    reportSize.current = onSize
    const reporting = onSize !== undefined
    useEffect(() => {
        const element = box.current
        if (element === null || !reporting) return
        const report = () => reportSize.current?.({ width: element.clientWidth, height: element.clientHeight })
        report()
        const observer = new ResizeObserver(report)
        observer.observe(element)
        return () => observer.disconnect()
    }, [reporting])

    useEffect(() => {
        const element = box.current
        if (element === null || (!fitted && !filled)) return
        const observer = new ResizeObserver(() => setWidth(element.clientWidth))
        observer.observe(element)
        return () => observer.disconnect()
    }, [fitted, filled])

    const drawing = boundsOf([
        ...nodes.map((node) => ({ ...node.position, width: node.width ?? 0, height: node.height ?? 0 })),
        ...edgePoints(edges).map((point) => ({ ...point, width: 0, height: 0 })),
    ])
    const fittedTall = width > 0 && !empty ? fittedHeight(drawing, width, fitMinZoom, narrowFit) : 0
    // A fitted frame keeps a row under the drawing for its buttons, when it draws them.
    const height = fitted ? (empty ? undefined : fittedTall + (controls ? BUTTON_ROW : 0)) : undefined
    // A filled frame is at least as tall as its drawing would be fitted, up to its floor.
    const floor = filled && !empty && width > 0 ? Math.min(fittedTall, fillFloor) : undefined
    const ground = fitted || filled

    const onNodesChange = (changeset: NodeChangeset<N>) => {
        const changes = changeset.toArray()
        if (editable) {
            const moves = changes.filter((change) => change.type === 'position' && change.position !== undefined)
            if (moves.length > 0)
                setDragged((held) => {
                    const next = { ...held }
                    for (const move of moves) if (move.type === 'position' && move.position !== undefined) next[move.id] = move.position
                    return next
                })
        }
        const chosen = changes.filter((change) => change.type === 'select')
        if (chosen.length === 0) return
        if (onSelectedChange !== undefined) {
            const now = new Set(nodes.filter((node) => node.selected === true).map((node) => node.id))
            const before = [...now].join('|')
            for (const change of chosen)
                if (change.type === 'select') {
                    if (change.selected) now.add(change.id)
                    else now.delete(change.id)
                }
            const ids = nodes.map((node) => node.id).filter((id) => now.has(id))
            if (ids.join('|') !== before) onSelectedChange(ids)
        }
        const picked = pickedNode(chosen)
        if (picked !== undefined) onSelect?.(picked)
    }

    // Asks the app, so a refusal is said while the connection is drawn rather than after it.
    const allowed = (source: string, target: string) => source !== target && (editing?.canConnect?.(source, target) ?? null) === null

    const carriesItem = (event: DragEvent) => editing?.onDropItem !== undefined && event.dataTransfer.types.includes(GRAPH_DRAG_TYPE)

    return (
        <GraphDirectionContext value={direction}>
            <GraphBendContext value={bend}>
                <GraphEditableContext value={editable}>
                    <GraphEditingContext value={editingContext}>
                        <div
                            ref={box}
                            data-graph-view=""
                            data-graph-frame={frame}
                            data-graph-editable={editable ? '' : undefined}
                            data-graph-connecting={connecting ? '' : undefined}
                            data-graph-dropping={dropping ? '' : undefined}
                            data-graph-settled={settled && (empty || moved || fittedFor === key) ? '' : undefined}
                            style={
                                {
                                    ...THEME,
                                    ...(ground ? { '--xy-background-color': 'transparent' } : {}),
                                    height,
                                    minHeight: floor,
                                } as CSSProperties
                            }
                            className={cn(
                                'group/graph relative w-full overflow-hidden',
                                fitted ? (empty ? 'h-30' : undefined) : filled ? 'h-full' : 'h-full min-h-0 rounded-surface bg-canvas',
                                'data-graph-dropping:outline-2 data-graph-dropping:-outline-offset-2 data-graph-dropping:outline-ring data-graph-dropping:outline-dashed',
                                className,
                            )}
                        >
                            <ReactFlow<N, E>
                                style={FLOW_STYLE}
                                nodes={drawn}
                                edges={lines}
                                onInit={(instance) => {
                                    flowRef.current = instance
                                }}
                                nodeTypes={allNodeTypes}
                                edgeTypes={allEdgeTypes}
                                defaultEdgeOptions={EDGE_DEFAULTS}
                                proOptions={PRO_OPTIONS}
                                aria-label={said.label}
                                ariaLabelConfig={{
                                    'node.a11yDescription.default': said.select,
                                    'node.a11yDescription.keyboardDisabled': said.select,
                                }}
                                className="bg-transparent"
                                minZoom={MIN_ZOOM}
                                maxZoom={MAX_ZOOM}
                                nodesDraggable={editable || onNodeDrag !== undefined}
                                nodesConnectable={editable}
                                edgesFocusable={editable}
                                elementsSelectable
                                selectNodesOnDrag={false}
                                deleteKeyCode={editable ? DELETE_KEYS : null}
                                connectionLineStyle={CONNECTION_LINE}
                                isValidConnection={(connection) => allowed(connection.source, connection.target)}
                                onEdgesChange={
                                    editable
                                        ? (changes) => {
                                              const chosen = changes.getByType('select')
                                              if (chosen.length > 0) setChosenEdge(chosen.find((change) => change.selected)?.id ?? null)
                                          }
                                        : undefined
                                }
                                onDelete={
                                    editable
                                        ? ({ nodes: removed, edges: cut }) => {
                                              const gone = new Set(removed.map((node) => node.id))
                                              for (const node of removed) editing.onRemove(node.id)
                                              for (const edge of cut)
                                                  if (!gone.has(edge.source) && !gone.has(edge.target))
                                                      editing.onDisconnect(edge.id, edge.source, edge.target)
                                              setChosenEdge(null)
                                          }
                                        : undefined
                                }
                                onEdgeClick={
                                    editable
                                        ? (event) => {
                                              if (!edgeClickAlone(event, multiple)) return
                                              onSelect?.(null)
                                              onSelectedChange?.([])
                                          }
                                        : undefined
                                }
                                onConnectStart={editable ? () => setConnecting(true) : undefined}
                                onEdgeMouseEnter={editable && editing.onInsert !== undefined ? (_, edge) => hoverEdge(edge.id) : undefined}
                                onEdgeMouseLeave={editable && editing.onInsert !== undefined ? () => hoverEdge(null) : undefined}
                                onConnect={editable ? (connection) => editing.onConnect(connection.source, connection.target) : undefined}
                                onConnectEnd={
                                    editable
                                        ? (event, state) => {
                                              setConnecting(false)
                                              const from = state.fromNode?.id
                                              if (state.isValid === true || from === undefined) return
                                              const at = 'changedTouches' in event ? event.changedTouches[0] : event
                                              if (at === undefined) return
                                              const outward = state.fromHandle?.type !== 'target'
                                              // Let go over a box rather than its port, the connection joins that box.
                                              const over = state.toNode?.id ?? nodeAt(at.clientX, at.clientY)
                                              if (over === null) {
                                                  if (outward) editing.onDrop?.(from, pointer(at))
                                                  return
                                              }
                                              if (over === from) return
                                              const [source, target] = outward ? [from, over] : [over, from]
                                              const reason = editing.canConnect?.(source, target) ?? null
                                              if (reason !== null) editing.onRefuse?.(source, target, reason)
                                              else if (state.toNode === null) editing.onConnect(source, target)
                                          }
                                        : undefined
                                }
                                onNodeDragStart={
                                    editable || onNodeDrag !== undefined
                                        ? (_, node, all) => {
                                              setMoved(true)
                                              for (const each of all.length > 0 ? all : [node]) delete waiting.current[each.id]
                                              if (!editable) onNodeDrag?.(node.id, node.position, 'start')
                                          }
                                        : undefined
                                }
                                onNodeDrag={
                                    !editable && onNodeDrag !== undefined
                                        ? (_, node) => onNodeDrag(node.id, node.position, 'move')
                                        : undefined
                                }
                                onNodeDragStop={
                                    !editable && onNodeDrag !== undefined
                                        ? (_, node) => onNodeDrag(node.id, node.position, 'end')
                                        : editable
                                          ? (_, node, moved) => {
                                                const all = moved.length > 0 ? moved : [node]
                                                const ids = all.map((each) => each.id)
                                                if (editing.onMove === undefined) {
                                                    release(ids)
                                                    return
                                                }
                                                for (const id of ids) {
                                                    const before = nodes.find((each) => each.id === id)?.position
                                                    if (before !== undefined) waiting.current[id] = before
                                                }
                                                for (const each of all) editing.onMove(each.id, each.position)
                                                window.clearTimeout(waitTimer.current)
                                                waitTimer.current = window.setTimeout(
                                                    () => release(Object.keys(waiting.current)),
                                                    DROP_WAIT,
                                                )
                                                // A node missing from `nodes` has no place to wait for.
                                                release(ids.filter((id) => waiting.current[id] === undefined))
                                            }
                                          : undefined
                                }
                                onNodeContextMenu={
                                    nodeMenu !== undefined || (editable && editing.onNodeMenu !== undefined)
                                        ? (event, node) => {
                                              if (nodeMenu !== undefined) openMenu(event, (at) => nodeMenu(node.id, at))
                                              if (!editable || editing.onNodeMenu === undefined) return
                                              event.preventDefault()
                                              editing.onNodeMenu(node.id, pointer(event))
                                          }
                                        : undefined
                                }
                                onPaneContextMenu={
                                    paneMenu !== undefined || (editable && editing.onPaneMenu !== undefined)
                                        ? (event) => {
                                              if (paneMenu !== undefined) openMenu(event, paneMenu)
                                              if (!editable || editing.onPaneMenu === undefined) return
                                              event.preventDefault()
                                              editing.onPaneMenu(pointer(event))
                                          }
                                        : undefined
                                }
                                selectionKeyCode={multiple ? 'Shift' : null}
                                multiSelectionKeyCode={multiple ? MULTI_KEYS : null}
                                onDragOver={
                                    editable
                                        ? (event) => {
                                              if (!carriesItem(event)) return
                                              event.preventDefault()
                                              event.dataTransfer.dropEffect = 'copy'
                                              setDropping(true)
                                          }
                                        : undefined
                                }
                                onDragLeave={
                                    editable
                                        ? (event) => {
                                              if (!event.currentTarget.contains(event.relatedTarget as globalThis.Node | null))
                                                  setDropping(false)
                                          }
                                        : undefined
                                }
                                onDrop={
                                    editable
                                        ? (event) => {
                                              setDropping(false)
                                              if (!carriesItem(event)) return
                                              event.preventDefault()
                                              const item = event.dataTransfer.getData(GRAPH_DRAG_TYPE)
                                              if (item !== '') editing.onDropItem?.(item, pointer(event))
                                          }
                                        : undefined
                                }
                                panOnDrag={!ground || !mobile}
                                zoomOnScroll={!ground}
                                preventScrolling={!fitted && !(filled && mobile)}
                                zoomOnPinch
                                zoomOnDoubleClick={zoomOnDoubleClick && !fitted}
                                onNodesChange={onNodesChange}
                                onPaneClick={() => {
                                    onSelect?.(null)
                                    onSelectedChange?.([])
                                }}
                                onMoveStart={(event, view) => {
                                    gesture.current = event === null ? null : view
                                }}
                                onMoveEnd={(event, view) => {
                                    const from = gesture.current
                                    gesture.current = null
                                    if (
                                        event !== null &&
                                        from !== null &&
                                        (from.x !== view.x || from.y !== view.y || from.zoom !== view.zoom)
                                    )
                                        setMoved(true)
                                }}
                            >
                                <FitToGraph
                                    placement={key}
                                    moved={moved}
                                    settled={settled}
                                    direction={direction}
                                    minZoom={fitMinZoom}
                                    narrowFit={narrowFit}
                                    tallFit={Math.min(tallFit ?? fitMinZoom, fitMinZoom)}
                                    top={fitted ? 0 : toolbarRoom}
                                    fitted={fitted}
                                    onFitted={(fittedKey) => setFittedFor(fittedKey)}
                                />
                                {fitted && <ModifierWheel onZoomed={() => setMoved(true)} />}
                                {filled && <StepWheel onZoomed={() => setMoved(true)} />}
                                {!ground && <Background variant={BackgroundVariant.Dots} gap={18} size={1} />}
                                <ViewControls
                                    empty={empty}
                                    onMoved={setMoved}
                                    minZoom={fitMinZoom}
                                    narrowFit={narrowFit}
                                    tallFit={Math.min(tallFit ?? fitMinZoom, fitMinZoom)}
                                    top={fitted ? 0 : toolbarRoom}
                                    fitted={fitted}
                                    onControls={onControls}
                                >
                                    {empty && (
                                        <div className="pointer-events-none absolute inset-0 z-5 flex flex-col items-center justify-center gap-3 px-6 text-center">
                                            <p className="text-sm text-muted-foreground">{said.empty}</p>
                                            {emptyAction !== undefined && <div className="pointer-events-auto">{emptyAction}</div>}
                                        </div>
                                    )}
                                    {controls && (
                                        <Panel position="bottom-right" className="m-2!">
                                            <GraphViewButtons orientation={fitted ? 'row' : 'column'} whenEmpty="hide" words={said}>
                                                {extraControls}
                                            </GraphViewButtons>
                                        </Panel>
                                    )}
                                    {toolbar !== undefined && (
                                        <Panel ref={setToolbarBox} position="top-left" className="m-2! max-w-[calc(100%-1rem)]">
                                            {toolbar}
                                        </Panel>
                                    )}
                                    {editing?.canConnect !== undefined && <ConnectionVerdict canConnect={editing.canConnect} />}
                                    {children}
                                </ViewControls>
                                {(nodeMenu !== undefined || paneMenu !== undefined) && (
                                    <PointMenu
                                        at={menu === null ? null : { x: menu.x, y: menu.y }}
                                        onOpenChange={() => setMenu(null)}
                                        head={(menu?.menu ?? lastMenu)?.head}
                                        items={(menu?.menu ?? lastMenu)?.items ?? []}
                                    />
                                )}
                            </ReactFlow>
                        </div>
                    </GraphEditingContext>
                </GraphEditableContext>
            </GraphBendContext>
        </GraphDirectionContext>
    )
}

/** What the zoom buttons and a toolbar's view buttons do, for everything drawn over the canvas. */
function ViewControls({
    empty,
    onMoved,
    minZoom,
    narrowFit,
    tallFit,
    top,
    fitted,
    onControls,
    children,
}: {
    empty: boolean
    onMoved: (moved: boolean) => void
    minZoom: number
    narrowFit: boolean
    tallFit: number
    top: number
    /** A frame as tall as its drawing, whose fit keeps a fixed ground above and below. */
    fitted: boolean
    onControls?: (controls: GraphControls | null) => void
    children: ReactNode
}) {
    const flow = useReactFlow()
    const { viewportStore: store } = useReactFlowStoreApi()
    const direction = useGraphDirection()
    const controls = useMemo<GraphControls>(() => {
        const step = (way: 'in' | 'out') => () => {
            onMoved(true)
            void flow.zoomTo(steppedZoom(flow.getZoom(), way), { duration: 120 })
        }
        return {
            zoomIn: step('in'),
            zoomOut: step('out'),
            fit: () => {
                onMoved(false)
                const { width, height } = store.getState()
                void fitGraph(flow, { width, height }, minZoom, narrowFit, tallFit, top, fitted)
            },
            empty,
            direction,
            nodeBox: (id) => {
                const node = flow.getInternalNode(id)
                if (node === undefined) return null
                const { x, y } = node.internals.positionAbsolute
                return { x, y, width: node.measured.width ?? node.width ?? 0, height: node.measured.height ?? node.height ?? 0 }
            },
            toGraph: (point) => flow.screenToFlowPosition({ x: point.clientX, y: point.clientY }),
        }
    }, [flow, store, onMoved, empty, direction, minZoom, narrowFit, tallFit, top, fitted])
    const report = useRef(onControls)
    report.current = onControls
    useEffect(() => {
        report.current?.(controls)
    }, [controls])
    useEffect(() => () => report.current?.(null), [])
    return <GraphControlsContext value={controls}>{children}</GraphControlsContext>
}

/** While a connection is drawn over a node it may not join, why not, beside the pointer. */
function ConnectionVerdict({ canConnect }: { canConnect: (source: string, target: string) => string | null }) {
    const connection = useConnection()
    const view = useViewport()
    if (!connection.inProgress || connection.toNode === null) return null
    const from = connection.fromNode.id
    const over = connection.toNode.id
    if (from === over) return null
    const outward = connection.fromHandle.type !== 'target'
    const reason = outward ? canConnect(from, over) : canConnect(over, from)
    if (reason === null) return null
    return (
        <div
            role="status"
            data-slot="graph-verdict"
            className="pointer-events-none absolute z-20 flex max-w-64 items-start gap-1.5 rounded-control border border-critical/60 bg-popover px-2 py-1.5 text-xs text-popover-foreground shadow-pop"
            style={{ left: connection.to.x * view.zoom + view.x + 14, top: connection.to.y * view.zoom + view.y + 14 }}
        >
            <CircleAlert className="mt-px size-3.5 shrink-0 text-critical-ink" aria-hidden />
            <span>{reason}</span>
        </div>
    )
}

/**
 * Keeps the whole graph in view until the reader moves it: fitted one frame after the nodes are
 * placed or the canvas is resized, and told back which placement it fitted.
 */
function FitToGraph({
    placement,
    moved,
    settled,
    direction,
    minZoom,
    narrowFit,
    tallFit,
    top,
    fitted,
    onFitted,
}: {
    placement: string
    /** The height kept clear at the top, under a toolbar. */
    top: number
    /** A frame as tall as its drawing, whose fit keeps a fixed ground above and below. */
    fitted: boolean
    moved: boolean
    settled: boolean
    direction: GraphDirection
    minZoom: number
    narrowFit: boolean
    tallFit: number
    onFitted: (placement: string) => void
}) {
    const flow = useReactFlow()
    const { viewportStore: store } = useReactFlowStoreApi()
    const updateInternals = useUpdateNodeInternals()
    const done = useRef(onFitted)
    useEffect(() => {
        done.current = onFitted
    }, [onFitted])

    // A box's handles move to other sides when the direction changes, and React Flow reads them only when told.
    const anchored = useRef(direction)
    useEffect(() => {
        if (anchored.current === direction) return
        anchored.current = direction
        const frame = requestAnimationFrame(() => updateInternals(flow.getNodes().map((node) => node.id)))
        return () => cancelAnimationFrame(frame)
    }, [direction, flow, updateInternals])

    // A view the reader moved keeps its zoom as the canvas is resized, and brings the chosen node back
    // into it: at once, and again once the graph is laid out anew for the new size.
    const resizedAt = useRef<number | undefined>(undefined)
    const showChosen = useCallback(() => {
        const chosen = flow.getNodes().find((node) => node.selected === true)
        if (chosen === undefined) return
        const { width, height } = store.getState()
        const box = { ...chosen.position, width: chosen.width ?? 0, height: chosen.height ?? 0 }
        const view = flow.getViewport()
        if (!boxInView(box, view, { width, height }))
            void flow.setCenter(box.x + box.width / 2, box.y + box.height / 2, { zoom: view.zoom, duration: 0 })
    }, [flow, store])
    useEffect(() => {
        if (!moved) return
        return store.subscribe((state, before) => {
            if (state.width === before.width && state.height === before.height) return
            resizedAt.current = Date.now()
            showChosen()
        })
    }, [store, moved, showChosen])
    useEffect(() => {
        const at = resizedAt.current
        if (!moved || placement === '' || at === undefined || Date.now() - at > RELAYOUT_AFTER_RESIZE_MS) return
        const frame = requestAnimationFrame(showChosen)
        return () => cancelAnimationFrame(frame)
    }, [moved, placement, showChosen])

    useEffect(() => {
        if (moved || placement === '') return
        let current = true
        const fit = () => {
            const { width, height } = store.getState()
            void fitGraph(flow, { width, height }, minZoom, narrowFit, tallFit, top, fitted).then(() => {
                if (current && settled) done.current(placement)
            })
        }
        const frame = requestAnimationFrame(fit)
        const unsubscribe = store.subscribe((state, before) => {
            if (state.width !== before.width || state.height !== before.height) fit()
        })
        return () => {
            current = false
            cancelAnimationFrame(frame)
            unsubscribe()
        }
    }, [flow, store, moved, placement, settled, minZoom, narrowFit, tallFit, top, fitted])

    return null
}

/**
 * On a filled canvas, each notch of the wheel zooms one button's step about the pointer, and a
 * pinch (a wheel with ctrl) or a wheel with cmd zooms smoothly.
 */
function StepWheel({ onZoomed }: { onZoomed: () => void }) {
    const flow = useReactFlow()
    const { optionsStore: store } = useReactFlowStoreApi()
    const zoomed = useRef(onZoomed)
    useEffect(() => {
        zoomed.current = onZoomed
    }, [onZoomed])
    useEffect(() => {
        const element = store.getState().domNode
        if (element === null) return
        let last = 0
        const onWheel = (event: WheelEvent) => {
            event.preventDefault()
            event.stopPropagation()
            const view = flow.getViewport()
            let zoom: number
            if (event.ctrlKey || event.metaKey) {
                zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, view.zoom * wheelZoomFactor(event.deltaY, event.deltaMode)))
            } else {
                if (event.deltaY === 0 || event.timeStamp - last < GRAPH_WHEEL_STEP_MS) return
                last = event.timeStamp
                zoom = steppedZoom(view.zoom, event.deltaY < 0 ? 'in' : 'out')
            }
            if (zoom === view.zoom) return
            const bounds = element.getBoundingClientRect()
            const at = { x: event.clientX - bounds.left, y: event.clientY - bounds.top }
            void flow.setViewport(
                { x: at.x - ((at.x - view.x) * zoom) / view.zoom, y: at.y - ((at.y - view.y) * zoom) / view.zoom, zoom },
                { duration: 0 },
            )
            zoomed.current()
        }
        element.addEventListener('wheel', onWheel, { capture: true, passive: false })
        return () => element.removeEventListener('wheel', onWheel, { capture: true })
    }, [flow, store])
    return null
}

/**
 * On a fitted canvas, a wheel with ctrl or cmd held zooms it about the pointer; a trackpad pinch
 * arrives as a wheel with ctrl. Every other wheel scrolls the page.
 */
function ModifierWheel({ onZoomed }: { onZoomed: () => void }) {
    const flow = useReactFlow()
    const { optionsStore: store } = useReactFlowStoreApi()
    const zoomed = useRef(onZoomed)
    useEffect(() => {
        zoomed.current = onZoomed
    }, [onZoomed])
    useEffect(() => {
        const element = store.getState().domNode
        if (element === null) return
        const onWheel = (event: WheelEvent) => {
            if (!event.ctrlKey && !event.metaKey) return
            event.preventDefault()
            event.stopPropagation()
            const view = flow.getViewport()
            const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, view.zoom * wheelZoomFactor(event.deltaY, event.deltaMode)))
            if (zoom === view.zoom) return
            const bounds = element.getBoundingClientRect()
            const at = { x: event.clientX - bounds.left, y: event.clientY - bounds.top }
            void flow.setViewport(
                { x: at.x - ((at.x - view.x) * zoom) / view.zoom, y: at.y - ((at.y - view.y) * zoom) / view.zoom, zoom },
                { duration: 0 },
            )
            zoomed.current()
        }
        element.addEventListener('wheel', onWheel, { capture: true, passive: false })
        return () => element.removeEventListener('wheel', onWheel, { capture: true })
    }, [flow, store])
    return null
}

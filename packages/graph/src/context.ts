'use client'

import { createContext, useContext } from 'react'

import type { GraphEditing, GraphWords } from './GraphCanvas'
import { EDGE_BEND, type GraphDirection, type GraphPoint } from './layout'

/** The direction the canvas a node stands on is laid out in. */
export const GraphDirectionContext = createContext<GraphDirection>('right')

/** Which way the graph a node stands on runs, which decides the sides its edges leave and arrive on. */
export function useGraphDirection(): GraphDirection {
    return useContext(GraphDirectionContext)
}

/** The radius in pixels the bends of a canvas's edges turn on, from the theme's `--radius`. */
export const GraphBendContext = createContext(EDGE_BEND)

/** The radius the bends of the canvas this is drawn on turn on. */
export function useGraphBend(): number {
    return useContext(GraphBendContext)
}

/** Whether the canvas a node stands on is editable, which shows its ports. */
export const GraphEditableContext = createContext(false)

/** What an editable canvas tells the nodes and edges on it. */
export interface GraphEditingState {
    editing: GraphEditing
    words: GraphWords
    /** The edge under the pointer, whose add button shows. */
    hovered: string | null
    /** The pointer came onto an edge or its add button, or left it (null). */
    hover: (edge: string | null) => void
}

/** The gestures of the editable canvas a node or edge stands on, or null on a view. */
export const GraphEditingContext = createContext<GraphEditingState | null>(null)

/** A box in the graph's own pixels: its top-left corner and its size. */
export interface GraphBox {
    x: number
    y: number
    width: number
    height: number
}

/**
 * The controls of a canvas's view, for a toolbar of the app. They do the same as the zoom buttons. They also
 * give the positions on the canvas, so that the app can put its own items there.
 */
export interface GraphControls {
    zoomIn: () => void
    zoomOut: () => void
    /** Fits the full graph, and fits it again when it changes. */
    fit: () => void
    /** Whether the canvas has nothing to zoom or fit. */
    empty: boolean
    /** The direction of the graph. With it, the app can put a new box on the side where the edges leave the box before it. */
    direction: GraphDirection
    /** Gives the box of a node as drawn, in the graph's pixels, or null for a node that is not on the canvas. */
    nodeBox: (id: string) => GraphBox | null
    /** Changes a point on the screen, such as that of the pointer, into a point in the graph's coordinates. */
    toGraph: (point: { clientX: number; clientY: number }) => GraphPoint
}

export const GraphControlsContext = createContext<GraphControls | null>(null)

/** The view controls of the canvas this is drawn over, or null outside one. */
export function useGraphControls(): GraphControls | null {
    return useContext(GraphControlsContext)
}

import type { WordsPart } from '@winterop-com/sokkel-ui/lib/words'
import type { GraphViewWords } from './GraphViewButtons'

export const GRAPH_VIEW_WORDS: GraphViewWords = {
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    fit: 'Fit the graph',
}

/** Where a catalog holds a graph's view buttons' words. */
export const GRAPH_VIEW_PART: WordsPart<GraphViewWords> = { id: 'graphView', words: GRAPH_VIEW_WORDS }

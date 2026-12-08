import { writeCount } from '@winterop-com/sokkel-ui/lib/numbers'
import type { WordsPart, WordMessages } from '@winterop-com/sokkel-ui/lib/words'
import type { GraphToolbarWords } from './GraphToolbar'

export const GRAPH_TOOLBAR_WORDS: GraphToolbarWords = {
    label: 'Graph tools',
    undo: 'Undo',
    redo: 'Redo',
    layout: 'Tidy up the layout',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    fit: 'Fit the graph',
    issues: (count) => `${writeCount(count)} to fix`,
    clean: 'No problems',
}

/** Where a catalog holds a graph toolbar's words, and the arguments its phrases name. */
export const GRAPH_TOOLBAR_PART: WordsPart<GraphToolbarWords> = {
    id: 'graphToolbar',
    words: GRAPH_TOOLBAR_WORDS,
    args: { issues: 'count' },
}

/** A graph toolbar's phrases as ICU messages in English, for the catalog. */
export const GRAPH_TOOLBAR_MESSAGES: WordMessages<GraphToolbarWords> = { issues: '{count} to fix' }

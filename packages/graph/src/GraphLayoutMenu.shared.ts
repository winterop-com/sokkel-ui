import type { WordsPart } from '@winterop-com/sokkel-ui/lib/words'
import type { GraphLayoutMenuWords } from './GraphLayoutMenu'

export const GRAPH_LAYOUT_MENU_WORDS: GraphLayoutMenuWords = {
    label: 'Layout',
    direction: 'Direction',
    right: 'Left to right',
    down: 'Top to bottom',
    routing: 'Edges',
    orthogonal: 'Right angles',
    polyline: 'Straight',
    splines: 'Curves',
    spacing: 'Spacing',
    compact: 'Compact',
    normal: 'Normal',
    roomy: 'Roomy',
}

/** Where a catalog holds a graph layout menu's words. */
export const GRAPH_LAYOUT_MENU_PART: WordsPart<GraphLayoutMenuWords> = { id: 'graphLayoutMenu', words: GRAPH_LAYOUT_MENU_WORDS }

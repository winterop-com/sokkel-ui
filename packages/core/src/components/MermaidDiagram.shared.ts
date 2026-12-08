import type { WordsPart } from '../lib/words'
import type { MermaidDiagramWords } from './MermaidDiagram'

/**
 * The look a diagram is drawn in, from the root's class, its theme and its inline style: only the
 * style's custom properties (`--*`) count, so a scroll lock writing `overflow` or a padding there
 * leaves it alone.
 */
export function lookKey(className: string, theme: string | null, style: string | null): string {
    const tokens = (style ?? '')
        .split(';')
        .map((declaration) => declaration.trim())
        .filter((declaration) => declaration.startsWith('--'))
        .join(';')
    return `${className}|${theme ?? ''}|${tokens}`
}

export const MERMAID_DIAGRAM_WORDS: MermaidDiagramWords = {
    source: 'Source',
    diagram: 'Diagram',
    failed: 'This diagram does not parse; its source is shown.',
    expand: 'Expand',
    close: 'Close',
    away: 'Shown in a window.',
    copy: 'Copy',
    copied: 'Copied',
}

/** Where a catalog holds a diagram's words. */
export const MERMAID_DIAGRAM_PART: WordsPart<MermaidDiagramWords> = { id: 'mermaidDiagram', words: MERMAID_DIAGRAM_WORDS }

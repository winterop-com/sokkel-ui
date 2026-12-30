import type { WordsPart } from '../lib/words'
import type { MermaidDiagramWords } from './MermaidDiagram'

/**
 * The key for the look of a diagram, from the root's class, its theme and its inline style. Only
 * the custom properties (`--*`) of the style count. Thus a scroll lock that writes `overflow` or a
 * padding there does not change it.
 */
export function lookKey(className: string, theme: string | null, style: string | null): string {
    const tokens = (style ?? '')
        .split(';')
        .map((declaration) => declaration.trim())
        .filter((declaration) => declaration.startsWith('--'))
        .join(';')
    return `${className}|${theme ?? ''}|${tokens}`
}

/** The picture named `name`, unless its source names it (`accTitle`): a picture must have a name. */
export function namedSvg(svg: string, name: string): string {
    if (/^<svg[^>]*\saria-label(ledby)?=/.test(svg)) return svg
    const safe = name.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;')
    return svg.replace(/^<svg/, () => `<svg aria-label="${safe}"`)
}

export const MERMAID_DIAGRAM_WORDS: MermaidDiagramWords = {
    source: 'Source',
    diagram: 'Diagram',
    failed: 'This diagram does not parse. Its source is shown.',
    expand: 'Expand',
    close: 'Close',
    away: 'Shown in a window.',
    copy: 'Copy',
    copied: 'Copied',
}

/** Where a catalog holds a diagram's words. */
export const MERMAID_DIAGRAM_PART: WordsPart<MermaidDiagramWords> = { id: 'mermaidDiagram', words: MERMAID_DIAGRAM_WORDS }

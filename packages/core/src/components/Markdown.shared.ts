import type { MathEngine } from './markdown-view'

export { headingId, loadHtml, MARKDOWN_WORDS, markdownHeadings, markdownSection } from './markdown-view.shared'
export { splitFrontmatter } from '../lib/markdown-parse'

let engine: Promise<MathEngine> | undefined

let ready: MathEngine | undefined

/**
 * Loads the math engine `Markdown` draws formulas with, once, and resolves when it is ready. Markdown
 * calls it itself the first time a message holds math; an app that knows formulas are coming can call
 * it ahead, so the first one draws at once.
 */
export function loadMath(): Promise<void> {
    engine ??= import('../lib/katex').then(
        (module) => {
            ready = module
            return module
        },
        (error: unknown) => {
            engine = undefined
            throw error
        },
    )
    return engine.then(() => undefined)
}

/** The math engine, once it has loaded. */
export function loadedMath(): MathEngine | undefined {
    return ready
}

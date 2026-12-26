import type { MathEngine } from './markdown-view'

export { headingId, loadHtml, MARKDOWN_WORDS, markdownHeadings, markdownSection } from './markdown-view.shared'
export { splitFrontmatter } from '../lib/markdown-parse'

let engine: Promise<MathEngine> | undefined

let ready: MathEngine | undefined

/**
 * Loads the math engine that `Markdown` draws formulas with, once, and resolves when it is ready.
 * Markdown calls it itself the first time that a message has math. If an app knows that formulas
 * are coming, it can call this first, so that the first formula shows immediately.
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

/** The math engine, after it has loaded. */
export function loadedMath(): MathEngine | undefined {
    return ready
}

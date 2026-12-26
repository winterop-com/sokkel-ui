import { memo } from 'react'

import { MarkdownView, type MarkdownProps } from './markdown-view'

export { loadHtml, MARKDOWN_WORDS, markdownHeadings, markdownSection } from './markdown-view.shared'
export { splitFrontmatter } from '../lib/markdown-parse'
export type { MarkdownNode, MarkdownTree } from './markdown-view'

export type PlainMarkdownProps = Omit<MarkdownProps, 'math'>

/**
 * `Markdown` without its two engines. It draws all the same content (code, callouts, tables, parts,
 * links, tags, anchors), but math stays text and a `mermaid` fence shows as code. It imports
 * neither KaTeX nor Mermaid. Thus an app that renders only this component does not have them in its
 * build, and also not cytoscape or elk. They are not there as chunks that it never fetches. Where
 * there are formulas or diagrams, use `Markdown`.
 *
 * Use it for text that other people wrote, such as a description from a server. `images={false}`
 * fetches no image, and `linkSchemes={['https', 'mailto']}` keeps only those links live.
 * `headingOffset` moves the text's headings under those of the page, and `inline` draws one line of
 * help. Raw HTML shows as typed unless `allowHtml` is set, and its reader loads only then.
 */
export const PlainMarkdown = memo(function PlainMarkdown(props: PlainMarkdownProps) {
    return <MarkdownView {...props} math={false} />
})

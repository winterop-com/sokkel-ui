/**
 * Reads a markdown text into the tree that `Markdown` draws. It is for a server or an app that reads a
 * text one time, and then draws or reads it many times. On the web, give the tree to `tree` of
 * `Markdown`. Any other renderer that reads the same tree can also use it. The module does not use React
 * or the DOM.
 *
 * The tree is mdast (CommonMark, GitHub-flavored markdown and math) with nodes for linked notes: `yaml`
 * (the frontmatter, with its `properties`), `callout` and `calloutTitle`, `wikiLink`, `embed`, `tag`,
 * `highlight` and `part`. HTML comments are left out. The `markdown/` folder of sokkel-design holds the
 * schema, and the texts that every reader of the tree must read in the same way.
 */

import remarkMath from 'remark-math'
import { parse } from 'yaml'

import { parseTree, type MarkdownNode, type MarkdownTree } from './markdown-parse'

export { splitFrontmatter } from './markdown-parse'
export type { CalloutKind, MarkdownNode, MarkdownTree } from './markdown-parse'

/** The options of `parseMarkdown`. The syntax options are on by default. */
export interface ParseMarkdownOptions {
    /** LaTeX math as `math` and `inlineMath`. When it is off, every `$` is a dollar. */
    math?: boolean
    /** `[[links]]` and `![[embeds]]`. */
    wikiLinks?: boolean
    /** `#tags`, with `wikiLinks`. */
    tags?: boolean
    /**
     * A frontmatter block at the top as a `yaml` node. When it is off, the block is read as markdown: a
     * rule and a heading.
     */
    frontmatter?: boolean
    /** The word at the start of the marker for a part. The default is `part`, for `<!-- part:ID -->`. */
    partMarker?: string
    /**
     * Keeps the place of each node in the text (`position`). Off by default. The nodes for notes (a
     * link, embed, tag or highlight) also have the place of their own text. The words that a link or
     * embed shows have no place.
     */
    positions?: boolean
}

/** A value as JSON has it, so a tree crosses a wire unchanged. */
function asJson(value: unknown): unknown {
    return JSON.parse(JSON.stringify(value)) as unknown
}

/**
 * Reads a markdown text into its tree. It also reads the YAML of the frontmatter. A mapping becomes the
 * `properties` of the `yaml` node, as JSON values. YAML that cannot be read, or is not a mapping, gives
 * no `properties`.
 */
export function parseMarkdown(text: string, options: ParseMarkdownOptions = {}): MarkdownTree {
    const math = options.math ?? true
    const wikiLinks = options.wikiLinks ?? true
    const tree = parseTree(text, {
        math: math ? remarkMath : undefined,
        normalizeMath: math,
        frontmatter: options.frontmatter ?? true,
        wikiLinks,
        tags: wikiLinks && (options.tags ?? true),
        partMarker: options.partMarker ?? 'part',
        positions: options.positions ?? false,
    })
    const yaml = tree.children[0]
    if (yaml?.type === 'yaml') {
        try {
            // A key written twice keeps its last value rather than losing every property.
            const read = parse(yaml.value ?? '', { uniqueKeys: false }) as unknown
            if (read !== null && typeof read === 'object' && !Array.isArray(read)) yaml.properties = asJson(read)
        } catch {
            // YAML that does not read leaves the node without properties.
        }
    }
    return tree
}

/** The frontmatter of a tree: its YAML as written, and its properties when the YAML can be read. */
export function frontmatterOf(tree: MarkdownTree): { yaml: string; properties?: Record<string, unknown> } | undefined {
    const first: MarkdownNode | undefined = tree.children[0]
    if (first?.type !== 'yaml') return undefined
    const properties = first.properties as Record<string, unknown> | undefined
    return { yaml: first.value ?? '', ...(properties === undefined ? {} : { properties }) }
}

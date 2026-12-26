'use client'

import { memo, useEffect, useState } from 'react'

import { MarkdownView, type MarkdownProps, type MathEngine } from './markdown-view'
import { MermaidDiagram } from './MermaidDiagram'
import { loadMath, loadedMath } from './Markdown.shared'

export { loadMath, headingId, loadHtml, MARKDOWN_WORDS, markdownHeadings, markdownSection, splitFrontmatter } from './Markdown.shared'

export type {
    CalloutKind,
    MarkdownFrontmatter,
    MarkdownInlineCode,
    MarkdownHeading,
    MarkdownLinks,
    MarkdownMentions,
    MarkdownParts,
    MarkdownProps,
    MarkdownTree,
    MarkdownNode,
    MarkdownUrlResolver,
    MarkdownUrlUse,
    MarkdownWords,
} from './markdown-view'

/** The math engine once a message has needed it, loaded on the first such message and shared by the rest. */
function useMathEngine(needed: boolean): MathEngine | undefined {
    const [loaded, setLoaded] = useState<MathEngine | undefined>(loadedMath())
    useEffect(() => {
        if (!needed || loaded !== undefined) return
        let live = true
        loadMath().then(
            () => {
                if (live) setLoaded(loadedMath())
            },
            () => undefined,
        )
        return () => {
            live = false
        }
    }, [needed, loaded])
    return loaded
}

/**
 * GitHub-flavored markdown, such as a text from an assistant or a description. Fenced code has
 * highlighting and a copy button, and mermaid fences show as diagrams. Links open in a new tab. A
 * quote whose first line is `[!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]` or `[!CAUTION]` shows
 * as a callout. While `streaming`, a mermaid fence shows its source until the message is complete.
 *
 * Raw HTML is escaped and shows as typed unless `allowHtml` is set. With `allowHtml`, it is read
 * and sanitized, and rehype-raw and rehype-sanitize load the first time that a text permits it.
 *
 * `math` (on by default) draws LaTeX with KaTeX: `$…$` and `\(…\)` inline, and `$$…$$`, `\[…\]` and
 * a `math` fence on their own lines. KaTeX and its stylesheet load the first time that a message
 * has math. A formula that KaTeX cannot read shows its source in the error color.
 *
 * A single `$` is math only by the rule of Pandoc, on one line. The opening one has a non-space
 * after it, and the closing one has a non-space before it and no digit after it. Thus "costs $5 and
 * $10" stays prices. Turn `math` off where every `$` is a dollar.
 *
 * `anchors` gives each heading the id that `headingId` makes from its text, so that a table of
 * contents can link to it. `markdownHeadings` lists the same ids from the source.
 *
 * `parts` puts an app's own parts in the text and does not split it. Thus the headings, the anchors
 * and the flow are those of one document. The text marks the place of each part with an HTML
 * comment, `<!-- part:ID -->`, with letters, digits, `-`, `_`, `.` and `:` in the ID. `parts[ID]`,
 * or `parts(ID)` when it is a function, shows there. `partMarker` changes the word before the
 * colon, for texts that use a different one, such as `<!-- snippet:ID -->`.
 *
 * A part is a block when its marker is on its own line between blank lines, and inline when the
 * marker is in a sentence. The marker works with `allowHtml` off, and a reader of the text does not
 * see it. A marker whose ID is not in `parts` draws nothing.
 *
 * Shiki highlights the fences in the `code-*` tokens. It knows the common languages, `jq`, `ansi`
 * output, and all languages that an app adds with `registerLanguage` from `lib/highlighter`.
 *
 * `inlineCode` sets how code inside a sentence looks. `caret` marks the place of the next words of
 * a streaming answer.
 *
 * `links` draws the links of linked notes. `[[Note]]` is a link to the note with that name,
 * `[[Note|words]]` shows the words, and `[[Note#Heading]]` also names the heading. `onOpen` follows
 * each of them. A link to a note that does not exist, by `exists`, is faint. `label` gives the
 * words of a link that has none of its own, such as a note's title for its path.
 *
 * With `onTag`, each `#tag` is a chip that follows the tag. Neither links nor tags are read in
 * code. `wikiLinksIn` and `tagsIn` in `lib/wiki-links` read the same links and tags from the text,
 * for backlinks and a list of tags.
 *
 * `mentions` shows each `@handle` of the people in its list as a chip with the primary tint. A chip
 * that names the reader (`me`) has the warning tint. With `onOpen`, the chip is a button that
 * follows the person. In code, links and math, a handle stays text. `mentionsIn` in `lib/mentions`
 * reads the same mentions.
 *
 * `onLink` keeps in the page the links that the app handles, such as the times in a podcast's show
 * notes, which move the player. A press with a modifier key, or on a link that the app does not
 * handle, opens a new tab.
 *
 * `live={false}` shows every link as its words, and a `[[link]]` as the words that it shows. Use it
 * for a text inside an element that a person presses as one piece. `highlight` marks where the text
 * has some words, like the matches of a search. An example of both is a backlink's line in the row
 * that opens its note.
 *
 * For text that other people wrote, `images={false}` shows each image as its alt text and address,
 * so that the browser fetches nothing. `linkSchemes` lists the schemes that a live link can have,
 * with `relative` for a path, a query or a fragment. All other links show as their words, with no
 * anchor. An address that starts with `//` leaves the app on the page's scheme, so it is live only
 * without a list. A `javascript:`, `vbscript:` or `data:` link never is.
 *
 * `headingOffset` moves headings down, so that `#` in a text under the page's own headings does not
 * make a second h1. `inline` draws only the content of paragraphs, for one line of help, and shows
 * each block as its text. A table whose header cells are all empty, such as a key/value table
 * written `| | |`, shows without the header.
 *
 * Linked notes are read in the format of their vaults:
 * - A YAML frontmatter block at the top is omitted. `frontmatter="show"` shows it as YAML code
 *   above the text, and `splitFrontmatter` gives it to the app to read.
 * - An HTML comment never shows, with or without HTML permitted. A `%% comment %%` is also hidden.
 * - A title can come after a callout's marker (`> [!warning] Before a rerun`). A `-` or `+` there
 *   folds the callout closed or open under its title.
 * - Notes also use other markers: `info`, `todo`, `success`, `question`, `danger`, `bug` and
 *   similar ones. They show as the nearest of the five kinds, with the marker's own word as the
 *   title. An unknown marker makes a plain quote.
 * - `==words==` shows as highlighted text.
 * - With `links`, `![[Note]]` embeds a note, which `links.embed` draws or which shows as a link in
 *   a frame. `![[chart.png|300]]` draws an image 300 wide, and `![[file.pdf]]` links to the file.
 * - `resolveUrl` first changes the address of each image and link, such as a relative path to an
 *   address on the app's own server.
 * - Inline footnotes `^[...]` and block ids `^id` are not read, and thus show as typed. A single
 *   line break stays a space, as in CommonMark.
 *
 * `line` opens the text at a line of its source, for example from a check that names
 * `notes/x.md:174`. After the text is drawn, the innermost block that contains the line, or the
 * first block after it, scrolls into view. It has a mark for a moment and gets the focus. A `tree`
 * has the lines in the `position` of its nodes (`parseMarkdown(text, { positions: true })`, or a
 * server's own). Each block with known lines has them as `data-line` and `data-line-end`, for an
 * app that scrolls by itself.
 *
 * `measure` limits the prose to a reading measure in a wide pane, while tables and code keep the
 * full width.
 */
export const Markdown = memo(function Markdown(props: MarkdownProps) {
    return <MarkdownView {...props} useMath={useMathEngine} Diagram={MermaidDiagram} />
})

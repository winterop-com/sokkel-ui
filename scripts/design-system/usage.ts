/**
 * What each color token is for, as the design system's usage notes say it. `text` names the grounds a
 * color is read on as text and `mark` the grounds it is seen on as a mark (an edge, a ring, a dot);
 * the producer checks each pair in both schemes, 4.5:1 for text and 3:1 for a mark, and stops on one
 * that misses, so no note claims a pair the tokens do not hold.
 */
export interface ColorUsage {
    usage: string
    text?: readonly string[]
    mark?: readonly string[]
}

const PAGE = ['background', 'card']

const EXACT: Record<string, ColorUsage> = {
    background: { usage: "The page's ground, under every screen." },
    foreground: { usage: 'Body text and titles.', text: ['background', 'card', 'popover', 'muted', 'secondary'] },
    card: { usage: 'The ground of a card, a boxed section, a table and a panel.' },
    'card-foreground': { usage: 'Text on a card.', text: ['card'] },
    popover: { usage: "The ground of a popup: a select's list, a menu, a popover." },
    'popover-foreground': { usage: 'Text in a popup.', text: ['popover'] },
    primary: {
        usage: "The one accent: the primary button's fill, the chosen place, a checked box, a progress bar. Spend it where the app acts, once a view for the main action.",
        mark: PAGE,
    },
    'primary-foreground': { usage: 'Text and icons on a primary fill.', text: ['primary', 'primary-hover'] },
    'primary-hover': { usage: "The primary button's fill under the pointer, paired with primary-foreground." },
    'primary-ink': { usage: "The accent as words: a link, a chosen tab's label.", text: PAGE },
    secondary: { usage: "The secondary button's fill and a secondary badge." },
    'secondary-foreground': { usage: 'Text on a secondary fill.', text: ['secondary'] },
    muted: { usage: 'A quiet fill: a track, a skeleton, a code chip, the ground of a segmented control.' },
    'muted-foreground': {
        usage: 'Quiet words a reader needs: a second line, a hint, a count, a column of secondary values.',
        text: ['background', 'card', 'popover'],
    },
    faint: { usage: 'What is seen but not read: a neutral dot, a chevron, an inactive piece, a neutral chip wash. Never for words.' },
    accent: { usage: 'The highlighted row of a list of choices (a select, a menu, the palette) and a hovered nav entry.' },
    'accent-foreground': { usage: 'The icon, label and quiet words on an accent row.', text: ['accent'] },
    destructive: { usage: 'A destructive button and badge: the delete that cannot be undone.' },
    border: { usage: 'Hairlines: between rows, around a card, inside a table.' },
    'border-strong': { usage: "The edge of a popup and of a dialog from md up, and the rule under a section's or a table's head." },
    input: { usage: "A field's edge at rest." },
    field: { usage: 'The ground inside a text field, a select and a text area.' },
    ring: {
        usage: 'The keyboard focus ring: an outline focus-ring-width wide, focus-ring-offset outside the part.',
        mark: ['background', 'card'],
    },
    good: { usage: 'The good tone as a mark: a dot, a chip wash, a banner edge. Its words take good-ink.' },
    critical: { usage: 'The critical tone as a mark and a critical button fill. Its words take critical-ink.' },
    'critical-foreground': { usage: 'Text on a critical fill.', text: ['critical'] },
    'critical-hover': { usage: "A critical button's fill under the pointer, paired with critical-foreground." },
    warning: { usage: 'The warning tone as a mark: a dot, a chip wash, a banner edge. Its words take warning-ink.' },
    info: { usage: 'The info tone as a mark: a dot, a chip wash, a banner edge. Its words take info-ink.' },
    'critical-ink': { usage: 'The critical tone as words: a banner, a callout, a chip, a refused value.', text: PAGE },
    'good-ink': { usage: 'The good tone as words: a banner, a callout, a chip, a rise for the better.', text: PAGE },
    'info-ink': { usage: 'The info tone as words: a banner, a callout, a chip.', text: PAGE },
    'warning-ink': { usage: 'The warning tone as words: a banner, a callout, a chip.', text: PAGE },
    'on-fill': { usage: 'Text and icons on a solid status or kind fill, such as a filled line badge.' },
    'graph-edge': { usage: "The lines between a graph's nodes." },
    'map-selection': { usage: "A map's chosen feature." },
    'map-highlight': { usage: "A map's highlighted feature." },
    brand: { usage: "The tidevann theme's own blue, drawn by the sign-in screen's art." },
    canvas: { usage: 'The ground behind a graph, a board and other work areas laid on a canvas.' },
    node: { usage: "A graph node's ground." },
    'node-line': { usage: "A graph node's edge." },
    scrim: { usage: 'The shade under a dialog, a sheet and the drawer, over the page.' },
    'panel-ground': { usage: "The ground of a section's head, a panel's head and a table's head row." },
    'panel-dot': { usage: "The dot grid on a dashboard's ground while it is arranged." },
    shade: { usage: 'Black, the base of the shades laid over pictures and video.' },
    'on-shade': { usage: 'White, the ink over a shade on a picture or a video.' },
    'globe-space': { usage: 'The space around the globe map.' },
    'globe-star': { usage: 'The stars around the globe map.' },
    terminal: { usage: "The ground of a terminal and of a log in the terminal's look, dark in both schemes." },
    'terminal-foreground': { usage: 'Text on the terminal ground.', text: ['terminal'] },
    'terminal-muted': { usage: 'Quiet text on the terminal ground.', text: ['terminal'] },
    'terminal-faint': { usage: 'Marks on the terminal ground that are not read, and ANSI black.' },
    'terminal-warning': { usage: 'Warnings on the terminal ground.', text: ['terminal'] },
    'terminal-critical': { usage: 'Errors on the terminal ground.', text: ['terminal'] },
    'terminal-accent': { usage: 'The accent on the terminal ground: a prompt, a link.', text: ['terminal'] },
    sidebar: { usage: "The rail's ground and the shell's foot strip." },
    'sidebar-foreground': { usage: 'Text in the rail.', text: ['sidebar'] },
    'sidebar-primary': { usage: "The rail's chosen place as a fill." },
    'sidebar-primary-foreground': { usage: "Text on the rail's chosen fill.", text: ['sidebar-primary'] },
    'sidebar-accent': { usage: 'A hovered rail entry.' },
    'sidebar-accent-foreground': { usage: 'Text on a hovered rail entry.', text: ['sidebar-accent'] },
    'sidebar-border': { usage: "The rail's edge." },
    'sidebar-ring': { usage: 'The focus ring inside the rail.' },
    'editor-gutter-ink': { usage: "The code editor's line numbers." },
}

const CODE: Record<string, string> = {
    keyword: 'keywords',
    operator: 'operators',
    punctuation: 'punctuation',
    string: 'strings',
    regexp: 'regular expressions',
    number: 'numbers',
    constant: 'constants and booleans',
    comment: 'comments',
    function: 'function names',
    variable: 'variables',
    type: 'type names',
    property: 'property names',
    tag: 'tags',
    attribute: 'attributes',
    heading: 'markdown headings',
    link: 'links',
    inserted: 'inserted lines in a diff',
    deleted: 'deleted lines in a diff',
    invalid: 'invalid input',
}

const TRACK: Record<string, string> = {
    friend: 'friendly',
    hostile: 'hostile',
    neutral: 'neutral',
    unknown: 'unknown',
    pending: 'pending, not yet known',
}

/** The usage note of a color token, from its own entry, its `$parts` description or the family its name belongs to. */
export function colorUsage(name: string, parts: Record<string, string>): ColorUsage | undefined {
    const exact = EXACT[name]
    if (exact) return exact
    if (parts[name]) return { usage: sentence(parts[name]) }
    let match = /^status-(.+?)(-ink)?$/.exec(name)
    if (match) {
        const state = match[1].replace(/-/g, ' ')
        return match[2]
            ? { usage: `The ${state} state's word and outline, as a status chip writes it.`, text: PAGE }
            : { usage: `The ${state} state as a mark: its dot, a chip's wash, a timeline's bar.` }
    }
    match = /^kind-(\w+)(-ink)?$/.exec(name)
    if (match) {
        return match[2]
            ? { usage: `The ${match[1]} kind color as words: a label, a person's initials.`, text: PAGE }
            : { usage: `The ${match[1]} kind color as a fill: a label dot, a person's wash, an event's edge.` }
    }
    match = /^chart-(\d)(-ink|-badge)?$/.exec(name)
    if (match) {
        if (match[2] === '-ink') return { usage: `Series ${match[1]}'s value or label written as text beside a chart.`, text: PAGE }
        if (match[2] === '-badge') return { usage: `Series ${match[1]} as a badge's fill.` }
        return { usage: `The ${ordinal(Number(match[1]))} series of a chart, in order.` }
    }
    match = /^ansi-(bright-)?(\w+)$/.exec(name)
    if (match) return { usage: `ANSI ${match[1] ? 'bright ' : ''}${match[2]}, as a terminal on the terminal ground shows it.` }
    match = /^code-bracket-(\d)$/.exec(name)
    if (match) return { usage: `Matching brackets in code, the ${ordinal(Number(match[1]))} level of nesting.` }
    match = /^code-(\w+)$/.exec(name)
    if (match && CODE[match[1]]) return { usage: `Code highlighting: ${CODE[match[1]]}.` }
    match = /^track-(\w+)$/.exec(name)
    if (match && TRACK[match[1]]) return { usage: `A track on a map whose affiliation is ${TRACK[match[1]]}.` }
    match = /^axis-(\w)$/.exec(name)
    if (match) return { usage: `The ${match[1]} axis in a 3D view's gizmo and transform handles.` }
    match = /^caption-(yellow|green|cyan|magenta)$/.exec(name)
    if (match) return { usage: `A video caption ink a viewer may pick: ${match[1]}.` }
    return undefined
}

function sentence(text: string): string {
    const trimmed = text.trim().replace(/`/g, '')
    return `${trimmed[0].toUpperCase()}${trimmed.slice(1)}${trimmed.endsWith('.') ? '' : '.'}`
}

function ordinal(n: number): string {
    return ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'][n - 1] ?? `${String(n)}th`
}

export { sentence }

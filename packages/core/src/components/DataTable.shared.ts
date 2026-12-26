import type { WordsPart, WordMessages } from '../lib/words'
import { columnOrder } from '../lib/table'
import type {
    DataTableWords,
    FlatRow,
    TableLine,
    GroupHead,
    RefusedLine,
    RowGroup,
    DataColumn,
    FontLoads,
    HeadStep,
    MoreAsked,
    ScrollView,
    MoreRows,
    LineWindow,
    PageShown,
    LoadedChildren,
} from './DataTable'

/** The controls in a cell that handle their own press, so that the press never opens the row. */
export const CELL_CONTROL = 'button, a[href], input, select, textarea, label, [role="switch"], [role="checkbox"], [role="combobox"]'

/** Controls that take typed keys: every key pressed in one is the control's. */
const TYPES_INTO =
    'input, select, textarea, [contenteditable]:not([contenteditable="false"]), [role="textbox"], [role="combobox"], [role="searchbox"], [role="spinbutton"]'

/**
 * Whether the table must handle a key that the user presses on `target`.
 *
 * - The table handles a key on the grid itself, or on the sortable head that has the keys (`head`).
 * - The table never handles a key from outside the grid in the page, such as from a menu in a portal.
 * - A control that accepts typed text handles all its own keys.
 * - Any other control in the table, such as a checkbox, a button or a link, handles Space and Enter.
 *   Its other keys move in the table.
 */
export function keyForTable<E extends { closest(selector: string): unknown; contains(other: E): boolean }>(
    grid: E,
    target: E,
    key: string,
    head: E | null,
): boolean {
    if (target === grid) return true
    if (!grid.contains(target)) return false
    if (head?.contains(target) === true) return true
    if (target.closest(TYPES_INTO) !== null) return false
    return target.closest(CELL_CONTROL) === null || (key !== ' ' && key !== 'Enter')
}

/** Whether a key opens the menu of the active row: Shift+F10, or the menu key. */
export function opensRowMenu(event: { key: string; shiftKey: boolean; altKey: boolean; ctrlKey: boolean; metaKey: boolean }): boolean {
    if (event.altKey || event.ctrlKey || event.metaKey) return false
    return event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey)
}

/**
 * The id of a row in the page, after the id of its table, for the grid's `aria-activedescendant`.
 * With `column`, it is the id of that cell of the row. An id has no space, so each space is written
 * as its code.
 */
export function rowDomId(table: string, key: string, column?: string): string {
    const part = (text: string) => text.replace(/[\s%]/g, (mark) => `%${mark.charCodeAt(0).toString(16)}`)
    return column === undefined ? `${table}-row-${part(key)}` : `${table}-cell-${part(key)}-${part(column)}`
}

/** The English words of a data table, with the counts in the figures of `locale` ("1 234 rows" in `nb-NO`). */
export function dataTableWords(locale: string): DataTableWords {
    const figures = new Intl.NumberFormat(locale)
    const n = (value: number) => figures.format(value)
    return {
        columns: 'Columns',
        actions: 'Actions',
        tableView: 'Table',
        gridView: 'Grid',
        sort: 'Sort',
        unsorted: 'As given',
        ascending: 'Ascending',
        descending: 'Descending',
        rows: (count) => `${n(count)} ${count === 1 ? 'row' : 'rows'}`,
        loaded: (count) => `${n(count)} loaded`,
        range: (from, to, total) => `${n(from)}–${n(to)} of ${n(total)}`,
        page: (page, pages) => `Page ${n(page)} of ${n(pages)}`,
        perPage: 'Rows per page',
        firstPage: 'First page',
        previousPage: 'Previous page',
        nextPage: 'Next page',
        lastPage: 'Last page',
        selected: (count) => `${n(count)} selected`,
        clear: 'Clear',
        selection: 'Selection',
        selectAll: 'Select all rows',
        selectEvery: (count) => `Select all ${n(count)}`,
        allSelected: (count) => `All ${n(count)} selected`,
        selectRow: 'Select row',
        expand: 'Expand',
        collapse: 'Collapse',
        loadMore: (count) => (count === undefined ? 'Load more' : `Load ${n(count)} more`),
        loadingChildren: 'Loading',
        resize: (column) => `Resize ${column}`,
        moveUp: (column) => `Move ${column} up`,
        moveDown: (column) => `Move ${column} down`,
        empty: 'Nothing here.',
        selectGroup: 'Select group',
        foldGroup: (folded) => (folded ? 'Show group' : 'Hide group'),
        groupCount: (count) => n(count),
        saving: 'Saving',
        saveFailed: 'Could not save',
        notNumber: 'Enter a number',
        moveRow: (row) => `Move ${row}`,
        rowMoved: (row, place, count) => `${row} moved to ${n(place)} of ${n(count)}`,
    }
}

/** The English words of a data table. A table with its own words starts from these. */
export const DATA_TABLE_WORDS: DataTableWords = dataTableWords('en-US')

/** Where a catalog holds a data table's words, and the arguments its phrases name. */
export const DATA_TABLE_PART: WordsPart<DataTableWords> = {
    id: 'dataTable',
    words: DATA_TABLE_WORDS,
    args: {
        rows: 'count',
        loaded: 'count',
        range: 'from to total',
        page: 'page pages',
        selected: 'count',
        selectEvery: 'count',
        allSelected: 'count',
        loadMore: 'count',
        resize: 'column',
        moveUp: 'column',
        moveDown: 'column',
        foldGroup: 'folded',
        groupCount: 'count',
        moveRow: 'row',
        rowMoved: 'row place count',
    },
}

/** A data table's phrases as ICU messages in English, for the catalog. */
export const DATA_TABLE_MESSAGES: WordMessages<DataTableWords> = {
    rows: '{count, plural, one {# row} other {# rows}}',
    loaded: '{count, number} loaded',
    range: '{from, number}–{to, number} of {total, number}',
    page: 'Page {page, number} of {pages, number}',
    selected: '{count, number} selected',
    selectEvery: 'Select all {count, number}',
    allSelected: 'All {count, number} selected',
    loadMore: '{count, select, undefined {Load more} other {Load {count, number} more}}',
    resize: 'Resize {column}',
    moveUp: 'Move {column} up',
    moveDown: 'Move {column} down',
    foldGroup: '{folded, select, true {Show group} other {Hide group}}',
    groupCount: '{count, number}',
    moveRow: 'Move {row}',
    rowMoved: '{row} moved to {place, number} of {count, number}',
}

const collators = new Map<string, Intl.Collator>()

/** The rows in the order of a column. The sort is stable, so equal rows keep their order. */
export function sortRows<T>(rows: readonly T[], value: (row: T) => string | number, direction: 'asc' | 'desc', locale = 'en-US'): T[] {
    let collator = collators.get(locale)
    if (collator === undefined) {
        collator = new Intl.Collator(locale, { numeric: true, sensitivity: 'base' })
        collators.set(locale, collator)
    }
    const keyed = rows.map((row, index) => ({ row, index, value: value(row) }))
    const sign = direction === 'asc' ? 1 : -1
    keyed.sort((a, b) => {
        const order =
            typeof a.value === 'number' && typeof b.value === 'number'
                ? a.value - b.value
                : collator.compare(String(a.value), String(b.value))
        return sign * order || a.index - b.index
    })
    return keyed.map((entry) => entry.row)
}

/** The rows in the order on the screen, from top to bottom. Each level is in order, with the children of an open row directly below it. */
export function flattenRows<T>({
    rows,
    rowKey,
    childRows,
    hasChildren,
    hasDetail,
    expanded,
    order,
}: {
    rows: readonly T[]
    rowKey: (row: T) => string
    childRows?: (row: T) => readonly T[] | undefined
    /** Whether a row has children, when the table does not know the children yet. */
    hasChildren?: (row: T) => boolean
    /** Whether a row has its own detail to show below it. The detail opens as children do. */
    hasDetail?: (row: T) => boolean
    expanded: ReadonlySet<string>
    order: (rows: readonly T[]) => readonly T[]
}): FlatRow<T>[] {
    const flat: FlatRow<T>[] = []
    const walk = (level: readonly T[], depth: number, parent: string | undefined) => {
        for (const row of order(level)) {
            const key = rowKey(row)
            const children = childRows?.(row)
            const lazy = children === undefined && hasChildren?.(row) === true
            const branch = (children === undefined ? lazy : children.length > 0) || hasDetail?.(row) === true
            const open = branch && expanded.has(key)
            flat.push({ row, key, depth, parent, branch, open, waiting: open && lazy })
            if (open && children !== undefined) walk(children, depth + 1, key)
        }
    }
    walk(rows, 0, undefined)
    return flat
}

export function isGroupHead<T>(line: TableLine<T>): line is GroupHead<T> {
    return 'head' in line
}

export function isRefusedLine<T>(line: TableLine<T>): line is RefusedLine<T> {
    return 'refused' in line
}

/** Whether a line is one of the table's rows. */
export function isRowLine<T>(line: TableLine<T>): line is FlatRow<T> {
    return !isGroupHead(line) && !isRefusedLine(line)
}

/** The lines, with a refused line below each open branch whose children did not load. `refused` tells which. */
export function withRefusedLines<T>(lines: readonly TableLine<T>[], refused: (entry: FlatRow<T>) => boolean): readonly TableLine<T>[] {
    if (!lines.some((line) => isRowLine(line) && line.waiting && refused(line))) return lines
    return lines.flatMap((line) =>
        isRowLine(line) && line.waiting && refused(line)
            ? [line, { refused: true as const, key: `${line.key}:refused`, entry: line }]
            : [line],
    )
}

/**
 * The rows in groups, by their group key. The keys in `order` come first, in its order. The others
 * follow in the order of their first row. Rows keep their order inside a group.
 */
export function groupRows<T>(rows: readonly T[], groupOf: (row: T) => string, order: readonly string[] = []): RowGroup<T>[] {
    const byKey = new Map<string, T[]>()
    for (const row of rows) {
        const key = groupOf(row)
        const list = byKey.get(key)
        if (list === undefined) byKey.set(key, [row])
        else list.push(row)
    }
    const rank = (key: string) => {
        const at = order.indexOf(key)
        return at < 0 ? order.length : at
    }
    // Map keeps first-appearance order; a stable sort puts the named keys ahead of it.
    return [...byKey.entries()].map(([key, list]) => ({ key, rows: list })).sort((a, b) => rank(a.key) - rank(b.key))
}

/**
 * The lines of a grouped table, from top to bottom. For each group, this is its head, then its rows
 * from `flatten`, unless the group is folded. The result also has the rows alone, for the selection and
 * the keyboard.
 */
export function groupLines<T>(
    groups: readonly RowGroup<T>[],
    folded: ReadonlySet<string>,
    flatten: (rows: readonly T[]) => FlatRow<T>[],
): { heads: GroupHead<T>[]; lines: TableLine<T>[]; rows: FlatRow<T>[] } {
    const heads: GroupHead<T>[] = []
    const lines: TableLine<T>[] = []
    const rows: FlatRow<T>[] = []
    for (const group of groups) {
        const shut = folded.has(group.key)
        const entries = shut ? [] : flatten(group.rows)
        const head: GroupHead<T> = { ...group, head: true, folded: shut, entries }
        heads.push(head)
        lines.push(head, ...entries)
        rows.push(...entries)
    }
    return { heads, lines, rows }
}

/** The key of a row and every key below it. */
export function branchKeys<T>(row: T, rowKey: (row: T) => string, childRows?: (row: T) => readonly T[] | undefined): string[] {
    const keys: string[] = []
    const walk = (node: T) => {
        keys.push(rowKey(node))
        for (const child of childRows?.(node) ?? []) walk(child)
    }
    walk(row)
    return keys
}

/** The key of every row with children, at any depth. These are the keys to open all the branches. */
export function treeBranchKeys<T>(
    rows: readonly T[],
    rowKey: (row: T) => string,
    childRows: (row: T) => readonly T[] | undefined,
): Set<string> {
    const keys = new Set<string>()
    const walk = (level: readonly T[]) => {
        for (const row of level) {
            const children = childRows(row)
            if (children === undefined || children.length === 0) continue
            keys.add(rowKey(row))
            walk(children)
        }
    }
    walk(rows)
    return keys
}

/**
 * A tree that contains only the matches: every row that matches, its full branch, and the rows above
 * it. `childRows` gives the children in this smaller tree, and `open` gives the branches that lead to a
 * match. If the app passes both to the table, it shows every match. When there is nothing to match, the
 * result is the original tree.
 */
export function findInTree<T>({
    rows,
    rowKey,
    childRows,
    match,
}: {
    rows: readonly T[]
    rowKey: (row: T) => string
    childRows: (row: T) => readonly T[] | undefined
    /** Whether a row matches. When it is undefined, there is nothing to match and the tree does not change. */
    match: ((row: T) => boolean) | undefined
}): { rows: readonly T[]; childRows: (row: T) => readonly T[] | undefined; open: Set<string> } {
    if (match === undefined) return { rows, childRows, open: new Set() }
    const keep = new Set<string>()
    const whole = new Set<string>()
    const open = new Set<string>()
    // A row inside a match keeps all its children; a match deeper down still opens the way to it.
    const walk = (row: T, inside: boolean): boolean => {
        const key = rowKey(row)
        const hit = match(row)
        if (inside || hit) whole.add(key)
        let found = false
        for (const child of childRows(row) ?? []) found = walk(child, inside || hit) || found
        if (found) open.add(key)
        if (hit || found) keep.add(key)
        return hit || found
    }
    for (const row of rows) walk(row, false)
    return {
        rows: rows.filter((row) => keep.has(rowKey(row))),
        childRows: (row) => {
            const children = childRows(row)
            return children === undefined || whole.has(rowKey(row)) ? children : children.filter((child) => keep.has(rowKey(child)))
        },
        open,
    }
}

/** The columns in the order on the screen, by `columnOrder`. The columns in `order` come first, but the first column always stays first. */
export function orderColumns<C extends { id: string }>(columns: readonly C[], order: readonly string[]): C[] {
    if (order.length === 0) return [...columns]
    const byId = new Map(columns.map((column) => [column.id, column]))
    return columnOrder(
        order,
        columns.map((column) => column.id),
    ).flatMap((id) => byId.get(id) ?? [])
}

/**
 * The ids of the columns in order, after one column moves one place earlier or later. The first column
 * never moves, and no other column moves before it.
 */
export function movedColumn(columns: readonly { id: string }[], id: string, by: -1 | 1): string[] {
    const ids = columns.map((column) => column.id)
    const at = ids.indexOf(id)
    const to = at + by
    if (at < 1 || to < 1 || to >= ids.length) return ids
    ;[ids[at], ids[to]] = [ids[to], ids[at]]
    return ids
}

/**
 * The columns of a stacked row, by their place:
 *
 * - the leads, before the title
 * - the title, which is the first column that is not a lead or an end value
 * - the end values, at the end of the title's line
 * - the primary values, below the title
 * - the lines with a name
 * - the facts, which share one quiet line
 *
 * In the compact layout, every line is a fact.
 */
export function stackColumns<C extends { stack?: DataColumn<unknown>['stack'] }>(shown: readonly C[], layout: 'labeled' | 'compact') {
    const title = shown.find((column) => column.stack !== 'lead' && column.stack !== 'end')
    const rest = shown.filter((column) => column !== title && column.stack !== 'lead' && column.stack !== 'end' && column.stack !== 'none')
    const line = (column: C) => (column.stack ?? 'line') === 'line'
    return {
        lead: shown.filter((column) => column.stack === 'lead'),
        title,
        end: shown.filter((column) => column.stack === 'end'),
        primary: rest.filter((column) => column.stack === 'primary'),
        lines: layout === 'compact' ? [] : rest.filter(line),
        facts: rest.filter((column) => column.stack === 'secondary' || (layout === 'compact' && line(column))),
    }
}

/**
 * The height of a stacked card in pixels, which sets the places of the virtualized cards. It is the sum
 * of the padding and the edge, the title, the primary values on their lines, the lines with a name, and
 * the line of facts.
 *
 * A line with an edit field has the height `editLine`, which is the height that `STACK_EDIT_HEIGHT`
 * draws there. In a compact card, this is also the height of an editable title and of editable facts,
 * because their editor opens in their place. With `least`, each primary value counts as one line. This
 * is the minimum height of a card that grows to its own height.
 */
export function stackedCardPixels<C extends { stackLines?: number }>(
    parts: { title?: C; primary: readonly C[]; lines: readonly C[]; facts: readonly C[] },
    editable: (column: C | undefined) => boolean,
    compact: boolean,
    editLine: number,
    least = false,
): number {
    const titleEdits = compact && editable(parts.title)
    const factsEdit = compact && parts.facts.some(editable)
    return (
        STACK_PAD * 2 +
        (titleEdits ? editLine : STACK_TITLE) +
        parts.primary.reduce((sum, column) => sum + (least ? 1 : (column.stackLines ?? 2)) * STACK_PRIMARY_LINE, 0) +
        parts.lines.reduce((sum, column) => sum + (editable(column) ? editLine : STACK_LINE), 0) +
        (parts.facts.length > 0 ? (factsEdit ? editLine : STACK_FACTS) : 0) +
        2
    )
}

/**
 * A track with a minimum that is wider by `by`. A length or the minimum of a `minmax` grows by it. A
 * fraction or `auto` does not change, because it has free space.
 */
export function widenTrack(width: string, by: string): string {
    const [, floor, max] = /^minmax\(([^,]*),(.*)\)$/.exec(width) ?? []
    if (floor?.trim()) return `minmax(calc(${floor.trim()} + ${by}),${max})`
    return /^\d*(\.\d+|\d)(px|rem|em|ch)$/.test(width) ? `calc(${width} + ${by})` : width
}

/** The least width of a grid track: its own length, a `minmax` floor, or nothing for a fraction or `auto`. */
function trackMin(width: string): string {
    const floor = /^minmax\(([^,]*),/.exec(width)?.[1].trim() ?? width
    return /^\d*(\.\d+|\d)(px|rem|em|ch)$/.test(floor) ? floor : '0px'
}

/**
 * The track of a `content` column after the table measures its cells. It is the width of the widest
 * cell (`need`, in pixels), within its `minWidth` and its `maxWidth`. It is never narrower than the
 * longest word in its head (`word`, in pixels), so that a head wraps between words. Before the first
 * measurement, it is the minimum.
 */
export function contentTrack(need: number | undefined, column: { minWidth?: string; maxWidth?: string }, word?: number): string {
    const most = column.maxWidth ?? CONTENT_MAX
    const at = need === undefined ? undefined : `${String(need)}px`
    const floor = column.minWidth === undefined ? at : at === undefined ? column.minWidth : `max(${at}, ${column.minWidth})`
    const track = floor === undefined ? '0px' : `min(${floor}, ${most})`
    return word === undefined || word <= 0 || floor === undefined ? track : `max(${track}, ${String(word)}px)`
}

/**
 * The width of a column's head for the longest word of its name, with its padding and marks included.
 * The table reads it while the name is on one line. It is 0 for a head from `head`, or where there is
 * no text layout.
 */
export function headWordWidth(head: HTMLElement): number {
    const name = head.querySelector<HTMLElement>('[data-head-name]')
    const text = name?.firstChild
    if (name == null || text?.nodeType !== Node.TEXT_NODE || typeof document.createRange !== 'function') return 0
    const range = document.createRange()
    if (typeof range.getBoundingClientRect !== 'function') return 0
    let word = 0
    for (const match of (text.textContent ?? '').matchAll(/\S+/g)) {
        range.setStart(text, match.index)
        range.setEnd(text, match.index + match[0].length)
        word = Math.max(word, range.getBoundingClientRect().width)
    }
    if (word === 0) return 0
    // The rest of the head beside the name: its padding, a row's grip room, a sort arrow.
    return word + head.getBoundingClientRect().width - name.getBoundingClientRect().width
}

/**
 * The minimum width of a column on the screen. The minimum width of the row is the sum of these. It is
 * the dragged width, the measured need of a `content` column, or the minimum of the track. The measured
 * need stays while the rows are stacked, so it still counts toward the decision to stack.
 */
export function columnLeast(
    column: { id: string; width: string; minWidth?: string; maxWidth?: string },
    dragged: number | undefined,
    needs: Readonly<Record<string, number>>,
    words: Readonly<Record<string, number>> = NO_WIDTHS,
): string {
    if (dragged !== undefined) return `${String(dragged)}px`
    return column.width === 'content' ? contentTrack(needs[column.id], column, words[column.id]) : trackMin(column.width)
}

/**
 * The width below which a table stacks, when the app sets none. For a list, it is the width of a phone,
 * and a list also stacks when its columns no longer fit. For a table, it is a little wider.
 */
export function stackDefault(auto: boolean): number {
    return auto ? 480 : 576
}

/**
 * Whether the rows stack as cards. This is so when the box is narrower than `stackBelow` (`stackWidth`,
 * in pixels) and also narrower than the minimum width of the columns (`columnsWidth`). With
 * `minWidth="auto"`, one of the two is sufficient, so a list never scrolls sideways.
 */
export function stacksAt(width: number, stackWidth: number, columnsWidth: number, auto: boolean): boolean {
    return width > 0 && width < (auto ? Math.max : Math.min)(stackWidth, columnsWidth)
}

/**
 * Calls `onLoad` after the requested fonts load, and again each time more fonts load. Thus the table
 * measures again, in the real font, the widths that it measured in a fallback font. Returns the
 * function that stops this.
 */
export function watchFonts(fonts: FontLoads | undefined, onLoad: () => void): () => void {
    let live = true
    const loaded = () => live && onLoad()
    fonts?.ready.then(loaded, loaded)
    fonts?.addEventListener('loadingdone', loaded)
    return () => {
        live = false
        fonts?.removeEventListener('loadingdone', loaded)
    }
}

/**
 * Whether the cells of a `content` column became wider than its measured width. This is so when the
 * content of a cell is cut (`scrollWidth` more than `clientWidth`). It does not count a column that was
 * already cut at its `maxWidth` during the measurement.
 */
export function outgrown(
    cells: readonly { column: string; clientWidth: number; scrollWidth: number }[],
    capped: ReadonlySet<string>,
): boolean {
    return cells.some((cell) => !capped.has(cell.column) && cell.scrollWidth > cell.clientWidth + 0.5)
}

/**
 * The space of each column with the new measured widths. When no width changed, the result is the same
 * object, so the table does not render again.
 */
export function roomsWith(
    before: Readonly<Record<string, number>>,
    measured: readonly { column: string; width: number }[],
): Readonly<Record<string, number>> {
    return measured.every(({ column, width }) => before[column] === width)
        ? before
        : { ...before, ...Object.fromEntries(measured.map(({ column, width }) => [column, width])) }
}

/** The widest measured width of each column in the tables of a group. */
export function widestOf(tables: readonly Readonly<Record<string, number>>[]): Record<string, number> {
    const widest: Record<string, number> = {}
    for (const widths of tables) for (const [id, width] of Object.entries(widths)) widest[id] = Math.max(widest[id] ?? 0, width)
    return widest
}

/**
 * The width of the names in the lines of a stacked card, and the columns whose name is cut at it. It is
 * the width of the widest name, with a maximum of `most` pixels.
 */
export function stackLabels(most: number, names: readonly { id: string; width: number }[]): { width: number; cut: Set<string> } {
    return {
        width: Math.ceil(Math.min(most, Math.max(0, ...names.map((name) => name.width)))),
        cut: new Set(names.filter((name) => name.width > most).map((name) => name.id)),
    }
}

/** The keys of the rows on the screen from one key to another, in either direction. */
export function rangeKeys<T>(flat: readonly FlatRow<T>[], from: string, to: string): string[] {
    const a = flat.findIndex((entry) => entry.key === from)
    const b = flat.findIndex((entry) => entry.key === to)
    if (a < 0 || b < 0) return [to]
    const [start, end] = a < b ? [a, b] : [b, a]
    return flat.slice(start, end + 1).map((entry) => entry.key)
}

/**
 * The head that Up from the first row goes to. It is the head of the sorted column, or else the first
 * sortable head. There is none where no head sorts.
 */
export function headEntered(heads: readonly string[], sorted: string | undefined): string | undefined {
    if (heads.length === 0) return undefined
    return sorted !== undefined && heads.includes(sorted) ? sorted : heads[0]
}

/**
 * The effect of a key in the head row of a table, where the arrows move between the sortable heads.
 *
 * - Left and Right go to the head before or after, and stop at the first and the last.
 * - Enter or Space changes the order of the current head.
 * - Down goes back to the rows.
 * - The other keys of the rows stay in the head row.
 *
 * For a key that the rows do not use, the result is undefined and the browser handles it.
 */
export function headStep(heads: readonly string[], at: string, key: string): HeadStep | undefined {
    const index = heads.indexOf(at)
    if (key === 'ArrowLeft') return { head: heads[Math.max(0, index - 1)] ?? at }
    if (key === 'ArrowRight') return { head: heads[Math.min(heads.length - 1, index + 1)] ?? at }
    if (key === 'Enter' || key === ' ') return { sort: at }
    if (key === 'ArrowDown') return 'rows'
    return ['ArrowUp', 'PageUp', 'PageDown', 'Home', 'End'].includes(key) ? 'stay' : undefined
}

/**
 * Whether a table asks for more rows now. It asks only when more rows exist and no load is in progress.
 *
 * - Without the button, it asks when the end of the loaded rows is near.
 * - With or without the button, it asks while the table returns to its earlier place and the loaded
 *   rows do not reach that place. Thus a return to a long listing loads the necessary pages.
 */
export function asksForMore({ hasMore, busy, byButton, nearEnd, seeking, reach }: MoreAsked): boolean {
    if (!hasMore || busy) return false
    return (!byButton && nearEnd) || (seeking !== undefined && reach < seeking - 1)
}

/** The current view of a scroller. */
export function viewOf(box: HTMLElement): ScrollView {
    return { top: box.scrollTop, height: box.clientHeight, width: box.clientWidth, full: box.scrollHeight }
}

/**
 * Whether a table asks for more rows with its view at `at`. It asks near the end of the loaded rows, or
 * while its earlier place is past the end of those rows. For a table that draws all its rows, the end
 * is the measured end of the scroller. For a table with fixed rows, the end is their count times their
 * height.
 */
export function asksAt(at: ScrollView, { hasMore, busy, byButton, end = at.full, margin, seeking }: MoreRows): boolean {
    const arrived = seeking !== undefined && (!hasMore || at.top >= seeking - 1)
    return asksForMore({
        hasMore,
        busy,
        byButton,
        nearEnd: at.top + at.height >= end - margin,
        seeking: arrived ? undefined : seeking,
        reach: Math.max(0, end - at.height),
    })
}

/** The lines that a table draws with its view at `at`: from `firstLine`, up to but not including `lastLine`. */
export function drawnLines(at: ScrollView, { lineHeight, over, whole, lines }: LineWindow): { firstLine: number; lastLine: number } {
    if (whole) return { firstLine: 0, lastLine: lines }
    return {
        firstLine: Math.max(0, Math.floor(at.top / lineHeight) - over),
        lastLine: Math.min(lines, Math.ceil((at.top + at.height) / lineHeight) + over),
    }
}

/**
 * Whether a table draws anything new when its view moves from `before` to `next`. This is so in these
 * cases:
 *
 * - The size of its box changed.
 * - The lines that it draws changed.
 * - Whether it asks for more rows changed.
 * - It got to the place that it returned to.
 *
 * A scroll within the drawn lines changes none of these, and neither does a scroll sideways.
 */
export function redraws(before: ScrollView, next: ScrollView, frame: LineWindow, rows: MoreRows): boolean {
    if (before.width !== next.width || before.height !== next.height) return true
    if (frame.whole && before.full !== next.full) return true
    const was = drawnLines(before, frame)
    const now = drawnLines(next, frame)
    if (was.firstLine !== now.firstLine || was.lastLine !== now.lastLine) return true
    if (asksAt(before, rows) !== asksAt(next, rows)) return true
    return rows.seeking !== undefined && before.top >= rows.seeking - 1 !== next.top >= rows.seeking - 1
}

/**
 * The row at the top of the view of a table, with a scroll position of `top`. In a grid of cards, it is
 * the first card of the line there. In a table, it is the row of the line there, or the first row below
 * it when that line is the head of a group. When the view is past all the rows, it is the first row.
 */
export function topRow<T>(
    lines: readonly TableLine<T>[],
    rows: readonly FlatRow<T>[],
    { top, lineHeight, perLine, grid }: { top: number; lineHeight: number; perLine: number; grid: boolean },
): FlatRow<T> | undefined {
    const line = Math.max(0, Math.floor(top / Math.max(1, lineHeight)))
    if (grid) return rows[Math.min(line * perLine, rows.length - 1)] ?? rows[0]
    for (let index = line; index < lines.length; index++) {
        const entry = lines[index]
        if (isRowLine(entry)) return entry
    }
    return rows[0]
}

/** The pixels a line of a wheel's `deltaMode` 1 stands for, as browsers that count in lines scroll them. */
const WHEEL_LINE = 16

/**
 * How far a wheel moves a scroller, in pixels, within the limits of the scroller in each direction. The
 * result is zero on an axis that cannot scroll further. The function changes a wheel value in lines or
 * pages into pixels.
 */
export function wheelBy(
    box: Pick<HTMLElement, 'scrollTop' | 'scrollLeft' | 'scrollHeight' | 'scrollWidth' | 'clientHeight' | 'clientWidth'>,
    { deltaX, deltaY, deltaMode }: Pick<WheelEvent, 'deltaX' | 'deltaY' | 'deltaMode'>,
): { x: number; y: number } {
    const scale = (delta: number, page: number) => (deltaMode === 1 ? delta * WHEEL_LINE : deltaMode === 2 ? delta * page : delta)
    const held = (delta: number, at: number, room: number) => Math.max(-at, Math.min(Math.max(0, room - at), delta))
    return {
        x: held(scale(deltaX, box.clientWidth), box.scrollLeft, box.scrollWidth - box.clientWidth),
        y: held(scale(deltaY, box.clientHeight), box.scrollTop, box.scrollHeight - box.clientHeight),
    }
}

/**
 * Whether a press is on the empty area of a table, which leaves the table as a press outside does. The
 * area is outside the rows, and outside the content in their place: a failed read or the text for an
 * empty table.
 */
export function onGround(target: { closest: (selectors: string) => unknown } | null): boolean {
    return target !== null && target.closest('[role=row], [data-table-says]') === null
}

/**
 * The page that a paged table moves to when its current page is past the last one. This occurs after a
 * filter or with a smaller total. The result is undefined when the page is valid. It is also undefined
 * when the pages are not known yet, because rows still load or the server gave no total.
 */
export function pageInRange({
    page,
    pages,
    paging,
    total,
    loading,
}: {
    page: number
    pages: number
    paging: 'client' | 'server' | undefined
    total: number | undefined
    loading: boolean
}): number | undefined {
    if (paging === undefined || loading || (paging === 'server' && total === undefined) || page <= pages - 1) return undefined
    return pages - 1
}

/**
 * The units that client pages count in the rows on the screen. A unit is a row, or in a tree a
 * top-level row with the open rows below it. Thus a page never separates a row from its children.
 * `count` is the number of units, and `startOf` gives the place where a unit starts among the rows.
 */
export function clientPages<T>(all: readonly FlatRow<T>[], tree: boolean): { count: number; startOf: (unit: number) => number } {
    if (!tree) return { count: all.length, startOf: (unit) => Math.min(unit, all.length) }
    const roots: number[] = []
    all.forEach((entry, index) => {
        if (entry.depth === 0) roots.push(index)
    })
    return { count: roots.length, startOf: (unit) => roots[unit] ?? all.length }
}

/** The client page of the row at `index` among `all`. */
export function pageOfRow<T>(all: readonly FlatRow<T>[], index: number, pageSize: number, tree: boolean): number {
    if (!tree) return Math.floor(index / pageSize)
    let roots = -1
    for (let at = 0; at <= index && at < all.length; at++) if (all[at].depth === 0) roots += 1
    return Math.floor(Math.max(0, roots) / pageSize)
}

/** Whether a table changed its page, page size or view since `before`, which moves it to the top. It is false on the first render. */
export function turnedPage(before: PageShown | undefined, now: PageShown): boolean {
    return before !== undefined && (before.page !== now.page || before.pageSize !== now.pageSize || before.view !== now.view)
}

/** The loaded children while they are current. The result is undefined after the `version` of the row changes, so that they load again. */
export function currentChildren<T>(held: LoadedChildren<T> | undefined, version: string | number | undefined): readonly T[] | undefined {
    return held === undefined || held.version !== version ? undefined : held.children
}

/**
 * Whether a table that asked for more rows still asks after those rows are on the page.
 *
 * A table that draws all its rows ends at the measured end of its scroller. New rows move that end
 * before the view reports it, so this function measures the scroller again. `onView` gets the current
 * view when the table no longer asks. Thus a loader that answers immediately is not asked again until
 * the user gets near the new end. A table with fixed rows knows its end and keeps its earlier answer.
 */
export function stillAsks(box: HTMLElement | null, rows: MoreRows, onView: (view: ScrollView) => void): boolean {
    if (rows.end !== undefined || box === null) return true
    const now = viewOf(box)
    if (asksAt(now, rows)) return true
    onView(now)
    return false
}

/**
 * Watches the content of a scroller for changes to its height that no scroll reports. Examples are new
 * rows, a row that grows with its content, or a placeholder or button that appears or goes. Calls
 * `onChange` after each one. Returns the function that stops this.
 */
export function watchContent(box: HTMLElement, onChange: () => void): () => void {
    if (typeof ResizeObserver === 'undefined') return () => undefined
    // Each box is watched from when it comes; watching one starts with its size, so a box coming or going is heard too.
    const sized = new ResizeObserver(onChange)
    const follow = () => {
        sized.disconnect()
        for (const child of Array.from(box.children)) sized.observe(child)
    }
    follow()
    const changed = new MutationObserver(follow)
    changed.observe(box, { childList: true })
    return () => {
        sized.disconnect()
        changed.disconnect()
    }
}

export const NO_WIDTHS: Readonly<Record<string, number>> = {}

/** A stacked card's padding, the height of each of its lines, and of each line of a primary value, in pixels. */
const STACK_PAD = 8

const STACK_LINE = 20

export const STACK_PRIMARY_LINE = 22

/** The height of a stacked card's line of secondary facts, room for an avatar among them. */
const STACK_FACTS = 24

/** The height of a stacked card's title line. */
const STACK_TITLE = 24

/** The widest a `content` column grows when it names no `maxWidth`. */
const CONTENT_MAX = '20rem'

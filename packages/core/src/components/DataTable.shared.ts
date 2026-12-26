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

/** The controls a cell may hold whose press is their own, never the row's open. */
export const CELL_CONTROL = 'button, a[href], input, select, textarea, label, [role="switch"], [role="checkbox"], [role="combobox"]'

/** Controls that take typed keys: every key pressed in one is the control's. */
const TYPES_INTO =
    'input, select, textarea, [contenteditable]:not([contenteditable="false"]), [role="textbox"], [role="combobox"], [role="searchbox"], [role="spinbutton"]'

/**
 * Whether a key pressed on `target` is the table's to act on: one pressed on the grid itself, or on
 * the sortable head the keys are on (`head`). A key from outside the grid in the page, as from a
 * menu drawn in a portal, is never the table's; one in a control that types is the control's; Space
 * and Enter on another control in the table, a checkbox, a button or a link, are the control's, and
 * its other keys move the table.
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

/** Whether a key opens the active row's menu: Shift+F10, or the menu key. */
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

/** A data table's English words, their counts written in `locale`'s figures ("1 234 rows" in `nb-NO`). */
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

/** A data table's own words in English; a table with words of its own starts from these. */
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

/** The rows in a column's order, stable, so rows that compare equal keep the order they came in. */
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

/** The rows as drawn, top to bottom: each level in order, an open row's children right under it. */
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
    /** Whether a row whose children are not known yet has any. */
    hasChildren?: (row: T) => boolean
    /** Whether a row has a detail of its own to draw under it, which opens it as children do. */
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

/** The lines with a refused line under each open branch whose children did not load, as `refused` says. */
export function withRefusedLines<T>(lines: readonly TableLine<T>[], refused: (entry: FlatRow<T>) => boolean): readonly TableLine<T>[] {
    if (!lines.some((line) => isRowLine(line) && line.waiting && refused(line))) return lines
    return lines.flatMap((line) =>
        isRowLine(line) && line.waiting && refused(line)
            ? [line, { refused: true as const, key: `${line.key}:refused`, entry: line }]
            : [line],
    )
}

/**
 * The rows gathered by their group key: the keys `order` names first, in its order, then the rest
 * in the order their first row came. Rows keep their order inside a group.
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
 * A grouped table's lines, top to bottom: each group's head, then its rows as `flatten` draws them
 * unless it is folded; and the rows alone, for selection and the keyboard.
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

/** A row's key and every key under it. */
export function branchKeys<T>(row: T, rowKey: (row: T) => string, childRows?: (row: T) => readonly T[] | undefined): string[] {
    const keys: string[] = []
    const walk = (node: T) => {
        keys.push(rowKey(node))
        for (const child of childRows?.(node) ?? []) walk(child)
    }
    walk(row)
    return keys
}

/** The key of every row with children, at any depth: what opening every branch opens. */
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
 * A tree cut down to what matches: every matching row, its whole branch, and the rows on the way
 * to it. `childRows` gives the cut tree's children and `open` the branches that lead to a match,
 * so passing both to the table shows every match. With nothing to match, the tree is given back.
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
    /** Whether a row matches; undefined matches nothing and leaves the tree as it is. */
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

/** The columns in the order drawn, by `columnOrder`: those `order` names first, the first column staying first. */
export function orderColumns<C extends { id: string }>(columns: readonly C[], order: readonly string[]): C[] {
    if (order.length === 0) return [...columns]
    const byId = new Map(columns.map((column) => [column.id, column]))
    return columnOrder(
        order,
        columns.map((column) => column.id),
    ).flatMap((id) => byId.get(id) ?? [])
}

/** The column ids in order after moving one a place earlier or later; the first column never moves, nor does another past it. */
export function movedColumn(columns: readonly { id: string }[], id: string, by: -1 | 1): string[] {
    const ids = columns.map((column) => column.id)
    const at = ids.indexOf(id)
    const to = at + by
    if (at < 1 || to < 1 || to >= ids.length) return ids
    ;[ids[at], ids[to]] = [ids[to], ids[at]]
    return ids
}

/**
 * The columns of a stacked row by where they go: the leads before the title, the title (the first
 * column that is neither a lead nor an end value), the end values at the end of the title's line,
 * the primary values under it, the labeled lines, and the facts that share one quiet line. Compact,
 * every line is a fact.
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
 * A stacked card's height in pixels, which the virtualized cards are placed by: its padding and
 * edge, its title, each primary value over its lines, each labeled line and the line of facts. A
 * line that holds a field to edit in is `editLine` tall, the height `STACK_EDIT_HEIGHT` draws there,
 * and so are a compact card's editable title and facts, as their editor opens in their place. With
 * `least`, each primary value counts one line: the least a card takes that grows to its own height.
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
 * A track widened by `by` at its floor: a length grows by it, a `minmax` floor grows by it, and a
 * fraction or `auto` is left, having room to give.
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
 * A `content` column's track once its cells are measured: the widest cell (`need`, in pixels), no
 * narrower than its `minWidth` and no wider than its `maxWidth`, but never narrower than its head's
 * longest word (`word`, in pixels), so a head wraps between words. With no measure yet it is the floor.
 */
export function contentTrack(need: number | undefined, column: { minWidth?: string; maxWidth?: string }, word?: number): string {
    const most = column.maxWidth ?? CONTENT_MAX
    const at = need === undefined ? undefined : `${String(need)}px`
    const floor = column.minWidth === undefined ? at : at === undefined ? column.minWidth : `max(${at}, ${column.minWidth})`
    const track = floor === undefined ? '0px' : `min(${floor}, ${most})`
    return word === undefined || word <= 0 || floor === undefined ? track : `max(${track}, ${String(word)}px)`
}

/**
 * The width a column's head takes at its name's longest word, its padding and marks included, read
 * while the name lies on one line; 0 for a head drawn from `head` or where no text is laid out.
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
 * The least width of each drawn column, which the row's least width adds up: a dragged width, a
 * `content` column's measured need (kept while the rows are stacked, so it still counts toward
 * stacking), or a track's own floor.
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

/** The width a table stacks below when it names none: a phone's for a list, which also stacks once its columns no longer fit, and a little wider for a table. */
export function stackDefault(auto: boolean): number {
    return auto ? 480 : 576
}

/**
 * Whether the rows stack as cards: below `stackBelow` (`stackWidth`, in pixels) once the columns'
 * least width (`columnsWidth`) no longer fits too, or with `minWidth="auto"` below `stackBelow` or
 * once the columns no longer fit, whichever is wider, so a list never scrolls sideways.
 */
export function stacksAt(width: number, stackWidth: number, columnsWidth: number, auto: boolean): boolean {
    return width > 0 && width < (auto ? Math.max : Math.min)(stackWidth, columnsWidth)
}

/**
 * Calls `onLoad` once the fonts already asked for have loaded, and again each time more finish
 * loading, so widths measured in a fallback face are measured again in the real one. Returns the
 * function that stops listening.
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
 * Whether a `content` column's cells have outgrown its measured width: some cell's content is cut
 * (`scrollWidth` past `clientWidth`) in a column that was not already cut at its `maxWidth` when
 * measured.
 */
export function outgrown(
    cells: readonly { column: string; clientWidth: number; scrollWidth: number }[],
    capped: ReadonlySet<string>,
): boolean {
    return cells.some((cell) => !capped.has(cell.column) && cell.scrollWidth > cell.clientWidth + 0.5)
}

/**
 * Each column's room with the widths just measured: the same object when none changed, so a measure
 * that finds nothing new draws nothing again.
 */
export function roomsWith(
    before: Readonly<Record<string, number>>,
    measured: readonly { column: string; width: number }[],
): Readonly<Record<string, number>> {
    return measured.every(({ column, width }) => before[column] === width)
        ? before
        : { ...before, ...Object.fromEntries(measured.map(({ column, width }) => [column, width])) }
}

/** The widest of each column's measured widths across the tables of a group. */
export function widestOf(tables: readonly Readonly<Record<string, number>>[]): Record<string, number> {
    const widest: Record<string, number> = {}
    for (const widths of tables) for (const [id, width] of Object.entries(widths)) widest[id] = Math.max(widest[id] ?? 0, width)
    return widest
}

/**
 * The width of a stacked line's name: the widest name, at most `most` pixels, and the columns whose
 * name is cut short at it.
 */
export function stackLabels(most: number, names: readonly { id: string; width: number }[]): { width: number; cut: Set<string> } {
    return {
        width: Math.ceil(Math.min(most, Math.max(0, ...names.map((name) => name.width)))),
        cut: new Set(names.filter((name) => name.width > most).map((name) => name.id)),
    }
}

/** The keys of the drawn rows from one key to another, either way round. */
export function rangeKeys<T>(flat: readonly FlatRow<T>[], from: string, to: string): string[] {
    const a = flat.findIndex((entry) => entry.key === from)
    const b = flat.findIndex((entry) => entry.key === to)
    if (a < 0 || b < 0) return [to]
    const [start, end] = a < b ? [a, b] : [b, a]
    return flat.slice(start, end + 1).map((entry) => entry.key)
}

/**
 * The head Up from the first row lands on: the head of the column the rows are sorted by, else the
 * first sortable head; none where no head sorts.
 */
export function headEntered(heads: readonly string[], sorted: string | undefined): string | undefined {
    if (heads.length === 0) return undefined
    return sorted !== undefined && heads.includes(sorted) ? sorted : heads[0]
}

/**
 * A key pressed in a table's head row, where the arrows choose among the sortable heads: Left and
 * Right the head before or after (stopping at the first and the last), Enter or Space turns the
 * chosen head's order, Down goes back to the rows, and the rows' other keys stay in the head row.
 * A key the rows do not bind is left to the browser (undefined).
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
 * Whether a table asks for more rows now: only while more exist and none are on their way, as the
 * end of what has loaded comes near unless the reader asks by the button, and, by either way, while
 * the place it was left at lies past where the rows loaded can scroll, so a return to a long
 * listing loads the pages that reach its place.
 */
export function asksForMore({ hasMore, busy, byButton, nearEnd, seeking, reach }: MoreAsked): boolean {
    if (!hasMore || busy) return false
    return (!byButton && nearEnd) || (seeking !== undefined && reach < seeking - 1)
}

/** A scroller's view as it stands now. */
export function viewOf(box: HTMLElement): ScrollView {
    return { top: box.scrollTop, height: box.clientHeight, width: box.clientWidth, full: box.scrollHeight }
}

/**
 * Whether a table asks for more rows with its view at `at`: near the end of what has loaded, or
 * while the place it was left at lies past where those rows can scroll. A table that draws its rows
 * whole ends where its scroller measures; one of fixed rows ends at their count times their height.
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

/** The lines a table draws with its view at `at`: from `firstLine`, up to but not including `lastLine`. */
export function drawnLines(at: ScrollView, { lineHeight, over, whole, lines }: LineWindow): { firstLine: number; lastLine: number } {
    if (whole) return { firstLine: 0, lastLine: lines }
    return {
        firstLine: Math.max(0, Math.floor(at.top / lineHeight) - over),
        lastLine: Math.min(lines, Math.ceil((at.top + at.height) / lineHeight) + over),
    }
}

/**
 * Whether a table draws anything new with its view moved from `before` to `next`: its box changed
 * size, the lines it draws changed, whether it asks for more changed, or it reached the place it was
 * on its way to. A scroll within the lines already drawn changes none of these, nor does a scroll
 * sideways.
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
 * The row at the top of a table's view, scrolled `top` down: in a grid of cards the first card of
 * the line there, and in a table the row of the line there, or the first row below it where that
 * line is a group's head. The first row when the view lies past them all.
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
 * How far a wheel moves a scroller, in pixels, held to how far it can go each way: nothing on an
 * axis it cannot scroll further on. A wheel counted in lines or pages is turned into pixels.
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
 * Whether a press lands on a table's empty ground, which leaves the table as a press outside would:
 * outside its rows, and outside what it says in their place, a failed read or its empty words.
 */
export function onGround(target: { closest: (selectors: string) => unknown } | null): boolean {
    return target !== null && target.closest('[role=row], [data-table-says]') === null
}

/**
 * The page a paged table moves to when the page held lies past its last, as a filter or a smaller
 * total leaves it there; undefined while it does not, or while what it pages is not known yet: rows
 * on their way, or a server's total not given.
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
 * What client pages count among the rows as drawn: each row, or in a tree each top-level row with
 * the open rows under it, so a page never parts a row from its children. `count` is how many there
 * are, and `startOf` where the one at a place starts among the rows as drawn.
 */
export function clientPages<T>(all: readonly FlatRow<T>[], tree: boolean): { count: number; startOf: (unit: number) => number } {
    if (!tree) return { count: all.length, startOf: (unit) => Math.min(unit, all.length) }
    const roots: number[] = []
    all.forEach((entry, index) => {
        if (entry.depth === 0) roots.push(index)
    })
    return { count: roots.length, startOf: (unit) => roots[unit] ?? all.length }
}

/** The client page a row drawn at `index` among `all` is on. */
export function pageOfRow<T>(all: readonly FlatRow<T>[], index: number, pageSize: number, tree: boolean): number {
    if (!tree) return Math.floor(index / pageSize)
    let roots = -1
    for (let at = 0; at <= index && at < all.length; at++) if (all[at].depth === 0) roots += 1
    return Math.floor(Math.max(0, roots) / pageSize)
}

/** Whether a table turned to another page, page size or view since `before`, which starts it at the top; not on its first drawing. */
export function turnedPage(before: PageShown | undefined, now: PageShown): boolean {
    return before !== undefined && (before.page !== now.page || before.pageSize !== now.pageSize || before.view !== now.view)
}

/** Loaded children while they are still current: undefined once the row's `version` has moved on, so they load again. */
export function currentChildren<T>(held: LoadedChildren<T> | undefined, version: string | number | undefined): readonly T[] | undefined {
    return held === undefined || held.version !== version ? undefined : held.children
}

/**
 * Whether a table that asked for more still does once the rows it asked with are on the page. A
 * table that draws its rows whole ends where its scroller measures, and rows just drawn move that
 * end before its view hears of it, so the scroller is measured again: `onView` hears the view as it
 * stands where it no longer asks, and a loader that answers at once is not asked again until the
 * reader nears the new end. A table of fixed rows knows its end and keeps the answer it drew with.
 */
export function stillAsks(box: HTMLElement | null, rows: MoreRows, onView: (view: ScrollView) => void): boolean {
    if (rows.end !== undefined || box === null) return true
    const now = viewOf(box)
    if (asksAt(now, rows)) return true
    onView(now)
    return false
}

/**
 * Watches what a scroller holds for changes to how tall it is that no scroll reports: rows coming,
 * a row growing to its content, a placeholder or a button coming or going. Calls `onChange` after
 * each; returns what stops it.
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

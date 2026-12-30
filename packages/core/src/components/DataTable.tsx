'use client'

import { IconButton } from './IconButton'
import {
    ArrowDownIcon,
    ArrowUpDownIcon,
    ArrowUpIcon,
    ChevronLeftIcon,
    ChevronRightIcon,
    ChevronsLeftIcon,
    ChevronsRightIcon,
    Columns3Icon,
    EllipsisIcon,
    GripVerticalIcon,
    LayoutGridIcon,
    RotateCwIcon,
    TableIcon,
} from 'lucide-react'
import {
    Fragment,
    type CSSProperties,
    type KeyboardEvent,
    type MouseEvent,
    type ReactElement,
    type ReactNode,
    type Ref,
    createContext,
    useCallback,
    useContext,
    useEffect,
    useId,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
    type RefObject,
} from 'react'

import { cn } from '../lib/cn'
import { useLocale, useWords, type WordsPart } from '../lib/words'
import { stepTo } from '../lib/reorder'
import type { DragHandleProps } from './DragDrop'
import type { IssueWords } from './IssueMark'
import { PageState, type PageStateWords, type ReadOutcome } from './PageState'
import { PAGE_STATE_PART } from './PageState.shared'
import { ResizeHandle } from './ResizeHandle'
import type { SearchFieldProps } from './SearchField'
import { TableCellContext } from './table-cell'
import { NO_CELL } from './table-cell.shared'
import { ListingBar } from './ListingBar'
import { SelectionBar } from './SelectionBar'
import { Button } from './ui/button'
import { CheckboxMarks } from './ui/checkbox-look'
import { CHECKBOX, CHECKBOX_INDICATOR } from './ui/checkbox-look.shared'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from './ui/dropdown-menu'
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover'
import { Skeleton } from './ui/skeleton'
import { Spinner } from './ui/spinner'
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip'
import {
    GROUP_HEAD_TEXT,
    STACK_EDIT_HEIGHT,
    TABLE_HEAD_ROW,
    TABLE_HEAD_TEXT,
    columnBands,
    stackFactNamed,
    stackLineNamed,
    stackName,
} from '../lib/table'
import { EDIT_PART, type CellAt, type EditedValue, type EditOption, type EditorKind, type EditValue } from '../lib/edit'
import type { CellEdit, CellFocus, OpenCell, TableEditing, TableEditingContext } from './table-editing'
import type { RowDropAt, TableRowDrag } from './table-reorder'
import {
    CELL_CONTROL,
    DATA_TABLE_PART,
    NO_WIDTHS,
    STACK_PRIMARY_LINE,
    asksAt,
    branchKeys,
    clientPages,
    columnLeast,
    contentTrack,
    currentChildren,
    dataTableWords,
    drawnLines,
    flattenRows,
    groupLines,
    groupRows,
    headEntered,
    headStep,
    headWordWidth,
    isGroupHead,
    isRefusedLine,
    isRowLine,
    keyForTable,
    movedColumn,
    onGround,
    opensRowMenu,
    orderColumns,
    outgrown,
    pageInRange,
    pageOfRow,
    rangeKeys,
    redraws,
    roomsWith,
    rowDomId,
    sortRows,
    stackColumns,
    stackDefault,
    stackLabels,
    stackedCardPixels,
    stacksAt,
    stillAsks,
    topRow,
    turnedPage,
    viewOf,
    watchContent,
    watchFonts,
    wheelBy,
    widenTrack,
    widestOf,
    withRefusedLines,
} from './DataTable.shared'

export {
    DATA_TABLE_MESSAGES,
    DATA_TABLE_PART,
    DATA_TABLE_WORDS,
    asksAt,
    asksForMore,
    branchKeys,
    clientPages,
    columnLeast,
    contentTrack,
    currentChildren,
    drawnLines,
    findInTree,
    flattenRows,
    groupLines,
    groupRows,
    headEntered,
    headStep,
    headWordWidth,
    isGroupHead,
    isRefusedLine,
    isRowLine,
    keyForTable,
    movedColumn,
    onGround,
    orderColumns,
    outgrown,
    pageInRange,
    pageOfRow,
    rangeKeys,
    redraws,
    roomsWith,
    sortRows,
    stackColumns,
    stackDefault,
    stackLabels,
    stackedCardPixels,
    stacksAt,
    stillAsks,
    topRow,
    treeBranchKeys,
    turnedPage,
    viewOf,
    watchContent,
    watchFonts,
    wheelBy,
    widenTrack,
    widestOf,
    withRefusedLines,
} from './DataTable.shared'

export { useTableCell, type TableCell } from './table-cell'

export type { CellAt, CellFocus, EditedValue, EditOption, EditorKind, EditValue, TableEditing }

/** How one kind of editor reads and saves the cells of a column. */
type CellEditing<T, K extends EditorKind, V = EditedValue<K>> = {
    /**
     * The control that edits a cell: one line of text, several lines, a number, a date (`YYYY-MM-DD`), a time
     * of day (`HH:mm`), or one of `options`.
     */
    editor: K
    /** The value at the start of the edit. */
    value: (row: T) => V
    /**
     * Saves the new value of one cell. With a promise, the cell shows the new value and a spinner until the
     * promise settles. A rejection marks the cell with its message and keeps the typed value. Thus the user
     * continues from that value when the cell opens again.
     */
    save: (row: T, value: V) => void | Promise<void>
    /** Checks a value before the save. A message refuses the value and keeps the editor open. */
    validate?: (value: V, row: T) => string | null | undefined
    /** Whether the user can edit the cell of a row. The default is every row. */
    enabled?: (row: T) => boolean
    /** Draws a value in its cell during its save or after a refusal. The default is its text, its figures or the label of its option. */
    display?: (value: V, row: T) => ReactNode
}

/** How the user edits the cells of a column: the editor, its start value, the check of a value, and the save. */
export type DataCellEdit<T> =
    | (CellEditing<T, 'text'> & { options?: undefined })
    | (CellEditing<T, 'multiline'> & { options?: undefined })
    | (CellEditing<T, 'number'> & { options?: undefined })
    | (CellEditing<T, 'date'> & {
          options?: undefined
          /** The first day of the week in the calendar of the date editor: 1 for Monday (the default), 0 for Sunday. */
          weekStartsOn?: 0 | 1
      })
    | (CellEditing<T, 'time'> & { options?: undefined })
    | (CellEditing<T, 'select'> & {
          /** The choices, the same for every row or different for each row. */
          options: readonly EditOption[] | ((row: T) => readonly EditOption[])
      })

/** A fill color for a cell. See `DataColumn.fill`. */
export interface CellFill {
    color: string
    solid?: boolean
}

/** One column: its name, its width, how a row draws its cell, and how it sorts. */
export interface DataColumn<T> {
    id: string
    /** The name of the column, for its head and the column menu. */
    header: string
    /**
     * Content for the head in place of `header`, such as a name with a mark or with a second line below it.
     * `header` still names the column in the menu, in a stacked card and for its resize handle. The head row
     * is as tall as the tallest head.
     */
    head?: ReactNode
    /**
     * The band of the column. For example, a band is one option of a split, and the columns below it are the
     * other options. Neighbor columns with the same band have one shared head above their own, and a rule
     * marks the start of each band. A stacked card names the column by its band and its header.
     */
    band?: string
    /**
     * A CSS grid track (`8rem`, `minmax(12rem,1fr)`), or `content`.
     *
     * A `content` column is as wide as the widest of its head and its cells on the screen, up to `maxWidth`.
     * It is never narrower than the longest word in its head, and the other columns share the space that is
     * left. The table measures the cells at their own width, and again after fonts load or when a cell is
     * cut. The measured width counts in the decision to stack the table.
     *
     * A head that is wider than its column wraps between words onto a second line. After two lines it is cut,
     * and shows its full name on hover. A dragged width replaces both kinds of width.
     */
    width: string
    /** The maximum width of a `content` column, as a CSS length. The default is 20rem. */
    maxWidth?: string
    /**
     * The minimum width of a `content` column, as a CSS length. It also counts in the minimum width of the
     * table before the table measures the cells. Use it when the width of the heading is too small for the
     * content.
     */
    minWidth?: string
    cell: (row: T) => ReactNode
    align?: 'start' | 'center' | 'end'
    /**
     * A color behind the cell of a row in this column, in the cells of the table. It is a CSS color, such as
     * the variable of a token, mixed into the ground of the table. With `solid`, it has its full strength,
     * with the ink for fills.
     */
    fill?: (row: T) => CellFill | undefined
    /** The value for the sort of the column. A column without it does not sort. */
    sortValue?: (row: T) => string | number
    /** Whether the column menu can hide the column. The first column is always visible. */
    hideable?: boolean
    /** Whether the user can resize the column by the right edge of its head, when the columns of the table resize. */
    resizable?: boolean
    /** The minimum width of the column after a drag, in pixels. */
    minSize?: number
    /** The content of the column for a group of rows, in the head of the group: a sum, a range or a count. */
    aggregate?: (rows: readonly T[]) => ReactNode
    /**
     * How the column shows when the table stacks its rows as cards in a narrow box.
     *
     * - `line` (the default): a separate line, with the name before the value.
     * - `primary`: the value in body text below the title, on up to `stackLines` lines.
     * - `secondary`: one of the muted facts that share the last line of the card.
     * - `lead`: before the title, such as a checkbox that marks a row as complete, a mark of its kind or a
     *   cover.
     * - `end`: at the end of the title's line, such as a state or an amount.
     * - `none`: does not show.
     *
     * A press on a control in a lead or an end value goes to the control. A press beside it opens the row, as
     * a press at any other point does. The first column that is not `lead` or `end` is the title. Thus put
     * the name of the row in that column, and not in a lead.
     */
    stack?: 'lead' | 'end' | 'line' | 'primary' | 'secondary' | 'none'
    /**
     * The maximum number of lines for a `primary` value in a stacked card. The default is 2. With more than
     * one, a card is only as tall as its values need, so a short value leaves no empty lines.
     */
    stackLines?: number
    /**
     * How the title column shows as the title of a stacked card. `line` (the default) keeps it on one line
     * and cuts it at the end. `free` draws the cell as it is, as tall as necessary, so a name can be above
     * its code and the code is never cut. The cell reads `stacked` from `useTableCell` to choose its form.
     */
    stackTitle?: 'line' | 'free'
    /**
     * How a stacked card names the column.
     *
     * - A line starts with its name. With `false`, there is no name and the value takes the full line.
     * - A `secondary` fact has no name. With `true` or a word, the name follows the value as a unit does ("3
     *   runs · $240.75 total").
     * - A word replaces the name, such as a unit in lower case.
     * - A function writes the full text, value and name, from the value in the cell and the row. Thus the
     *   text can depend on the value: "1 run", "3 runs", "No runs" (a plural from `formatMessage` in
     *   `lib/message-format`).
     *
     * A line from a function takes the full line without a name, and is empty when the function returns
     * nothing, as for an empty value. A fact for which the function returns nothing (`null`, `undefined`,
     * `false` or `''`) does not show. A column in edit keeps its name and its field.
     */
    stackLabel?: boolean | string | ((value: ReactNode, row: T) => ReactNode)
    /**
     * Makes the cells of the column editable, in a table with `editing`. It gives the editor, its start value
     * and the save, which runs separately for each cell. In a stacked card, the line of the column is a field
     * for the edit.
     */
    edit?: DataCellEdit<T>
}

/** One item in the menu of a row, or a line between groups of items. */
export type DataAction =
    | {
          id: string
          label: string
          icon?: ReactNode
          destructive?: boolean
          disabled?: boolean
          /**
           * Why the user cannot do the action now. With a reason, the action is disabled. The reason shows
           * below its entry in the menu, and in the tooltip of its button on the row.
           */
          reason?: ReactNode
          /**
           * Also shows the action as a button on the row, in the way of the table's `inlineActions`. `true`
           * shows only the icon, so the action needs one. `label` shows the label, beside the icon if there
           * is one.
           */
          inline?: boolean | 'label'
          onSelect: () => void
      }
    | { id: string; separator: true }

/** A row that `DataTable` must bring into view, by its key. With `open`, the table also opens it. */
export interface DataReveal {
    key: string
    open?: boolean
    /**
     * With `false`, the table scrolls to the row and makes it active, but does not move the focus. Use it for
     * a row that the user picks elsewhere, such as on a map.
     */
    focus?: boolean
}

export interface DataSort {
    column: string
    direction: 'asc' | 'desc'
}

/**
 * The words of a data table, in English unless an app gives its own. The text before the message of a refused
 * cell is by default the English of the mark. The heading and Try again of a failed read are by default the
 * English of `PageState`.
 */
export interface DataTableWords
    extends Partial<IssueWords>, Partial<Pick<PageStateWords, 'refused' | 'missing' | 'unreachable' | 'retry'>> {
    columns: string
    actions: string
    tableView: string
    gridView: string
    sort: string
    unsorted: string
    ascending: string
    descending: string
    rows: (count: number) => string
    /** The count in the bar while there can be more rows to load. */
    loaded: (count: number) => string
    /** The text of the pager for the rows on the page: `1–50 of 10,000`. */
    range: (from: number, to: number, total: number) => string
    page: (page: number, pages: number) => string
    perPage: string
    firstPage: string
    previousPage: string
    nextPage: string
    lastPage: string
    selected: (count: number) => string
    clear: string
    /** The accessible name of the selection bar. */
    selection: string
    selectAll: string
    /** The button in the bar that selects every row on every page. It shows after the user selects a page. */
    selectEvery: (count: number) => string
    allSelected: (count: number) => string
    selectRow: string
    expand: string
    collapse: string
    /**
     * The button that loads more rows, with `loadMore="button"`. The argument is the number of rows in the
     * next load, when the app gives it.
     */
    loadMore: (count: number | undefined) => string
    /** The control of a branch while its children load. */
    loadingChildren: string
    /** The resize handle of a column. */
    resize: (column: string) => string
    /** The buttons in the column menu that move a column earlier or later in the table. */
    moveUp: (column: string) => string
    moveDown: (column: string) => string
    empty: string
    /** The checkbox in the head of a group, which selects every row in the group. */
    selectGroup: string
    /** The fold button in the head of a group. The argument tells whether the group is folded now. */
    foldGroup: (folded: boolean) => string
    /** The number of rows in the head of a group: `12`, or `12 runs`. */
    groupCount: (count: number) => string
    /** The spinner of a cell during its save. */
    saving: string
    /** The text for a refused save when the error of the app has no message. */
    saveFailed: string
    /** The text of a number cell when the typed text is not a number. */
    notNumber: string
    /** The grip of a row, with `onReorder`: what it moves. */
    moveRow: (row: string) => string
    /** The announcement after a row moves from the keyboard, for a screen reader. The new place counts from 1. */
    rowMoved: (row: string, place: number, count: number) => string
}

/** The table's words in each locale an app has drawn it in: its English words in that locale's figures, under the same ids. */
const LOCALE_PARTS = new Map<string, WordsPart<DataTableWords>>()

/** Where a catalog holds a data table's words in `locale`, the English left untranslated written in its figures. */
function dataTablePart(locale: string): WordsPart<DataTableWords> {
    if (locale === 'en-US') return DATA_TABLE_PART
    let part = LOCALE_PARTS.get(locale)
    if (part === undefined) {
        part = { ...DATA_TABLE_PART, words: dataTableWords(locale) }
        LOCALE_PARTS.set(locale, part)
    }
    return part
}

/** A row on the screen: its place in the tree, and whether it has children and shows them. */
export interface FlatRow<T> {
    row: T
    key: string
    depth: number
    parent: string | undefined
    branch: boolean
    open: boolean
    /** The row is open, but its children are not known yet. */
    waiting: boolean
}

/** The top-level rows with the same group key, in their given order. */
export interface RowGroup<T> {
    key: string
    rows: readonly T[]
}

/** The head of a group on the screen: its rows, whether it is folded, and the rows to draw when it is not. */
export interface GroupHead<T> extends RowGroup<T> {
    head: true
    folded: boolean
    entries: FlatRow<T>[]
}

/** The line below an open branch whose children did not load. It lets the user try again. */
export interface RefusedLine<T> {
    refused: true
    key: string
    /** The branch whose load failed. */
    entry: FlatRow<T>
}

/** A line of a table: the head of a group, a row, or the line below a branch whose children did not load. */
export type TableLine<T> = GroupHead<T> | FlatRow<T> | RefusedLine<T>

/** The room a row's grip takes at the start of its first cell, with `onReorder`. */
const GRIP = '1.375rem'

/** The part of a document's fonts that a table uses: a promise for when all fonts are loaded, and an event for each load. */
export interface FontLoads {
    ready: Promise<unknown>
    addEventListener: (type: 'loadingdone', listener: () => void) => void
    removeEventListener: (type: 'loadingdone', listener: () => void) => void
}

type Deferred = typeof import('./table-deferred')
let deferredLoad: Promise<Deferred> | undefined

/** Fetches `./table-deferred` once for every table; a failed fetch is tried again on the next ask. */
function loadDeferred(): Promise<Deferred> {
    deferredLoad ??= import('./table-deferred').catch((error: unknown) => {
        deferredLoad = undefined
        throw error
    })
    return deferredLoad
}

/**
 * Starts a watch from `./table-deferred` once it has loaded, so a table with no content column
 * never fetches it. Returns the function that stops the watch, or keeps it from starting.
 */
function watching(start: (watch: Deferred) => () => void): () => void {
    let live = true
    let stop: (() => void) | undefined
    loadDeferred().then(
        (watch) => {
            if (live) stop = start(watch)
        },
        () => undefined,
    )
    return () => {
        live = false
        stop?.()
    }
}

/** `./table-deferred` once it has loaded, fetched after the first paint once `wanted`; undefined until then. */
const useDeferred = layer(loadDeferred)

export interface TableCellFillProps {
    children?: ReactNode
    /** Whether the text wraps. Without it, the text is on one line and is cut at the end. */
    wrap?: boolean
}

/**
 * A part of a cell that takes the width of its column but does not make the column wider. An example is a
 * description below a code in a `content` column. The width of the column comes from its other content, its
 * `minWidth` or the widest column in its group. This part fills that width, and is cut at its end. The
 * measurement of a column ignores every element with `data-measure="skip"`, as this part has.
 */
export function TableCellFill({ children, wrap = false }: TableCellFillProps) {
    return (
        <span data-measure="skip" className={cn('block w-0 min-w-full', wrap ? 'break-words' : 'truncate')}>
            {children}
        </span>
    )
}

interface WidthGroup {
    widest: Readonly<Record<string, number>>
    report: (table: string, widths: Readonly<Record<string, number>> | undefined) => void
}

const WidthGroupContext = createContext<WidthGroup | undefined>(undefined)

export interface DataTableGroupProps {
    children: ReactNode
}

/**
 * Aligns the `content` columns of several tables with the same columns, such as one listing in separate
 * sections. Each such column is as wide as its widest measured width in all the tables of the group. The `id`
 * of a column identifies it in each table.
 */
export function DataTableGroup({ children }: DataTableGroupProps) {
    const [tables, setTables] = useState<Readonly<Record<string, Readonly<Record<string, number>>>>>({})
    const report = useCallback((table: string, widths: Readonly<Record<string, number>> | undefined) => {
        setTables((before) => {
            if (widths === undefined) {
                if (!(table in before)) return before
                const { [table]: _gone, ...rest } = before
                return rest
            }
            const was = before[table]
            const same =
                was !== undefined &&
                Object.keys(was).length === Object.keys(widths).length &&
                Object.entries(widths).every(([id, width]) => was[id] === width)
            return same ? before : { ...before, [table]: widths }
        })
    }, [])
    const group = useMemo(() => ({ widest: widestOf(Object.values(tables)), report }), [tables, report])
    return <WidthGroupContext value={group}>{children}</WidthGroupContext>
}

/** The effect of a key in the head row: the next current head, a new order for the current head, a return to the rows, or nothing. */
export type HeadStep = { head: string } | { sort: string } | 'rows' | 'stay'

/** The values that decide whether a table asks for more rows. */
export interface MoreAsked {
    /** There are more rows than those given. */
    hasMore: boolean
    /** Rows load now, or the last read failed. */
    busy: boolean
    /** The user asks for more with the Load more button. */
    byButton: boolean
    /** The end of the loaded rows is near the view. */
    nearEnd: boolean
    /** The scroll position of the table's earlier place, while the table still returns to it. */
    seeking?: number
    /** The maximum scroll position of the loaded rows. */
    reach: number
}

/** The view of the scroller of the rows: its scroll position, the height and width of its view, and the full height of its content. */
export interface ScrollView {
    top: number
    height: number
    width: number
    full: number
}

/** What a table knows of its rows. Together with a view, it decides whether the table asks for more. */
export interface MoreRows {
    hasMore: boolean
    /** Rows load now, or the last read failed. */
    busy: boolean
    /** The user asks for more with the Load more button. */
    byButton: boolean
    /** The end of the rows, when each row is one line tall. It is undefined when the table draws all rows and measures their end. */
    end?: number
    /** The distance from the end, in pixels, that counts as near. */
    margin: number
    /** The scroll position of the table's earlier place, while the table returns to it. */
    seeking?: number
}

/**
 * The values that decide which lines a table draws for its view: the height of a line, the number of lines
 * past the view, and the number of all lines.
 */
export interface LineWindow {
    lineHeight: number
    /** The number of lines to draw above and below those in view. */
    over: number
    /** The table draws every line, at its own height. */
    whole: boolean
    lines: number
}

/** What a table shows at one time: its page, its page size and its view. */
export interface PageShown {
    page: number
    pageSize: number
    view: string
}

const NO_REFUSALS: ReadonlyMap<string, string | number | undefined> = new Map()

/** `held` without `keys`; the same map when it holds none of them. */
function forget<V>(held: ReadonlyMap<string, V>, keys: readonly string[]): ReadonlyMap<string, V> {
    if (!keys.some((key) => held.has(key))) return held
    const next = new Map(held)
    for (const key of keys) next.delete(key)
    return next
}

/** The children that a branch loaded with `loadChildren`, together with the version of the row at that time. */
export interface LoadedChildren<T> {
    children: readonly T[]
    version: string | number | undefined
}

/** A value its owner may hold, or the table holds itself when the owner passes none. */
function useHeld<V>(value: V | undefined, initial: V, onChange?: (value: V) => void): [V, (value: V) => void] {
    const [own, setOwn] = useState(initial)
    const held = value === undefined ? own : value
    const set = useCallback(
        (next: V) => {
            if (value === undefined) setOwn(next)
            onChange?.(next)
        },
        [value, onChange],
    )
    return [held, set]
}

const EMPTY: ReadonlySet<string> = new Set()
const NO_ORDER: readonly string[] = []
const NO_CHILDREN: ReadonlyMap<string, LoadedChildren<unknown>> = new Map()
const CHECK = '2.5rem'
/** The widths of the bars a placeholder row draws, taken in turn so the rows on their way do not line up. */
const PLACEHOLDER_WIDTHS = ['w-2/5', 'w-1/2', 'w-1/3', 'w-3/5']
/** The heights of a listed placeholder's title, of each of its lines and of a bar, in pixels. */
const LISTED_TITLE = 20
const LISTED_LINE = 16
const LISTED_BAR = 10
/** Rows drawn above and below the visible ones, so a quick scroll does not show blank space. */
const OVERSCAN = 8
/** The space between cards, and around them, in pixels. */
const GAP = 16
/** The height of a stacked card's line that holds a field to edit in, in pixels, until `STACK_EDIT_HEIGHT` is measured. */
const STACK_EDIT_LINE = 36
const NO_EDITS: ReadonlyMap<string, CellEdit> = new Map()
/** A muted row's content, dimmed as a control that is off is: a table row's cells, keeping their grounds, and a listed row's lines. */
const MUTED_CELLS = '[&>[data-track]>*]:opacity-60'
const MUTED_ITEM = '*:opacity-60'
/** The room a sort arrow takes beside a head's name: its 14 px icon and the 4 px gap before it. */
const SORT_ARROW_ROOM = 18

/** How far after the start of its row the menu that a key asked for opens, in px. */
const ROW_MENU_INSET = 16

/** The end cell's track while its labelled actions are measured, apart from any column's id. */
const END_TRACK = ' actions'

/** A column's name in its head: wrapped between words onto a second line, and cut only past that or within a word too wide. */
const HEAD_NAME = 'line-clamp-2 min-w-0 text-ellipsis'

/** The look of a row. `muted` makes it dim, such as for a disabled account. The status tones tint it. */
export type DataRowTone = 'muted' | 'critical' | 'warning'

/** A toned row's ground: the status tones mixed into the card, opaque so a pinned cell keeps it as rows scroll under. */
const TONE_GROUND: Record<Exclude<DataRowTone, 'muted'>, string> = {
    critical: 'bg-[color-mix(in_oklab,var(--critical)_8%,var(--card))]',
    warning: 'bg-[color-mix(in_oklab,var(--warning)_10%,var(--card))]',
}

export interface DataTableProps<T> {
    columns: DataColumn<T>[]
    rows: readonly T[]
    rowKey: (row: T) => string
    /** The children of a row. A row with children has a control to open it. */
    childRows?: (row: T) => readonly T[] | undefined
    /** Whether a row has children that are not loaded yet. The user can open such a row, and `loadChildren` gets the children. */
    hasChildren?: (row: T) => boolean
    /**
     * Loads the children of a branch when it first opens and `childRows` does not give them. The table keeps
     * the children. If the load fails, the branch closes again.
     */
    loadChildren?: (row: T) => Promise<readonly T[]>
    /**
     * The version of a row's children, such as a count or the time of their last change. When it changes, the
     * table drops the children from `loadChildren`, and an open branch loads them again. Thus the table shows
     * a move, a new name or a delete among them.
     */
    childrenVersion?: (row: T) => string | number | undefined
    /**
     * The detail of a row, which shows below it across the width of the table when the row is open. Use it
     * for example for the fields of a record that are not more rows. Return `undefined` or `null` for a row
     * without a detail. A row with a detail opens and closes as a branch does, and `expanded` holds its
     * state.
     */
    detail?: (row: T) => ReactNode
    /**
     * Whether a row has a `detail`, and thus a control that opens it. With this function, the table calls
     * `detail` only for open rows, so `detail` can be slow. Without it, the table calls `detail` for every
     * row.
     */
    hasDetail?: (row: T) => boolean
    /**
     * The accessible name and the tooltip of the control that opens or closes a row, such as
     * `Show the tokens of ada`. The default is `words.expand` and `words.collapse`.
     */
    expandLabel?: (row: T, open: boolean) => string
    /**
     * The look of a row. `muted` makes its content dim, such as for a disabled account or a revoked token.
     * `critical` and `warning` tint its ground in the tone of the status. The selection and the hover tint
     * show on top of both.
     */
    rowTone?: (row: T) => DataRowTone | undefined
    expanded?: ReadonlySet<string>
    defaultExpanded?: ReadonlySet<string>
    onExpandedChange?: (expanded: ReadonlySet<string>) => void
    /**
     * Brings a row into view, such as one from a search result. The branches above it open, its group unfolds
     * and its page shows. The table scrolls to it, makes it the active row and takes the focus. With
     * `focus: false`, the focus does not move. With `open`, the row itself also opens, with its detail or its
     * children.
     *
     * As with `reveal` in `CodeEditor`, each new object reveals one time. Thus keep the object in state or in
     * a constant, and do not write it inline. A key that no row has waits until a row with it arrives.
     */
    reveal?: DataReveal | null
    sort?: DataSort | null
    defaultSort?: DataSort | null
    onSortChange?: (sort: DataSort | null) => void
    /** The app sorts the rows itself, such as on a server. The table only shows and reports the sort. */
    manualSort?: boolean
    /** Gives each row a checkbox to select it, and the head a checkbox for all the rows. */
    selectable?: boolean
    selected?: ReadonlySet<string>
    defaultSelected?: ReadonlySet<string>
    onSelectedChange?: (selection: ReadonlySet<string>) => void
    /** The actions in the bar for the selected rows. `clear` empties the selection. */
    bulkActions?: (selection: ReadonlySet<string>, clear: () => void) => ReactNode
    hiddenColumns?: ReadonlySet<string>
    defaultHiddenColumns?: ReadonlySet<string>
    onHiddenColumnsChange?: (hidden: ReadonlySet<string>) => void
    /**
     * The ids of the columns in the order on the screen, which the column menu sets. A column that is not in
     * the list follows in its given order, and the first column stays first.
     */
    columnOrder?: readonly string[]
    defaultColumnOrder?: readonly string[]
    onColumnOrderChange?: (order: readonly string[]) => void
    /** Called on a press on a row, or on Enter, for example to show the row in a side panel. */
    onOpen?: (row: T) => void
    /** Whether a row shows elsewhere. The table draws it as chosen. */
    opened?: (row: T) => boolean
    /**
     * Adds a chevron at the end of every row. It says that a press (`onOpen`) goes from the list to the row's
     * own page, and does not show the row beside the list.
     */
    chevron?: boolean
    /**
     * The items in the menu of a row. The menu opens from the button at the end of the row, or on a
     * right-click at any point on it. For the active row, Shift+F10 or the menu key also opens it.
     */
    rowActions?: (row: T) => DataAction[]
    /**
     * When the menu button at the end of a row shows: always, only while the pointer is over the row, or
     * never. With never, the menu opens only on a right-click, Shift+F10 or the menu key.
     */
    actionButton?: 'always' | 'hover' | 'none'
    /**
     * When the actions on a row (`inline`) show. With `hover`, they show only while the pointer is over the
     * row or the focus is in it. With `always`, they are for a table whose rows each exist for an action. A
     * stacked row then also shows them, before its menu, so the action needs only one press on a phone.
     */
    inlineActions?: 'hover' | 'always'
    /** The icon of the menu button. */
    actionIcon?: ReactNode
    /**
     * The search field, which is first in the bar. The bar sets its size: a fixed width beside the count, and
     * the full width of a narrow table.
     */
    search?: ReactNode
    /**
     * The table's own search: the text that finds a row, such as its name and code. The bar then has a search
     * field of the table. The table shows only the rows whose text contains every typed word, in any case.
     * The search does not include the children of a tree. An app that holds the query itself gives `search`
     * instead.
     */
    searchBy?: (row: T) => string
    /**
     * The props of the table's own search field, with `searchBy`: its placeholder ("Search" by default), its
     * label, its words and its `/` key.
     */
    searchField?: Omit<SearchFieldProps, 'value' | 'onValueChange'>
    /**
     * The content of the bar when nothing is selected, such as filters. With a `search`, it is on a separate
     * line below the search and wraps from the left edge. Without one, it is before the count, and on a
     * separate line below the count in a narrow table.
     */
    toolbar?: ReactNode
    /** The count in the bar, when the given rows are not all the rows. */
    total?: number
    /**
     * Shows the rows in pages, with a pager at the foot. With `client`, the table sorts all the rows and
     * shows one page of them. With `server`, the given rows are the page and `total` counts all the rows. The
     * app then sorts (with `manualSort`) and loads each page that the table asks for.
     */
    paging?: 'client' | 'server'
    /** The current page, counted from 0. */
    page?: number
    defaultPage?: number
    onPageChange?: (page: number) => void
    pageSize?: number
    defaultPageSize?: number
    onPageSizeChange?: (size: number) => void
    /** The page sizes in the pager. */
    pageSizes?: number[]
    /**
     * There are more rows than those given. The table asks for them with `onLoadMore` near the end, or from
     * the button with `loadMore="button"`.
     */
    hasMore?: boolean
    /**
     * How the table asks for more rows while `hasMore`. `end`, the default, asks near the end of the loaded
     * rows. `button` shows a Load more button after the last row, for a list where the user decides.
     */
    loadMore?: 'end' | 'button'
    /** The number of rows in the next load, for the Load more button. */
    loadMoreCount?: number
    /**
     * The rows load now. Placeholder rows show at the end, or fill the table below its heads when there are
     * no rows yet. This is the only loading look of the table. The heads, the bar and the frame stay in
     * place, so nothing moves when the rows arrive. Never put a listing in a `PageState` for its loading.
     */
    loading?: boolean
    /**
     * Why the rows could not load: the message of the server, or a sentence in its place. While there is an
     * error and no `loading`, the failure shows in place of the rows, below the heads. Its heading comes from
     * the answer of the server (`status`), as in `PageState`, and `onRetry` adds Try again. The bar and the
     * frame stay in place. The words of the heading are `words.refused`, `missing`, `unreachable` and
     * `retry`.
     */
    error?: ReactNode
    /** The answer of the server to the failed read: an HTTP status, or `unreachable` for no answer. */
    status?: ReadOutcome | null
    /** Each failure that the refusal names, in a list below its diagnostic, such as the errors of a problem document. */
    problems?: readonly ReactNode[]
    /** Reads the rows again, from Try again below a failure. */
    onRetry?: () => void
    onLoadMore?: () => void
    /**
     * Keeps the scroll position of the rows under this key for the session, as `useScrollMemory` does. A
     * table with the same key restores it. A table that draws only the rows in view draws them at that place.
     *
     * While the place is past the loaded rows (`hasMore`), the table asks for more through `onLoadMore`, also
     * with the button. It stops when the rows reach the place, when the user scrolls, or after ten seconds.
     * Use this for a table that scrolls itself. For a table that is drawn in full in a page that scrolls, the
     * page keeps the position.
     */
    scrollKey?: string
    /** The element in which the rows scroll, for the app's own scroll memory or jump. */
    scrollerRef?: Ref<HTMLDivElement>
    /**
     * With server pages, the app itself selects every row on every page, because the table has only the
     * current page. With this function, the bar offers this after the user selects the current page.
     */
    onSelectAllPages?: () => void
    /**
     * With server pages, tells that the app has selected every row on every page after `onSelectAllPages`.
     * The bar then says that all are selected, and no longer offers it. The app must set it to false when the
     * selection changes, such as by Clear.
     */
    allPagesSelected?: boolean
    /**
     * Draws a row as a card, for the grid view. With it, the bar offers table and grid. Cards keep the
     * selection, the menus, the sort, the pages and the loading of the table. For a tree, the cards are the
     * rows that are open in it.
     */
    card?: (row: T) => ReactNode
    view?: 'table' | 'grid'
    defaultView?: 'table' | 'grid'
    onViewChange?: (view: 'table' | 'grid') => void
    /** The minimum width of a card. The cards share the width that is left on their line. */
    cardWidth?: string
    /** The height of every card. It is the same for all, so that the grid draws only the cards in view. */
    cardHeight?: string
    /**
     * The width, in pixels or as a CSS length such as `64rem`, below which the table shows each row as a
     * card. The box must also be narrower than `minWidth`. In a card, the first column is the title, and each
     * other column is a line with its name. A table whose columns fit stays a table, so a small panel on a
     * wide screen keeps its rows.
     *
     * The width is that of the table's own box, and never of the window, so the table works in any container.
     * With `false`, the table stays a table and scrolls sideways. The default is 576 for a table. For a list
     * it is 480, the width of a phone. A list also stacks when its columns no longer fit. Thus a list in a
     * narrow panel on a wide screen keeps its rows while they fit.
     */
    stackBelow?: number | string | false
    /**
     * The minimum width of the columns before the table scrolls sideways. It is never less than the minimum
     * widths of the columns, and these include the measured width of a `content` column.
     *
     * With `auto`, it is only the minimum widths of the columns. The table then stacks below `stackBelow` or
     * when its columns no longer fit, and never scrolls sideways, which is right for a listing. The default
     * is `48rem` for a table and `auto` for a list.
     */
    minWidth?: string
    /**
     * How stacked rows show their columns.
     *
     * - `labeled`: each column is on a separate line after its name, and an editable one is a field.
     * - `compact`: the title is the main line, with any `lead` columns before it. All the other columns are
     *   in one quiet line of details below it. An editable value opens its editor on a press, in the place of
     *   its line. Use it for a list of short items on a phone, such as tasks.
     */
    stackLayout?: 'labeled' | 'compact'
    /**
     * How an editable table marks its active cell while it has the focus. `underline` (the default) is a line
     * in the focus color below the cell. The others are `ring`, `soft` and `row`, which gives the row of the
     * cell a light ground.
     */
    cellFocus?: CellFocus
    /** With `auto`, a row grows to fit its tallest cell. The table then draws every row, and not only those in view. */
    rowHeight?: 'fixed' | 'auto'
    /** Whether the user can resize the columns by the edges of their heads. */
    resizable?: boolean
    /** Whether the columns menu can move columns up and down. With `false`, it can only show and hide them. */
    reorderable?: boolean
    /**
     * Lets the user put the rows in order. A grip at the start of each row, or of each card while the rows
     * are stacked, drags the row. A finger must hold it for a moment first, and a line shows where the row
     * lands. Alt (Option) with the up and down arrows moves the active row by a place.
     *
     * Called with the old place `from` and the new place, both among `rows` as given. The user can move rows
     * only while they are in their given order: not sorted, not grouped and not a tree. The drag engine loads
     * only for a table with this function.
     */
    onReorder?: (from: number, to: number) => void
    /** The name of a row for its grip, and for a screen reader during a move. The default is the key of the row. */
    rowLabel?: (row: T) => string
    /** The name of the table for a screen reader, such as Jobs. It is the accessible name of the grid. */
    label?: string
    /**
     * The drag kind of the rows, for targets outside the table, such as the folders of a tree. Without it,
     * only the table itself accepts them.
     *
     * With it, the user can drag the rows by their grips to such targets. This also works when the rows do
     * not reorder here: sorted, filtered or with no `onReorder`. A line shows where they land only while they
     * can reorder. The rows of a grouped table or a tree do not drag out.
     */
    dragKind?: string
    /** The widths in pixels, by column id. A column without one keeps its own `width`. */
    columnWidths?: Readonly<Record<string, number>>
    defaultColumnWidths?: Readonly<Record<string, number>>
    onColumnWidthsChange?: (widths: Readonly<Record<string, number>>) => void
    /**
     * `list` is the look of a short listing. There is no bar above the head while nothing is selected, unless
     * there is a search (`search` or `searchBy`) or a `toolbar`.
     */
    variant?: 'table' | 'list'
    /**
     * Whether the bar above the head shows while nothing is selected. By default, a table has one, and a list
     * has one only with a `search` or a `toolbar`. An empty table without these has none, because its bar
     * would hold only the columns button. Use `false` for a table that only shows its rows, such as a
     * scorecard. With `true`, an empty table also has the bar.
     */
    bar?: boolean
    /** A line at the foot, such as the number of loaded rows. */
    foot?: ReactNode
    /**
     * The content of a table with no rows. A sentence shows as the table's own line. A node can be an `Empty`
     * with an icon and an action, for example. The content shows without the column heads. The heads stay if
     * the bar has a `search` or a `toolbar`, because its filters can be the reason that the table is empty.
     * The default is `words.empty`, below the column heads.
     */
    empty?: ReactNode
    /** Tints the row under the pointer. */
    hover?: boolean
    /**
     * Shows the column names above the rows. Turn it off for a listing whose rows need no names. The listing
     * then sorts from a menu in its bar.
     */
    columnHeads?: boolean
    /** Groups the top-level rows below group heads, by a field of the row or a key made from it. */
    groupBy?: (keyof T & string) | ((row: T) => string)
    /** The label in the head of a group. The default is the key of the group. */
    groupLabel?: (key: string, rows: readonly T[]) => ReactNode
    /** The group keys that come first, in this order. The others follow in the order of their first row. */
    groupOrder?: readonly string[]
    /** The keys of the folded groups. */
    foldedGroups?: ReadonlySet<string>
    defaultFoldedGroups?: ReadonlySet<string>
    onFoldedGroupsChange?: (folded: ReadonlySet<string>) => void
    /** Draws the table's own border and corners. Turn it off for a table in another frame. */
    framed?: boolean
    /**
     * Lets the user edit the cells of columns with `edit`. Give `tableEditing` from
     * `@winterop-com/sokkel-ui/table-editing`. Without it no cell is editable, and the table does not include
     * the code of the editors.
     */
    editing?: TableEditing
    words?: Partial<DataTableWords>
    className?: string
}

/**
 * A table for any number of rows, with sort, selection, tree, edit and keyboard support. It also has a bulk
 * bar, a column menu and column widths. It draws only the rows in view, so fifty thousand rows scroll as
 * smoothly as fifty.
 *
 * **Rows and heads.** Rows are one line, at the row height of the density. With `rowHeight="auto"`, a row
 * grows to its tallest cell. The table then draws every row, so use this for listings of a few hundred rows.
 * The head stays in place while the rows scroll, and the first column stays in place while they scroll
 * sideways.
 *
 * **Columns.** The right edge of each column head resizes its column, as the edge of a panel does. The user
 * drags it or moves it with the arrows. A double click or Enter restores the width. A column with a fraction
 * as its size gets a size in pixels after a drag. `resizable={false}`, or `resizable: false` on a column,
 * turns this off. Phones and stacked cards have no handles.
 *
 * The columns menu in the bar shows, hides and moves the columns after the first. The first column stays
 * first, as the title of each row. With `reorderable={false}`, the menu only shows and hides columns. A
 * column with a `sortValue` sorts from its head: up, down, then the given order.
 *
 * Columns with a `band` have band heads above their own. Neighbors with the same band share one, and a rule
 * marks where each band starts and ends. An example is the options of a split below the options of a smaller
 * one. In a stacked card, the name of a column is its band and its header.
 *
 * **Selection.** With `selectable`, each row has a checkbox. Shift with a press selects a range, and Ctrl or
 * Command with a press at any point on a row selects that row. When there is a selection, the bar above shows
 * the count and `bulkActions`.
 *
 * Without `selectable`, a plain click, Enter or Space picks a row with `onOpen`. The table marks the row from
 * `opened` as selected, for a list beside its detail.
 *
 * **Tree.** With `childRows`, a row with children opens and closes. Children sort among themselves, and the
 * selection of a row selects its full branch. With `hasChildren` and `loadChildren`, the children of a branch
 * load when it first opens, with a spinner in its control until they arrive.
 *
 * **Keyboard.** The arrow keys move through the rows, Space selects, and Enter opens. Right and Left open and
 * close a branch. The table is one tab stop. Up from the first row goes to the head row. There, Left and
 * Right go to a sortable head, and Enter or Space changes its order (up, down, then as given). Down goes back
 * to the rows.
 *
 * Shift+F10 or the menu key opens the menu of the active row. Escape or a choice gives the focus back to the
 * table. The focus stays on the table while the keys move the active row. The grid names that row to a screen
 * reader, and `label` gives the name of the table.
 *
 * **Detail.** With `detail`, a row opens a free-form detail below it, across the width of the table. An
 * example is the fields of a record with their documentation. For more rows of the same shape, use
 * `childRows`. The detail opens from the same control as a branch. Right and Left open and close it, and
 * `expanded` holds its state too.
 *
 * Without `onOpen`, a press or Enter on such a row also opens and closes it. Stacked rows show the detail
 * below their card, but the cards of the grid view do not. A table with details draws every row, because it
 * does not know their heights before that.
 *
 * **List.** `variant="list"` is the look of a short listing. There is no bar above the head until rows are
 * selected, except with a `search` or a `toolbar`. The column names are the head of the box, with a gap
 * between the columns in place of padding. In a narrow box, it is a plain list with dividers, and each row is
 * as tall as its lines. A `foot` line can show what the bar would have.
 *
 * **Groups.** With `groupBy`, the rows are below group heads. Each head has its label, its count and the
 * `aggregate` of each column for its rows. A press on a head folds the group. Rows sort within their group,
 * and the checkbox in a head selects the full group. Groups work in a table that is drawn in full or scrolls,
 * but not in one with pages. In the grid view, the cards of each group are below its head.
 *
 * **Edit.** With `editing` (`tableEditing` from `@winterop-com/sokkel-ui/table-editing`), a column with
 * `edit` has editable cells. Each cell saves separately through the `save` of its column.
 *
 * - The arrows then move between cells and rows, and the active cell has a ring while the table has the
 *   focus.
 * - Enter, F2, a double click or a press on the active cell opens its editor. A typed character opens it with
 *   that character.
 * - In the editor, Enter saves and moves down. Tab saves and moves to the next editable cell, or with Shift
 *   to the one before. Escape discards the edit. A move out of the editor saves.
 * - During a save, the cell shows the new value with a spinner. A refusal marks the cell and keeps the typed
 *   value. The editor stays open for a value that is not valid, or that `validate` refuses.
 * - The key of the row holds each edit, so a scroll, a sort or a change of page does not lose it.
 * - In a stacked card, the line of an editable column is a field that opens on a press.
 *
 * A table without `editing` does not include this code.
 *
 * **Reveal.** `reveal` brings a row into view by its key, such as a choice from a search. The branches above
 * it open, its group unfolds and its page shows. The table then scrolls to it, virtualized or not, makes it
 * the active row and takes the focus. With `open`, the row's own detail or children also open.
 *
 * **State.** The table controls the sort, the selection, the open branches, the folded groups, the hidden
 * columns, and the order and widths of the columns. For each of these, the app can pass the value and handle
 * the change instead. A saved view (`SavedViews`) controls them from outside.
 *
 * **Bar.** The bar above the head has the `search` and the tools from `toolbar`, then the count, the sort and
 * the view switch. An empty table whose bar would have only the columns button draws no bar. `searchBy` gives
 * the table its own search, with its field in the bar, for an app that keeps no query. With a search, the
 * search and the count share the first line. The tools are on a separate line below it, and wrap from the
 * left edge.
 *
 * **Stacked cards.** When the rows stack as cards, the `stack` of each column sets how it shows:
 *
 * - a line, with its name, or without it with `stackLabel: false`
 * - a primary value on several lines below the title
 * - a secondary fact on the last line of the card
 * - a lead before the title, such as a checkbox that marks a row as complete
 *
 * `stackLayout="compact"` shows a stacked row as its leads and its title above one quiet line of all the
 * other columns. Use it for a list of short items on a phone. An editable value there opens its editor on a
 * press, in the place of its line. The rows of a stacked list keep their checkbox and their menu.
 *
 * **Empty, loading and failed.** With no rows, the table shows `empty`. This is a sentence, or a node such as
 * an `Empty` with an icon and an action. While `loading`, it draws placeholder rows below its heads, which is
 * its only loading look. When the rows are stacked, the placeholders have the form of its cards or list rows.
 * A failed read (`error`, with `status` and `onRetry`) shows in place of the rows, as in `PageState`, and the
 * heads and the bar stay.
 *
 * **Scroll position.** A table that scrolls itself keeps its place with `scrollKey`, as `useScrollMemory`
 * does for a page. When the user returns to a long listing, it draws the rows at the earlier place. While
 * that place is past the loaded rows, the table asks for more until they reach it, with both ways to load
 * more. `scrollerRef` gives the app the element in which the rows scroll.
 *
 * **Frame.** The table draws its own box, a border with round corners. `framed={false}` removes both, for a
 * table in a panel or a card that already has a frame.
 */
export function DataTable<T>({
    columns,
    rows: givenRows,
    rowKey,
    childRows,
    hasChildren,
    loadChildren,
    childrenVersion,
    detail,
    hasDetail: givenHasDetail,
    expandLabel,
    rowTone,
    expanded: expandedValue,
    defaultExpanded = EMPTY,
    onExpandedChange,
    reveal,
    sort: sortValue,
    defaultSort = null,
    onSortChange,
    manualSort = false,
    selectable = false,
    selected: selectionValue,
    defaultSelected = EMPTY,
    onSelectedChange,
    bulkActions,
    hiddenColumns: hiddenValue,
    defaultHiddenColumns = EMPTY,
    onHiddenColumnsChange,
    columnOrder: orderValue,
    defaultColumnOrder = NO_ORDER,
    onColumnOrderChange,
    onOpen,
    opened,
    chevron = false,
    rowActions,
    actionButton = 'always',
    inlineActions = 'hover',
    actionIcon = <EllipsisIcon />,
    search: givenSearch,
    searchBy,
    searchField,
    toolbar,
    total,
    paging,
    page: pageValue,
    defaultPage = 0,
    onPageChange,
    pageSize: pageSizeValue,
    defaultPageSize = 50,
    onPageSizeChange,
    pageSizes = [25, 50, 100],
    hasMore = false,
    loadMore = 'end',
    loadMoreCount,
    loading = false,
    error,
    status,
    problems,
    onRetry,
    onLoadMore,
    scrollKey,
    scrollerRef,
    onSelectAllPages,
    allPagesSelected = false,
    card,
    view: viewValue,
    defaultView = 'table',
    onViewChange,
    cardWidth = '12rem',
    cardHeight = '16rem',
    stackBelow: ownStackBelow,
    stackLayout = 'labeled',
    cellFocus = 'underline',
    minWidth: ownMinWidth,
    rowHeight: rowSizing = 'fixed',
    resizable = true,
    reorderable = true,
    onReorder,
    rowLabel,
    label,
    dragKind,
    columnWidths: widthsValue,
    defaultColumnWidths = NO_WIDTHS,
    onColumnWidthsChange,
    variant = 'table',
    bar,
    foot,
    empty,
    hover = true,
    columnHeads = true,
    groupBy,
    groupLabel,
    groupOrder,
    foldedGroups: foldedValue,
    defaultFoldedGroups = EMPTY,
    onFoldedGroupsChange,
    framed = true,
    editing,
    words: ownWords,
    className,
}: DataTableProps<T>) {
    const locale = useLocale()
    const words = useWords(dataTablePart(locale), ownWords)
    const pageState = useWords(PAGE_STATE_PART)
    const editWords = useWords(EDIT_PART)
    // The table's own search, fetched once it has a `searchBy`: its field, and the rows cut to those whose text holds every word typed.
    const [query, setQuery] = useState('')
    const ownSearch = searchBy !== undefined && givenSearch === undefined
    const finder = useTableParts(ownSearch)
    const rows = useMemo(
        () => (finder === undefined || searchBy === undefined ? givenRows : finder.searchRows(givenRows, searchBy, query)),
        [finder, givenRows, searchBy, query],
    )
    const search =
        givenSearch ?? (finder === undefined ? undefined : <finder.SearchField {...searchField} value={query} onValueChange={setQuery} />)
    // The bar keeps its place for the own search while its field is on its way.
    const searched = search !== undefined || searchBy !== undefined
    // A failed read stands in place of the rows, unless they are being read again.
    const failed = error !== undefined && error !== null && error !== false && !loading
    const [sort, setSort] = useHeld(sortValue, defaultSort, onSortChange)
    const [selection, setSelection] = useHeld(selectionValue, defaultSelected, onSelectedChange)
    const [expanded, setExpanded] = useHeld(expandedValue, defaultExpanded, onExpandedChange)
    const [hidden, setHidden] = useHeld(hiddenValue, defaultHiddenColumns, onHiddenColumnsChange)
    const [widths, setWidths] = useHeld(widthsValue, defaultColumnWidths, onColumnWidthsChange)
    const [columnIds, setColumnIds] = useHeld(orderValue, defaultColumnOrder, onColumnOrderChange)
    const ordered = useMemo(() => orderColumns(columns, columnIds), [columns, columnIds])
    const auto = rowSizing === 'auto'
    const list = variant === 'list'
    const minWidth = ownMinWidth ?? (list ? 'auto' : '48rem')
    const stackBelow = ownStackBelow ?? stackDefault(minWidth === 'auto')

    // Children loaded on demand, kept by the table unless `childRows` gives them.
    const [loaded, setLoaded] = useState(NO_CHILDREN as ReadonlyMap<string, LoadedChildren<T>>)
    // Branches whose children did not load, by key, with the `childrenVersion` they were asked at.
    const [refusals, setRefusals] = useState(NO_REFUSALS)
    const fetching = useRef(new Set<string>())
    const kids = useCallback(
        (row: T) => childRows?.(row) ?? currentChildren(loaded.get(rowKey(row)), childrenVersion?.(row)),
        [childRows, loaded, rowKey, childrenVersion],
    )
    const tree = childRows !== undefined || loadChildren !== undefined
    const treeKids = tree ? kids : undefined
    // Rows open into children, a detail of their own, or both; each such row draws the control that opens it.
    const opens = tree || detail !== undefined
    // Whether a row has a detail: the app says, or else its detail is asked.
    const hasDetail = useMemo(
        () =>
            detail === undefined
                ? undefined
                : (givenHasDetail ??
                  ((row: T) => {
                      const said = detail(row)
                      return said !== undefined && said !== null && said !== false
                  })),
        [detail, givenHasDetail],
    )

    const shown = useMemo(() => ordered.filter((column, index) => index === 0 || !hidden.has(column.id)), [ordered, hidden])
    // Columns in bands draw a head line above theirs, and a rule where each band starts and ends.
    const banded = shown.some((column) => column.band !== undefined)
    const bandEdge = (index: number) =>
        banded && index > 0 && shown[index].band !== shown[index - 1].band && (shown[index].band ?? shown[index - 1].band) !== undefined
    const sortColumn = sort === null ? undefined : columns.find((column) => column.id === sort.column)
    const order = useCallback(
        (level: readonly T[]) =>
            manualSort || sort === null || sortColumn?.sortValue === undefined
                ? level
                : sortRows(level, sortColumn.sortValue, sort.direction, locale),
        [manualSort, sort, sortColumn, locale],
    )
    const [folded, setFolded] = useHeld(foldedValue, defaultFoldedGroups, onFoldedGroupsChange)
    const grouped = groupBy !== undefined && paging === undefined
    const groupOf = useMemo(
        () => (groupBy === undefined ? undefined : typeof groupBy === 'function' ? groupBy : (row: T) => String(row[groupBy])),
        [groupBy],
    )
    const groups = useMemo(
        () => (grouped && groupOf !== undefined ? groupRows(rows, groupOf, groupOrder) : undefined),
        [grouped, groupOf, rows, groupOrder],
    )

    // Rows the reader puts in order, while they are drawn as given, and rows lent to targets elsewhere
    // in any order; the drag layer loads only then.
    const ordering = onReorder !== undefined && sort === null && !tree && groupOf === undefined
    const gripped = ordering || (dragKind !== undefined && !tree && groupOf === undefined)
    const scroller = useRef<HTMLDivElement>(null)
    const reorderLayer = useWhileNotTyping(useTableReorder(gripped), scroller)
    const rowKeys = useMemo(() => (ordering ? rows.map(rowKey) : []), [ordering, rows, rowKey])
    const [rowAt, setRowAt] = useState<RowDropAt | undefined>(undefined)
    const showRowAt = useCallback(
        (at: RowDropAt | undefined) => setRowAt((now) => (now?.key === at?.key && now?.part === at?.part ? now : at)),
        [],
    )
    const [rowSaid, setRowSaid] = useState('')
    const [dragSaid, setDragSaid] = useState<HTMLElement | null>(null)
    const labelOf = (row: T) => rowLabel?.(row) ?? rowKey(row)
    /** Moves the row with `key` a place up or down from the keyboard. */
    const stepRow = (key: string, by: -1 | 1) => {
        const from = rowKeys.indexOf(key)
        const to = stepTo(from, by, rowKeys.length)
        if (from === -1 || to === undefined || onReorder === undefined) return
        onReorder(from, to)
        setRowSaid(words.rowMoved(labelOf(rows[from]), to + 1, rows.length))
    }
    // Every row as drawn, and with groups the heads among them.
    const {
        all,
        heads: groupHeads,
        lines: groupedLines,
    } = useMemo(() => {
        const flatten = (level: readonly T[]) =>
            flattenRows({
                rows: level,
                rowKey,
                childRows: treeKids,
                hasChildren: loadChildren === undefined ? undefined : hasChildren,
                hasDetail,
                expanded,
                order,
            })
        if (groups === undefined) return { all: flatten(rows), heads: undefined, lines: undefined }
        const laid = groupLines(groups, folded, flatten)
        return { all: laid.rows, heads: laid.heads, lines: laid.lines }
    }, [rows, rowKey, treeKids, hasChildren, loadChildren, hasDetail, expanded, order, groups, folded])
    const foldGroup = (key: string) => {
        const next = new Set(folded)
        if (next.has(key)) next.delete(key)
        else next.add(key)
        setFolded(next)
    }
    // A branch whose load failed at the row's version now waits for Try again rather than asking.
    const refusedNow = useCallback(
        (entry: FlatRow<T>) => refusals.has(entry.key) && refusals.get(entry.key) === childrenVersion?.(entry.row),
        [refusals, childrenVersion],
    )
    // An open branch whose children are not known asks for them once; a failed load says so under it, with Try again.
    useEffect(() => {
        if (loadChildren === undefined) return
        for (const entry of all) {
            if (!entry.waiting || fetching.current.has(entry.key) || refusedNow(entry)) continue
            fetching.current.add(entry.key)
            const version = childrenVersion?.(entry.row)
            // A load that throws at once is refused like one that rejects later.
            Promise.resolve()
                .then(() => loadChildren(entry.row))
                .then(
                    (children) => {
                        fetching.current.delete(entry.key)
                        setLoaded((before) => new Map(before).set(entry.key, { children, version }))
                        setRefusals((before) => forget(before, [entry.key]))
                    },
                    () => {
                        fetching.current.delete(entry.key)
                        setRefusals((before) => new Map(before).set(entry.key, version))
                    },
                )
        }
    }, [all, loadChildren, childrenVersion, refusedNow])
    // A refused branch, once closed, forgets the refusal and asks again when opened.
    useEffect(() => {
        const closed = [...refusals.keys()].filter((key) => !expanded.has(key))
        if (closed.length > 0) setRefusals((before) => forget(before, closed))
    }, [refusals, expanded])
    const retryChildren = (key: string) => setRefusals((before) => forget(before, [key]))

    // A page of the rows, or all of them; everything below draws and moves through `flat`.
    const [page, setPage] = useHeld(pageValue, defaultPage, onPageChange)
    const [pageSize, setPageSize] = useHeld(pageSizeValue, defaultPageSize, onPageSizeChange)
    const units = useMemo(() => clientPages(all, tree), [all, tree])
    // Without a total a server's page counts the rows before it and its own, and the page held stays reachable.
    const untold = paging === 'server' && total === undefined
    const pageCount = paging === 'server' ? (total ?? page * pageSize + all.length) : units.count
    const pages = paging === undefined ? 1 : Math.max(1, Math.ceil(pageCount / pageSize), untold ? page + 1 : 1)
    const current = Math.min(page, pages - 1)
    // A page held past the last, once a filter or a smaller total leaves it there, moves to the last, and its owner hears so.
    const inRange = pageInRange({ page, pages, paging, total, loading })
    useEffect(() => {
        if (inRange !== undefined) setPage(inRange)
    }, [inRange, setPage])
    const flat = useMemo(
        () => (paging === 'client' ? all.slice(units.startOf(current * pageSize), units.startOf((current + 1) * pageSize)) : all),
        [paging, all, current, pageSize, units],
    )
    // The table's lines: the rows, with the group heads among them when grouped, and a line under each branch that did not load.
    const drawn = useMemo(() => withRefusedLines(groupedLines ?? flat, refusedNow), [groupedLines, flat, refusedNow])
    const allKeys = useMemo(
        () => (selectable ? rows.flatMap((row) => branchKeys(row, rowKey, treeKids)) : []),
        [selectable, rows, rowKey, treeKids],
    )

    // Only the rows in view are drawn: the row height is measured from the density's token.
    // The grid holds the head and, under it, the scroller of the rows.
    const gridBox = useRef<HTMLDivElement>(null)
    const headBox = useRef<HTMLDivElement>(null)
    // The rows' scroller, handed to the app's `scrollerRef` too.
    const setScroller = useCallback(
        (element: HTMLDivElement | null) => {
            scroller.current = element
            if (typeof scrollerRef === 'function') scrollerRef(element)
            else if (scrollerRef !== undefined && scrollerRef !== null) scrollerRef.current = element
        },
        [scrollerRef],
    )
    const probe = useRef<HTMLDivElement>(null)
    const cardProbe = useRef<HTMLDivElement>(null)
    const widthProbe = useRef<HTMLDivElement>(null)
    const stackProbe = useRef<HTMLDivElement>(null)
    const editProbe = useRef<HTMLDivElement>(null)
    const [columnsWidth, setColumnsWidth] = useState(768)
    const [stackWidth, setStackWidth] = useState(typeof stackBelow === 'number' ? stackBelow : 576)
    const [rowHeight, setRowHeight] = useState(40)
    const [cardBox, setCardBox] = useState({ width: 192, height: 256 })
    // A stacked line that edits, measured as it is drawn, so the cards are placed at the height their lines take at this width.
    const [editLine, setEditLine] = useState(STACK_EDIT_LINE)
    const [view, setView] = useState<ScrollView>({ top: 0, height: 800, width: 1200, full: 0 })
    // The width of the rows' scroll bar, which the head beside it leaves free.
    const [gutter, setGutter] = useState(0)
    useLayoutEffect(() => {
        const box = scroller.current
        const measure = probe.current
        const measureCard = cardProbe.current
        if (box === null || measure === null || measureCard === null) return
        const update = () => {
            setRowHeight(measure.offsetHeight || 40)
            setCardBox({ width: measureCard.offsetWidth || 192, height: measureCard.offsetHeight || 256 })
            setColumnsWidth(widthProbe.current?.offsetWidth || 768)
            if (stackProbe.current !== null) setStackWidth(stackProbe.current.offsetWidth)
            setEditLine(editProbe.current?.offsetHeight || STACK_EDIT_LINE)
            setView(viewOf(box))
            setGutter(box.offsetWidth - box.clientWidth)
        }
        update()
        const observer = new ResizeObserver(update)
        observer.observe(box)
        observer.observe(measure)
        observer.observe(measureCard)
        if (stackProbe.current !== null) observer.observe(stackProbe.current)
        if (widthProbe.current !== null) observer.observe(widthProbe.current)
        if (editProbe.current !== null) observer.observe(editProbe.current)
        return () => observer.disconnect()
    }, [])
    const [shownView, setShownView] = useHeld(viewValue, defaultView, onViewChange)
    const chosenGrid = shownView === 'grid' && card !== undefined
    // A narrow box stacks the rows as cards, one to a line, each as tall as its columns need.
    const stacked = !chosenGrid && stackBelow !== false && stacksAt(view.width, stackWidth, columnsWidth, minWidth === 'auto')
    const gridView = chosenGrid || stacked
    // A stacked card: the leads and the title, then the primary values, the lines, and the secondary facts on one line.
    const compact = stackLayout === 'compact'
    const stackParts = useMemo(() => stackColumns(shown, stackLayout), [shown, stackLayout])
    const editable = (column: DataColumn<T> | undefined) => column?.edit !== undefined && editing !== undefined
    // Compact, an editable title or line of facts is as tall as the editor that opens in its place.
    const titleEdits = compact && editable(stackParts.title)
    const factsEdit = compact && stackParts.facts.some(editable)
    // A free title, or a primary value over more than one line, makes each card as tall as it needs, so
    // a value that takes fewer lines than it may leaves no blank space under it; the cards are then
    // windowed by their measured heights, each placed at the least it takes until it is measured.
    // A card is as tall as its values take where one may take more than a line: a free title, a primary value over lines, or a lead.
    const grows =
        stacked &&
        (stackParts.title?.stackTitle === 'free' ||
            stackParts.lead.length > 0 ||
            stackParts.primary.some((column) => (column.stackLines ?? 2) > 1))
    const cardPixels = stacked ? stackedCardPixels(stackParts, editable, compact, editLine, grows) : cardBox.height
    // The grid is drawn a line of cards at a time; the table's line is one row.
    const perLine = stacked ? 1 : gridView ? Math.max(1, Math.floor((view.width - 2 * GAP + GAP) / (cardBox.width + GAP))) : 1
    const lineHeight = gridView ? cardPixels + GAP : rowHeight
    const lines = gridView ? Math.ceil(flat.length / perLine) : drawn.length
    const over = gridView ? 2 : OVERSCAN
    // Another page, page size or view starts at the top; the first drawing keeps the place its memory puts back.
    const pageShown = useRef<PageShown | undefined>(undefined)
    useLayoutEffect(() => {
        const now = { page: current, pageSize, view: shownView }
        const turned = turnedPage(pageShown.current, now)
        pageShown.current = now
        if (turned && scroller.current !== null) scroller.current.scrollTop = 0
    }, [current, pageSize, shownView])
    // A table with a key keeps its place, its memory loaded the first time one is drawn.
    const memory = useTableMemory(scrollKey !== undefined)

    // Nearing the end of what has loaded asks for more, and so does a first load too short to fill the view.
    // Details are drawn under their rows at their own heights, so a table with them draws every row.
    const detailed = detail !== undefined && !chosenGrid
    const moreByButton = loadMore === 'button'

    // Rows that grow are all drawn, as their heights are not known before they are.
    // A narrow list is a plain list of rows as tall as their lines.
    const listed = list && stacked
    // Grouped cards are drawn group by group, every one of them.
    const every = (auto && !gridView) || listed || (gridView && groupHeads !== undefined)
    const whole = every || detailed
    // Rows drawn whole end where the scroller measures, and rows coming or growing move that end with
    // no scroll to say so: what it holds is watched, so the view hears of it.
    useLayoutEffect(() => {
        const box = scroller.current
        if (!whole || box === null) return undefined
        return watchContent(box, () => {
            const full = box.scrollHeight
            setView((before) => (before.full === full ? before : { ...before, full }))
        })
    }, [whole])

    // A place kept under `scrollKey` past the rows loaded asks for more until they reach it.
    const [seeking, setSeeking] = useState<number | undefined>(undefined)
    const arrived = seeking !== undefined && (!hasMore || view.top >= seeking - 1)
    useEffect(() => {
        if (arrived) setSeeking(undefined)
    }, [arrived])
    // Cards that grow, windowed once `./table-cards` is here: where each starts by the heights measured so far.
    const cards = useTableCards(grows && !whole)
    const measuredCards = useRef(new Map<string, number>())
    const [cardsMeasured, setCardsMeasured] = useState(0)
    const tops = useMemo(
        () =>
            cards?.cardTops(
                flat.map((entry) => entry.key),
                measuredCards.current,
                cardPixels,
                GAP,
            ),
        // `cardsMeasured` counts the measures, whose heights are in the ref.
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [cards, flat, cardPixels, cardsMeasured],
    )
    const moreRows: MoreRows = {
        hasMore,
        busy: loading || failed,
        byButton: moreByButton,
        end: tops !== undefined ? tops[tops.length - 1] : whole ? undefined : lines * lineHeight,
        margin: lineHeight * over,
        seeking,
    }
    const asks = asksAt(view, moreRows)
    // Rows drawn whole are measured again before asking, as the view may not have heard of the rows just drawn.
    // Rows that arrive still short of the view ask again, whether or not the app says it is `loading`;
    // a new `onLoadMore` on each render of the app's does not.
    const loadMoreNow = useRef(onLoadMore)
    useEffect(() => {
        loadMoreNow.current = onLoadMore
    })
    const loadsMore = onLoadMore !== undefined
    useEffect(() => {
        if (asks && loadsMore && stillAsks(scroller.current, moreRows, setView)) loadMoreNow.current?.()
    }, [asks, loadsMore, rows.length])
    const lineWindow: LineWindow = { lineHeight, over, whole, lines }
    const { firstLine, lastLine } = drawnLines(view, lineWindow)
    // Cards that grow are drawn from the measured places, past the grid's padding at its top, with half a view
    // either side, so a quick wheel never reaches past the cards drawn.
    const cardsDrawn = tops && cards?.cardRange(tops, view.top - GAP - view.height / 2, view.height * 2, 1)
    const first = cardsDrawn?.first ?? firstLine * perLine
    const last = cardsDrawn?.last ?? Math.min(gridView ? flat.length : drawn.length, lastLine * perLine)
    // Each card drawn is measured; one that is taller or shorter than placed moves the cards after it, and
    // the view moves with a card above it, so what is in view stays put.
    useLayoutEffect(() => {
        const box = scroller.current
        const moved = tops && box && cards?.measureCards(box, tops, measuredCards.current, cardPixels, GAP)
        if (moved === undefined || moved === null) return
        if (box !== null) box.scrollTop += moved
        setCardsMeasured((count) => count + 1)
    })
    // Heights measured at another width, or of other columns, are measured again.
    useEffect(() => {
        measuredCards.current = new Map()
        setCardsMeasured((count) => count + 1)
    }, [view.width, stackParts, cardPixels])

    const [active, setActive] = useState<string | undefined>(undefined)
    const anchor = useRef<string | undefined>(undefined)
    // The sortable head the arrows chose in the head row, while the keys are there rather than in the rows.
    const [headAt, setHeadAt] = useState<string | undefined>(undefined)

    // `content` columns not dragged: drawn at `max-content` while their cells are measured, then at the widest.
    const contentColumns = gridView ? [] : shown.filter((column) => column.width === 'content' && widths[column.id] === undefined)
    // The actions the first row draws on itself: icon buttons in slots of a fixed width, and labelled
    // ones, which have the end column measured as a content column's cells are.
    const firstInline = rowActions === undefined || rows.length === 0 ? [] : rowActions(rows[0]).filter(drawnInline)
    const inlineSlots = firstInline.filter((action) => action.inline === true).length
    const labeled = !gridView && firstInline.some((action) => action.inline === 'label')
    const [endMeasured, setEndMeasured] = useState<number | undefined>(undefined)
    const contentKey = contentColumns.map((column) => column.id).join(' ')
    // The widths last measured are kept while the rows are stacked, so they still count toward stacking.
    const [ownWidths, setContentWidths] = useState<Readonly<Record<string, number>>>(NO_WIDTHS)
    // In a group, each content column is as wide as the widest of the group's tables.
    const group = useContext(WidthGroupContext)
    const tableId = useId()
    const report = group?.report
    useEffect(() => report?.(tableId, ownWidths), [report, tableId, ownWidths])
    useEffect(() => () => report?.(tableId, undefined), [report, tableId])
    const widest = group?.widest
    const contentWidths = useMemo(() => (widest === undefined ? ownWidths : widestOf([ownWidths, widest])), [widest, ownWidths])
    const [measuring, setMeasuring] = useState(true)
    // Each measured content column's head at its longest word, the least its column is drawn at.
    const [headWords, setHeadWords] = useState<Readonly<Record<string, number>>>(NO_WIDTHS)
    // Columns cut at their `maxWidth` once measured, whose cut cells call for no new measure; unknown until drawn so.
    const capped = useRef<ReadonlySet<string> | undefined>(undefined)
    // Fonts that load after a measure change what the cells need, a fallback face being narrower or wider.
    const [fontLoads, setFontLoads] = useState(0)
    // Only widths measured from text call for it: a content column's or a stacked line's name.
    const measuresText = contentKey !== '' || stacked || labeled
    useEffect(
        () =>
            measuresText
                ? watchFonts(typeof document === 'undefined' ? undefined : document.fonts, () => setFontLoads((count) => count + 1))
                : undefined,
        [measuresText],
    )
    // A table first drawn hidden measures nothing, so it measures again once it has a width.
    const laidOut = view.width > 0
    useLayoutEffect(() => setMeasuring(true), [rows, contentKey, labeled, rowHeight, columnHeads, fontLoads, laidOut])
    const contentCells = (box: HTMLElement, column: string) =>
        box.querySelectorAll<HTMLElement>(`[role="gridcell"][data-track="${CSS.escape(column)}"] > :last-child`)
    useLayoutEffect(() => {
        const box = gridBox.current
        if (!measuring || (contentColumns.length === 0 && !labeled) || box === null) return
        if (labeled) {
            let widest = 0
            for (const cell of box.querySelectorAll<HTMLElement>(`[data-track="${END_TRACK}"]`))
                widest = Math.max(widest, cell.getBoundingClientRect().width)
            if (widest > 0) setEndMeasured(Math.ceil(widest))
        }
        const next: Record<string, number> = {}
        const words: Record<string, number> = {}
        for (const column of contentColumns) {
            // The head counts among the cells, its name on one line; its longest word is the least it wraps to.
            // A sortable head keeps room for its sort arrow while unsorted, so sorting it never wraps it.
            const arrow = column.sortValue !== undefined && sort?.column !== column.id ? SORT_ARROW_ROOM : 0
            let widest = 0
            for (const cell of box.querySelectorAll<HTMLElement>(`[data-track="${CSS.escape(column.id)}"]`))
                widest = Math.max(widest, cell.getBoundingClientRect().width + (cell.getAttribute('role') === 'columnheader' ? arrow : 0))
            if (widest > 0) next[column.id] = Math.ceil(Math.max(widest, column.minSize ?? 0))
            const head = box.querySelector<HTMLElement>(`[role="columnheader"][data-track="${CSS.escape(column.id)}"]`)
            const word = head === null ? 0 : headWordWidth(head)
            if (word > 0) words[column.id] = Math.ceil(word + arrow)
        }
        capped.current = undefined
        setContentWidths((before) => ({ ...before, ...next }))
        setHeadWords((before) => ({ ...before, ...words }))
        setMeasuring(false)
    })
    // A content cell whose size or content changes, its value grown or its face loaded, is measured again once cut short.
    const drawnFrom = firstLine
    useEffect(() => {
        const box = scroller.current
        if (measuring || contentColumns.length === 0 || box === null || typeof ResizeObserver === 'undefined') return
        const cells = contentColumns.flatMap((column) =>
            [...contentCells(box, column.id)].map((element) => ({ column: column.id, element })),
        )
        const sizes = () =>
            cells.map(({ column, element }) => ({ column, clientWidth: element.clientWidth, scrollWidth: element.scrollWidth }))
        // Cut right after a measure, a column is cut at its `maxWidth`.
        capped.current ??= new Set(
            sizes()
                .filter((cell) => outgrown([cell], EMPTY))
                .map((cell) => cell.column),
        )
        const check = () => {
            if (outgrown(sizes(), capped.current ?? EMPTY)) setMeasuring(true)
        }
        return watching((watch) =>
            watch.watchCells(
                cells.map(({ element }) => element),
                check,
            ),
        )
    }, [measuring, contentKey, drawnFrom, rows])

    // A stacked line's name is as wide as the widest name, at most 12rem, its whole text on hover when cut.
    const labelProbe = useRef<HTMLDivElement>(null)
    const [labels, setLabels] = useState<{ width: number; cut: ReadonlySet<string> }>({ width: 80, cut: EMPTY })
    useLayoutEffect(() => {
        const probe = labelProbe.current
        if (probe === null) return
        const [cap, ...names] = [...probe.children] as HTMLElement[]
        const { width, cut } = stackLabels(
            cap.offsetWidth,
            names.map((name) => ({ id: name.dataset.label ?? '', width: name.getBoundingClientRect().width })),
        )
        setLabels((before) =>
            before.width === width && before.cut.size === cut.size && [...cut].every((id) => before.cut.has(id)) ? before : { width, cut },
        )
    }, [stacked, stackParts, fontLoads])
    // While content columns are measured, the parts marked `data-measure="skip"` are left out of the rows.
    const measuringContent = measuring && contentColumns.length > 0

    // Each column's room is read from one of its drawn cells, the first in the rows, by one observer for the table,
    // once a cell has asked for its room.
    const [rooms, setRooms] = useState<Readonly<Record<string, number>>>(NO_WIDTHS)
    const roomsAsked = useRef(false)
    const roomCells = useRef(new Map<Element, string>())
    const roomObserver = useRef<ResizeObserver>(undefined)
    useEffect(() => () => roomObserver.current?.disconnect(), [])
    const roomOf = (column: string) => (element: HTMLElement | null) => {
        const cells = roomCells.current
        if (element === null || !roomsAsked.current || [...cells.values()].includes(column)) return
        const observer = (roomObserver.current ??= new ResizeObserver((entries) =>
            setRooms((before) =>
                roomsWith(
                    before,
                    entries.flatMap(({ target, contentRect }) => {
                        const id = cells.get(target)
                        return id === undefined ? [] : [{ column: id, width: Math.round(contentRect.width) }]
                    }),
                ),
            ),
        ))
        cells.set(element, column)
        observer.observe(element)
        return () => {
            observer.unobserve(element)
            cells.delete(element)
        }
    }
    const cell = useMemo(() => ({ ...NO_CELL, width: view.width, stacked }), [view.width, stacked])
    // A column's cells read the table and their column's room; they are drawn again with the table, so nothing is kept.
    const inColumn = (column: string, content: ReactNode) => (
        <TableCellContext
            key={column}
            value={{
                ...cell,
                get columnWidth() {
                    roomsAsked.current = true
                    return rooms[column] ?? 0
                },
            }}
        >
            {content}
        </TableCellContext>
    )

    // A row with no actions, or only separators, has no menu at all: no button and no right-click menu.
    const actionsOf = (row: T): DataAction[] | undefined => {
        const actions = rowActions?.(row)
        return actions === undefined || actions.every((action) => 'separator' in action) ? undefined : actions
    }

    // The end column fits the inline actions the first row has, and the menu button unless it is off;
    // with a labelled action, the widest end cell as measured, at `max-content` while it is measured.
    const menuWidth =
        rowActions === undefined || (actionButton === 'none' && inlineSlots === 0)
            ? undefined
            : (actionButton === 'none' ? 0.5 : 2.5) + inlineSlots * 1.75
    const fixedEnd = menuWidth === undefined && !chevron ? undefined : `${String((menuWidth ?? 0.5) + (chevron ? 1.5 : 0))}rem`
    const measuredEnd = endMeasured === undefined ? undefined : `${String(endMeasured)}px`
    const endWidth = !labeled ? fixedEnd : measuring || measuredEnd === undefined ? 'max-content' : measuredEnd
    const endLeast = !labeled ? fixedEnd : (measuredEnd ?? fixedEnd ?? '0.5rem')
    const track = (column: DataColumn<T>) => {
        const dragged = widths[column.id]
        if (dragged !== undefined) return `${String(dragged)}px`
        if (column.width !== 'content') return column.width
        const need = contentWidths[column.id]
        return measuring || need === undefined ? 'max-content' : contentTrack(need, column, headWords[column.id])
    }
    // The first column makes room for the row's grip, so its own content keeps the width it was given.
    const trackAt = (column: DataColumn<T>, index: number) =>
        index === 0 && gripped && widths[column.id] === undefined ? widenTrack(track(column), GRIP) : track(column)
    const template = [selectable ? CHECK : undefined, ...shown.map(trackAt), endWidth].filter(Boolean).join(' ')
    // The rows are never narrower than their columns' least widths, so a widened column scrolls the table sideways.
    const least = [
        selectable ? CHECK : undefined,
        ...shown.map((column) => columnLeast(column, widths[column.id], contentWidths, headWords)),
        endLeast,
    ].filter(Boolean)
    if (list) least.push('2 * var(--density-panel-pad)', `${String(0.75 * (least.length - 1))}rem`)
    if (gripped) least.push(GRIP)
    const rowMin = minWidth === 'auto' ? `calc(${least.join(' + ')})` : `max(${minWidth}, calc(${least.join(' + ')}))`
    const grid = { gridTemplateColumns: template, minWidth: rowMin }
    const canResize = resizable && !gridView
    const heads = useRef(new Map<string, { current: HTMLElement | null }>())
    const headRef = (id: string) => {
        let ref = heads.current.get(id)
        if (ref === undefined) {
            ref = { current: null }
            heads.current.set(id, ref)
        }
        return ref
    }

    const toggle = (entry: FlatRow<T>, range: boolean) => {
        const next = new Set(selection)
        if (range && anchor.current !== undefined) {
            const on = !selection.has(entry.key) || selection.has(anchor.current)
            for (const key of rangeKeys(flat, anchor.current, entry.key)) {
                if (on) next.add(key)
                else next.delete(key)
            }
        } else {
            const on = !selection.has(entry.key)
            for (const key of branchKeys(entry.row, rowKey, treeKids)) {
                if (on) next.add(key)
                else next.delete(key)
            }
        }
        anchor.current = entry.key
        setSelection(next)
    }
    const clear = () => setSelection(new Set())
    const allChosen = allKeys.length > 0 && selection.size >= allKeys.length && allKeys.every((key) => selection.has(key))
    // With pages, the head's box selects the page shown, and the bar then offers every row.
    const headKeys = paging === undefined ? allKeys : flat.map((entry) => entry.key)
    const headChosen = headKeys.length > 0 && headKeys.every((key) => selection.has(key))
    const chooseHead = () => {
        const next = new Set(selection)
        for (const key of headKeys) {
            if (headChosen) next.delete(key)
            else next.add(key)
        }
        setSelection(next)
    }
    const everyCount = paging === 'server' ? (total ?? pageCount) : allKeys.length
    // Every row on every page selected: the client's pages all in the selection, or the server's as the app says.
    const everyChosen = paging === 'client' ? allChosen : paging === 'server' && allPagesSelected && selection.size > 0
    const offerEvery =
        paging !== undefined &&
        headChosen &&
        !everyChosen &&
        (paging === 'client' || onSelectAllPages !== undefined) &&
        everyCount > selection.size

    const openBranch = (key: string, open: boolean) => {
        const next = new Set(expanded)
        if (open) next.add(key)
        else next.delete(key)
        setExpanded(next)
    }

    const nextSort = (column: DataColumn<T>) => {
        if (paging !== undefined) setPage(0)
        if (sort?.column !== column.id) setSort({ column: column.id, direction: 'asc' })
        else if (sort.direction === 'asc') setSort({ column: column.id, direction: 'desc' })
        else setSort(null)
    }

    /** Moves the active row and scrolls it into view under the head. */
    const moveTo = (index: number) => {
        const entry = flat[Math.max(0, Math.min(flat.length - 1, index))]
        if (entry === undefined) return
        setActive(entry.key)
        const box = scroller.current
        if (box === null) return
        if (whole) {
            box.querySelector(`[data-row="${CSS.escape(entry.key)}"]`)?.scrollIntoView({ block: 'nearest' })
            return
        }
        const place = gridView ? flat.indexOf(entry) : drawn.indexOf(entry)
        const at = tops === undefined ? Math.floor(place / perLine) * lineHeight : tops[place]
        const tall = tops === undefined ? lineHeight : tops[place + 1] - tops[place]
        if (at < box.scrollTop) box.scrollTop = at
        else if (at + tall > box.scrollTop + box.clientHeight) box.scrollTop = at + tall - box.clientHeight
    }
    const activeIndex = active === undefined ? -1 : flat.findIndex((entry) => entry.key === active)
    // The heads the keys sort by, and the one chosen while the keys are in the head row, where the active row's mark waits.
    const sortHeads = shown.filter((column) => column.sortValue !== undefined).map((column) => column.id)
    const keyHead = headAt !== undefined && !gridView && columnHeads && sortHeads.includes(headAt) ? headAt : undefined
    const marked = keyHead === undefined ? active : undefined
    // The row whose menu a key asked for, until the row and the parts of the menu are in the page.
    const [menuAsked, setMenuAsked] = useState<string | undefined>(undefined)
    /** Asks for the menu of the active row, scrolled into view first. */
    const askMenu = (key: string) => {
        moveTo(activeIndex)
        setMenuAsked(key)
    }
    /** Whether a row is in the page now, in the lines that are drawn. */
    const rowDrawn = (key: string) =>
        (gridView ? flat.slice(first, last) : drawn.slice(first, last)).some((line) => isRowLine(line) && line.key === key)

    // Editable cells, given `editing`: the active cell, the open editor, and each cell's draft while it is open,
    // saving or refused. The editing itself is the app's `editing`, so a table that edits nothing carries none of it.
    const [activeColumn, setActiveColumn] = useState<string | undefined>(undefined)
    const [cellEdits, setCellEdits] = useState(NO_EDITS)
    const [openCell, setOpenCell] = useState<OpenCell | undefined>(undefined)
    const held = useRef({
        opening: undefined as OpenCell | undefined,
        attempts: 0,
        refocus: false,
        revealed: undefined as string | undefined,
    })
    const edits: TableEditingContext<T> | undefined =
        editing === undefined || !shown.some((column) => column.edit !== undefined)
            ? undefined
            : {
                  shown,
                  flat,
                  active: marked,
                  setActive,
                  activeColumn,
                  setActiveColumn,
                  edits: cellEdits,
                  setEdits: setCellEdits,
                  open: openCell,
                  setOpen: setOpenCell,
                  held,
                  drawn: rowDrawn,
                  moveTo,
                  grid: gridView,
                  step: gridView ? perLine : 1,
                  words,
                  editWords,
                  locale,
                  cellFocus,
                  labelCut: labels.cut,
              }
    useEffect(() => {
        if (edits !== undefined) editing?.settle(edits, gridBox.current, scroller.current)
    })
    // What the grid names to a screen reader as the keys move, while the focus stays on the grid: the active
    // cell of a table that edits, else the active row. A row that is not drawn has no element to name.
    const activeRowId = marked !== undefined && rowDrawn(marked) ? rowDomId(tableId, marked) : undefined
    const cellMarked = edits !== undefined && !gridView && shown.some((column) => column.id === activeColumn)
    const activeCellId =
        marked !== undefined && activeRowId !== undefined && cellMarked ? rowDomId(tableId, marked, activeColumn) : undefined

    /** A row picked by a press or Enter: opened with `onOpen`, or without it, a row with a detail opened or closed. */
    const pick = (entry: FlatRow<T>) => {
        if (onOpen !== undefined) onOpen(entry.row)
        else if (hasDetail?.(entry.row) === true) openBranch(entry.key, !entry.open)
    }
    /** Whether a press on a row does anything. */
    const pressable = onOpen !== undefined || detail !== undefined

    /** Moves the focus to a sortable head's button, which marks it with its own focus look, scrolled into view sideways. */
    const toHead = (id: string) => {
        setHeadAt(id)
        const button = heads.current.get(id)?.current?.querySelector('button')
        button?.focus({ preventScroll: true })
        button?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    }

    const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        // Keys pressed in the table's controls, and in what they draw elsewhere in the page, are theirs.
        const head = keyHead === undefined ? null : (heads.current.get(keyHead)?.current ?? null)
        if (!(event.target instanceof Element) || !keyForTable<Element>(event.currentTarget, event.target, event.key, head)) return
        // A row's grip keeps its keys: Space or Enter picks the row up, the arrows carry it, Space drops it.
        if (!event.altKey && event.target instanceof Element && event.target.closest('[data-row-grip]') !== null) return
        // In the head row the arrows choose a sortable head and Enter or Space turns its order, until Down goes back to the rows.
        if (keyHead !== undefined) {
            const step = event.altKey || event.ctrlKey || event.metaKey ? undefined : headStep(sortHeads, keyHead, event.key)
            if (step === undefined) return
            event.preventDefault()
            if (step === 'rows') {
                setHeadAt(undefined)
                moveTo(0)
                gridBox.current?.focus({ preventScroll: true })
            } else if (typeof step === 'object' && 'head' in step) toHead(step.head)
            else if (typeof step === 'object') {
                const column = shown.find((one) => one.id === step.sort)
                if (column !== undefined) nextSort(column)
            }
            return
        }
        const page = Math.max(1, Math.floor(view.height / lineHeight) - 1) * perLine
        const entry = flat[activeIndex]
        if (ordering && event.altKey && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
            event.preventDefault()
            if (entry !== undefined) stepRow(entry.key, event.key === 'ArrowUp' ? -1 : 1)
            return
        }
        // Shift+F10 or the menu key opens the active row's menu, as a right click on the row does.
        if (opensRowMenu(event)) {
            if (entry === undefined || actionsOf(entry.row) === undefined) return
            event.preventDefault()
            askMenu(entry.key)
            return
        }
        if (edits !== undefined && editing?.keyDown(edits, event, entry) === true) return
        const moves: Record<string, () => void> = {
            ArrowDown: () => moveTo(activeIndex + perLine),
            ArrowUp: () => {
                // Up from the first row enters the head row, on the sorted column's head or else the first that sorts.
                const entered = activeIndex <= 0 && showHeads ? headEntered(sortHeads, sort?.column) : undefined
                if (entered === undefined) moveTo(Math.max(0, activeIndex - perLine))
                else toHead(entered)
            },
            PageDown: () => moveTo(activeIndex + page),
            PageUp: () => moveTo(Math.max(0, activeIndex - page)),
            Home: () => moveTo(0),
            End: () => moveTo(flat.length - 1),
            ' ': () => {
                if (entry === undefined) return
                if (selectable) toggle(entry, event.shiftKey)
                else pick(entry)
            },
            Enter: () => {
                if (entry !== undefined) pick(entry)
            },
            ArrowRight: () => {
                if (gridView) moveTo(activeIndex + 1)
                else if (entry?.branch === true && !entry.open) openBranch(entry.key, true)
            },
            ArrowLeft: () => {
                if (gridView) return moveTo(Math.max(0, activeIndex - 1))
                if (entry === undefined) return
                if (entry.open) openBranch(entry.key, false)
                else if (entry.parent !== undefined) moveTo(flat.findIndex((one) => one.key === entry.parent))
            },
        }
        const move = moves[event.key]
        if (move === undefined) return
        event.preventDefault()
        move()
    }

    /**
     * The menu key's own event, which a browser sends to what has the focus: the table, or the menu that the
     * key opened. On the table, it opens the active row's menu. In a menu, it keeps the browser's menu shut.
     */
    const onMenuEvent = (event: MouseEvent<HTMLDivElement>) => {
        // A right click has its own menus: the row's, or the browser's.
        if (event.button === 2 || !(event.target instanceof Element)) return
        if (event.target.closest('[role="menu"]') !== null) {
            event.preventDefault()
            return
        }
        const entry = flat[activeIndex]
        if (event.target !== event.currentTarget || keyHead !== undefined) return
        if (entry === undefined || actionsOf(entry.row) === undefined) return
        event.preventDefault()
        askMenu(entry.key)
    }

    const press = (entry: FlatRow<T>, event: MouseEvent) => {
        // A press on a control in a cell, such as a switch or a link, is the control's alone.
        const control = event.target instanceof Element ? event.target.closest(CELL_CONTROL) : null
        if (control !== null && control !== event.currentTarget && event.currentTarget.contains(control)) return
        // A press that ends a drag over the row's words selects them, and leaves the row as it is.
        const dragged = window.getSelection()
        if (dragged !== null && !dragged.isCollapsed && event.currentTarget.contains(dragged.anchorNode)) return
        setHeadAt(undefined)
        setActive(entry.key)
        if (selectable && event.shiftKey) toggle(entry, true)
        else if (selectable && (event.metaKey || event.ctrlKey)) toggle(entry, false)
        // A press on a cell that edits makes it the active cell, or opens it, rather than the row.
        else if (!(event.target instanceof Element && event.target.closest('[data-cell-edits]') !== null)) pick(entry)
    }

    /** A branch row's selection: all of it, part of it, or none. */
    const branchState = (entry: FlatRow<T>): 'all' | 'some' | 'none' => {
        if (selection.has(entry.key)) return 'all'
        if (!entry.branch || selection.size === 0) return 'none'
        return branchKeys(entry.row, rowKey, treeKids).some((key) => selection.has(key)) ? 'some' : 'none'
    }

    // Every column but the first moves in the column menu; the hideable ones also hide there.
    const movable = ordered.slice(1)
    const hideable = movable.filter((column) => column.hideable !== false)
    const reorder = reorderable && movable.length > 1
    const menuColumns = reorder ? movable : hideable
    const move = (id: string, by: -1 | 1) => setColumnIds(movedColumn(ordered, id, by))
    const sortable = manualSort && onSortChange === undefined ? [] : columns.filter((column) => column.sortValue !== undefined)
    // Cards, and rows drawn without their heads, sort from a menu in the bar, having no heads to sort from.
    const sorts = (gridView || !columnHeads) && sortable.length > 0
    // An empty table, its rows neither on their way nor failed, whose bar would hold the columns button alone, has no bar.
    const emptyBar =
        drawn.length === 0 && !loading && !failed && !searched && toolbar === undefined && !sorts && (card === undefined || stacked)
    // The bar over the rows, with the selection, the search, the tools, the count and the menus of columns and sorts.
    const barShown = selection.size > 0 || (bar ?? ((!list || searched || toolbar !== undefined) && !emptyBar))
    const columnMenu = barShown && !gridView && (hideable.length > 0 || reorder)
    const sortMenu = barShown && sorts
    // Base UI's checkbox and the menus' lists are fetched after the first paint, so they are here by the time a box is
    // pressed or a menu opens; until then a selection box is drawn the same without it.
    const later = useDeferred(selectable || columnMenu || sortMenu || !!reveal)
    const parts = useTableParts(paging !== undefined || ownSearch)
    const menus = useWhileNotTyping(useRowMenus(rowActions !== undefined), scroller)
    // The menu that a key asked for opens as a right click opens it: by a `contextmenu` event on the row, under
    // the row at its start. Thus it also opens when the row or the parts of the menu come later. The wish ends
    // when the row is no longer the active one, or the focus has left the table.
    useEffect(() => {
        if (menuAsked === undefined) return
        const grid = gridBox.current
        const box = scroller.current
        if (menuAsked !== marked || grid === null || box === null || !grid.contains(document.activeElement)) {
            setMenuAsked(undefined)
            return
        }
        const row = menus === undefined ? null : box.querySelector<HTMLElement>(`[data-row="${CSS.escape(menuAsked)}"]`)
        if (row === null) return
        setMenuAsked(undefined)
        const rect = row.getBoundingClientRect()
        const frame = box.getBoundingClientRect()
        row.dispatchEvent(
            new MouseEvent('contextmenu', {
                bubbles: true,
                cancelable: true,
                button: 2,
                clientX: Math.max(rect.left, frame.left) + ROW_MENU_INSET,
                clientY: Math.min(rect.bottom, frame.bottom),
            }),
        )
    })

    // A row to reveal: its way opened once the code that finds it is here and the row is known, then shown, scrolled
    // to and made active. Each reveal is done once.
    const revealed = useRef<unknown>(undefined)
    const revealing = useRef<string>(undefined)
    const revealFocus = useRef(true)
    useEffect(() => {
        const found = reveal && reveal !== revealed.current && later?.rowPath(rows, rowKey, treeKids, reveal.key)
        if (!found) return
        revealed.current = reveal
        const open = new Set([...expanded, ...found.above, ...(reveal.open ? [reveal.key] : [])])
        if (open.size > expanded.size) setExpanded(open)
        const into = groupOf?.(found.top)
        if (into !== undefined && folded.has(into)) setFolded(new Set([...folded].filter((key) => key !== into)))
        revealing.current = reveal.key
        revealFocus.current = reveal.focus !== false
        // oxlint-disable-next-line react-hooks/exhaustive-deps -- a reveal waits for its code and its row, then is done once
    }, [reveal, later, rows, treeKids])
    useEffect(() => {
        if (revealing.current === undefined) return
        const at = all.findIndex((entry) => entry.key === revealing.current)
        if (at < 0) return
        const on = pageOfRow(all, at, pageSize, tree)
        if (paging === 'client' && on !== current) return setPage(on)
        revealing.current = undefined
        if (revealFocus.current) gridBox.current?.focus({ preventScroll: true })
        moveTo(flat.indexOf(all[at]))
    })
    // A list pins nothing and sets its columns apart with a gap; a table pins its first and last columns and pads its cells.
    const pinned = list ? '' : 'sticky z-1 bg-inherit shadow-[1px_0_0_var(--border)]'
    const pinnedEnd = list ? '' : 'sticky z-1 bg-inherit shadow-[-1px_0_0_var(--border)]'
    const pad = list ? '' : 'px-3'
    // The rule where a band starts or ends; a list's columns sit apart by a gap, so its rule takes room after it too.
    const edge = cn('border-l border-border', list && 'pl-3')
    const spaced = list && 'gap-3 px-(--density-panel-pad)'
    // A head drawn as a node may take several lines, so the head row grows to fit it.
    const tallHeads = shown.some((column) => column.head !== undefined)

    /** The name of a row's control that opens or closes it, the row's own when the app gives one. */
    const branchLabel = (entry: FlatRow<T>) => expandLabel?.(entry.row, entry.open) ?? (entry.open ? words.collapse : words.expand)

    /** A tree row's indent and its control: open or close, or a spinner while its children load. */
    const treeControl = (entry: FlatRow<T>) => (
        <span className="flex shrink-0 items-center" style={{ paddingLeft: `${String(entry.depth * 1.25)}rem` }}>
            {entry.waiting && !refusedNow(entry) ? (
                <span className="mr-1 flex size-5 items-center justify-center text-muted-foreground">
                    <Spinner className="size-3.5" aria-label={words.loadingChildren} />
                </span>
            ) : entry.branch ? (
                <Tooltip>
                    <TooltipTrigger
                        render={
                            <button
                                type="button"
                                tabIndex={-1}
                                aria-label={branchLabel(entry)}
                                onClick={(event) => {
                                    event.stopPropagation()
                                    setActive(entry.key)
                                    openBranch(entry.key, !entry.open)
                                }}
                                className="mr-1 flex size-5 items-center justify-center rounded-sm text-muted-foreground hover:bg-accent hover:text-foreground"
                            />
                        }
                    >
                        <ChevronRightIcon className={cn('size-3.5 transition-transform', entry.open && 'rotate-90')} />
                    </TooltipTrigger>
                    <TooltipContent>{branchLabel(entry)}</TooltipContent>
                </Tooltip>
            ) : (
                <span className="mr-1 size-5" />
            )}
        </span>
    )

    /** A group head's fold control, label and count, the same in every view. */
    const groupTitle = (head: GroupHead<T>) => (
        <>
            <button
                type="button"
                aria-label={words.foldGroup(head.folded)}
                aria-expanded={!head.folded}
                onClick={(event) => {
                    event.stopPropagation()
                    foldGroup(head.key)
                }}
                // The button's own keys press it rather than moving the active row.
                onKeyDown={(event) => event.stopPropagation()}
                className="mr-1 flex size-5 shrink-0 items-center justify-center rounded-sm text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-focus focus-visible:ring-ring/50"
            >
                <ChevronRightIcon className={cn('size-3.5 transition-transform', !head.folded && 'rotate-90')} />
            </button>
            <span className="min-w-0 truncate">{groupLabel?.(head.key, head.rows) ?? head.key}</span>
            <span className="ml-2 shrink-0 font-mono text-xs font-normal text-muted-foreground tabular-nums">
                {words.groupCount(head.rows.length)}
            </span>
        </>
    )

    /** A group's selection: every row in it, at any depth, folded or not. */
    const groupKeysOf = (head: GroupHead<T>) => head.rows.flatMap((row) => branchKeys(row, rowKey, treeKids))
    const groupBox = (head: GroupHead<T>) => {
        const keys = groupKeysOf(head)
        const all = keys.length > 0 && keys.every((key) => selection.has(key))
        const some = !all && keys.some((key) => selection.has(key))
        return (
            <SelectBox
                later={later}
                aria-label={words.selectGroup}
                tabIndex={-1}
                checked={all}
                indeterminate={some}
                onClick={(event) => event.stopPropagation()}
                onCheckedChange={() => {
                    const next = new Set(selection)
                    for (const key of keys) {
                        if (all) next.delete(key)
                        else next.add(key)
                    }
                    setSelection(next)
                }}
            />
        )
    }

    /**
     * How many columns a group head's label takes: the first and every one after it up to the first
     * that aggregates, so a narrow first column never cuts the label short.
     */
    const aggregated = shown.findIndex((column, at) => at > 0 && column.aggregate !== undefined)
    const labelSpan = aggregated === -1 ? shown.length : aggregated

    /** A group's head as a line of the table, on the table's columns. */
    const groupRow = (head: GroupHead<T>, index: number) => {
        const left = selectable ? 'left-(--check)' : 'left-0'
        const spans = labelSpan > 1
        return (
            <div
                key={`group:${head.key}`}
                role="row"
                aria-rowindex={index + 2}
                aria-expanded={!head.folded}
                data-group={head.key}
                onClick={() => foldGroup(head.key)}
                className={cn(
                    cn('grid cursor-pointer items-center border-b border-border bg-panel-ground', GROUP_HEAD_TEXT),
                    spaced,
                    every ? 'min-h-(--density-row)' : 'h-(--density-row)',
                )}
                style={grid}
            >
                {selectable && (
                    <span role="gridcell" className={cn(pinned, 'left-0 flex h-full items-center justify-center')}>
                        {groupBox(head)}
                    </span>
                )}
                {/* A label across several columns keeps to the pinned edge inside its cell, rather than pinning the whole width. */}
                <span
                    role="gridcell"
                    aria-colspan={spans ? labelSpan : undefined}
                    className={cn('flex h-full min-w-0 items-center', !spans && cn(pad, pinned, left))}
                    style={{ '--check': CHECK, gridColumn: spans ? `span ${String(labelSpan)}` : undefined } as React.CSSProperties}
                >
                    {spans ? (
                        <span className={cn('flex min-w-0 items-center', pad, !list && cn('sticky', left))}>{groupTitle(head)}</span>
                    ) : (
                        groupTitle(head)
                    )}
                </span>
                {shown.slice(labelSpan).map((column, index) => (
                    <span
                        key={column.id}
                        role="gridcell"
                        className={cn(
                            'flex h-full min-w-0 items-center',
                            pad,
                            bandEdge(labelSpan + index) && edge,
                            column.align === 'end' && 'justify-end tabular-nums',
                            column.align === 'center' && 'justify-center tabular-nums',
                        )}
                    >
                        <span className="min-w-0 truncate">{column.aggregate?.(head.rows)}</span>
                    </span>
                ))}
                {endWidth !== undefined && <span role="gridcell" className={cn(pinnedEnd, 'right-0 h-full')} />}
            </div>
        )
    }

    // An empty table given its own words says them alone, unless the bar's search or tools may have emptied it.
    const bare = !failed && drawn.length === 0 && !loading && empty !== undefined && !searched && toolbar === undefined
    const showHeads = !gridView && columnHeads && !bare
    // The head stays where the rows are sideways once the columns change, and a wheel over it scrolls the rows.
    useLayoutEffect(() => {
        if (headBox.current !== null && scroller.current !== null) headBox.current.scrollLeft = scroller.current.scrollLeft
    })
    useEffect(() => {
        const head = headBox.current
        if (!showHeads || head === null) return
        // A wheel the rows cannot follow, at their end or with nothing to scroll, is left to the page.
        const wheel = (event: WheelEvent) => {
            const box = scroller.current
            if (event.ctrlKey || box === null) return
            const by = wheelBy(box, event)
            if (by.x === 0 && by.y === 0) return
            event.preventDefault()
            box.scrollBy(by.x, by.y)
        }
        head.addEventListener('wheel', wheel, { passive: false })
        return () => head.removeEventListener('wheel', wheel)
    }, [showHeads])
    // With the Load more button, the button's spinner stands for the rows on their way once some are drawn.
    const moreButton = moreByButton && hasMore && flat.length > 0 && !failed
    const placeholders = loading && !(moreByButton && flat.length > 0)

    /** A press on a part of a stacked row that is its own control, kept from opening the row. */
    const keep = (event: MouseEvent) => event.stopPropagation()
    /** A press on a control inside a part of a stacked row, kept from opening the row; a press beside the control is the row's. */
    const keepControl = (event: MouseEvent) => {
        if (event.target instanceof Element && event.target.closest(CELL_CONTROL) !== null) event.stopPropagation()
    }

    /** A row's menu button, or nothing for a row without actions or a table with the button off. */
    const menuFor = (actions: DataAction[] | undefined, variant: 'ghost' | 'secondary') =>
        actions === undefined || actionButton === 'none' ? null : (
            <DropdownMenu>
                <DropdownMenuTrigger
                    render={<Button variant={variant} size="xs" square tabIndex={-1} aria-label={words.actions} />}
                    onClick={keep}
                >
                    {actionIcon}
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                    <MenuItems actions={actions} />
                </DropdownMenuContent>
            </DropdownMenu>
        )

    /**
     * The end of a stacked row's first line: with `inlineActions="always"`, the row's own actions
     * before its menu, so an action a row exists for stays one press away on a phone too.
     */
    const stackedEnd = (actions: DataAction[] | undefined) => {
        const menu = menuFor(actions, 'ghost')
        const inline = inlineActions === 'always' && actions !== undefined ? actions.filter(drawnInline) : []
        if (inline.length === 0) return menu
        return (
            <span data-slot="row-actions" className="flex shrink-0 items-center gap-0.5" onClick={keep}>
                {inline.map((action) => (
                    <InlineAction key={action.id} action={action} />
                ))}
                {menu}
            </span>
        )
    }

    /** A row's selection box in a stacked row or a card, or nothing when rows are not selected. */
    const boxFor = (entry: FlatRow<T>) =>
        selectable ? (
            <SelectBox
                later={later}
                aria-label={words.selectRow}
                tabIndex={-1}
                checked={selection.has(entry.key)}
                onCheckedChange={() => toggle(entry, false)}
            />
        ) : null

    /** A stacked row's lead columns before its title; a press on a control in one is the control's, beside it the row's. */
    // A lead stands at its own height, at least the title's line: a cover, or a name over its code, makes the line taller.
    const leadsOf = (entry: FlatRow<T>, listed: boolean) =>
        stackParts.lead.map((column) => (
            <span
                key={column.id}
                role={listed ? 'gridcell' : undefined}
                className="flex min-h-6 shrink-0 items-center"
                onClick={keepControl}
            >
                {column.cell(entry.row)}
            </span>
        ))

    /**
     * A stacked row's end values at the end of its title's line, before its menu, each on the title's
     * line and as wide as it is, the title giving way; a press on a control in one is the control's.
     */
    const endsOf = (entry: FlatRow<T>, listed: boolean) =>
        stackParts.end.length === 0 ? null : (
            <span data-slot="stack-end" className="flex max-w-1/2 min-w-0 shrink-0 items-center gap-2" onClick={keepControl}>
                {stackParts.end.map((column) => {
                    const value = column.cell(entry.row)
                    return (
                        <span
                            key={column.id}
                            ref={roomOf(column.id)}
                            role={listed ? 'gridcell' : undefined}
                            className="flex h-6 min-w-0 items-center text-sm tabular-nums"
                        >
                            {typeof value === 'string' || typeof value === 'number' ? (
                                <span title={String(value)} className="min-w-0 truncate">
                                    {value}
                                </span>
                            ) : (
                                inColumn(column.id, value)
                            )}
                        </span>
                    )
                })}
            </span>
        )

    /** Whether a stacked row draws a value; a card keeps every line, so all cards are one height. */
    const saidIn = (listed: boolean) => (value: ReactNode) =>
        !listed || (value !== null && value !== undefined && value !== false && value !== '')

    /** What a stacked card says for a column: its cell, or the whole fact its `stackLabel` function says. */
    const stackValue = (column: DataColumn<T>, row: T): ReactNode => {
        const value = column.cell(row)
        return typeof column.stackLabel === 'function' ? column.stackLabel(value, row) : value
    }

    /** Whether a stacked row draws a fact: as `saidIn`, and never one its `stackLabel` function says nothing for. */
    const factSaidIn = (listed: boolean) => (column: DataColumn<T>, value: ReactNode) =>
        saidIn(listed || typeof column.stackLabel === 'function')(value)

    /** The secondary facts in one muted line, the last of them giving way when the line is short. */
    const factsLine = (facts: { column: DataColumn<T>; value: ReactNode }[], listed: boolean, height: string, indent?: CSSProperties) => (
        <div
            role={listed ? 'gridcell' : undefined}
            className={cn('flex min-w-0 items-center gap-1.5 text-xs whitespace-nowrap text-muted-foreground', !listed && height)}
            style={indent}
        >
            {facts.map(({ column, value }, index) => (
                <Fragment key={column.id}>
                    {index > 0 && (
                        <span aria-hidden className="shrink-0 text-faint">
                            ·
                        </span>
                    )}
                    <span className={cn('min-w-0 truncate', index === facts.length - 1 ? 'shrink' : 'shrink-0')}>
                        {value}
                        {stackFactNamed(column) && ` ${stackName(column)}`}
                    </span>
                </Fragment>
            ))}
        </div>
    )

    /** Each primary value in body text over up to its `stackLines` lines. */
    const primaryLines = (entry: FlatRow<T>, listed: boolean, indent?: CSSProperties) =>
        stackParts.primary.map((column) => {
            const value = column.cell(entry.row)
            if (!saidIn(listed)(value)) return null
            return (
                <div
                    key={column.id}
                    ref={roomOf(column.id)}
                    role={listed ? 'gridcell' : undefined}
                    className="line-clamp-(--stack-lines) min-w-0 text-sm font-normal"
                    style={{ ...indent, '--stack-lines': column.stackLines ?? 2 } as CSSProperties}
                >
                    {inColumn(column.id, value)}
                </div>
            )
        })

    /**
     * What a stacked row shows under its title: each primary value over its lines, each line with its
     * column's name unless the column drops it, and the secondary facts in one muted line. A card
     * keeps every line, so all cards are one height; a narrow list leaves out a line with nothing to say.
     */
    const stackedLines = (entry: FlatRow<T>, listed: boolean) => {
        const indent: CSSProperties | undefined = listed && opens ? { paddingLeft: `${String(entry.depth * 1.25 + 1.5)}rem` } : undefined
        const said = saidIn(listed)
        const factSaid = factSaidIn(listed)
        const facts = stackParts.facts
            .map((column) => ({ column, value: stackValue(column, entry.row) }))
            .filter(({ column, value }) => factSaid(column, value))
        return (
            <>
                {primaryLines(entry, listed, indent)}
                {stackParts.lines.map((column) => {
                    if (column.edit !== undefined && edits !== undefined)
                        return inColumn(column.id, editing?.line(edits, entry, column, listed, indent))
                    const value = stackValue(column, entry.row)
                    if (!said(value)) return null
                    return (
                        <div
                            key={column.id}
                            role={listed ? 'gridcell' : undefined}
                            className={cn('flex min-w-0 gap-3 text-xs', listed ? 'items-baseline' : 'min-h-5 items-center')}
                            style={indent}
                        >
                            {stackLineNamed(column) && (
                                <span
                                    title={labels.cut.has(column.id) ? stackName(column) : undefined}
                                    className="w-(--stack-label) shrink-0 truncate text-muted-foreground"
                                >
                                    {stackName(column)}
                                </span>
                            )}
                            {/* Text is cut short itself with the whole of it in its title; a part such as a chip and a code keeps its own shape. */}
                            <span ref={roomOf(column.id)} className="flex min-w-0 flex-1">
                                {typeof value === 'string' || typeof value === 'number' ? (
                                    <span title={String(value)} className="min-w-0 truncate">
                                        {value}
                                    </span>
                                ) : (
                                    inColumn(column.id, value)
                                )}
                            </span>
                        </div>
                    )
                })}
                {facts.length > 0 && factsLine(facts, listed, 'h-6', indent)}
            </>
        )
    }

    /**
     * A compact stacked row: the selection box, the tree's control and the leads, then the title
     * over the primary values and one quiet line of facts, and the menu. An editable value opens on
     * a press, its editor taking its line's place while open.
     */
    const compactRow = (entry: FlatRow<T>, listed: boolean, box: ReactNode, menu: ReactNode) => {
        const title = stackParts.title
        const isOpen = (column: DataColumn<T>) => edits !== undefined && editing?.isOpen(edits, entry, column) === true
        const valueOf = (column: DataColumn<T>) =>
            column.edit !== undefined && edits !== undefined ? editing?.value(edits, entry, column) : column.cell(entry.row)
        const factSaid = factSaidIn(listed)
        const facts = stackParts.facts
            .filter((column) => factSaid(column, stackValue(column, entry.row)))
            .map((column) => ({
                column,
                value:
                    column.edit !== undefined && edits !== undefined ? editing?.value(edits, entry, column) : stackValue(column, entry.row),
            }))
        const open = stackParts.facts.find(isOpen)
        return (
            <div className="flex min-w-0 items-start gap-2 text-sm">
                {box !== null && (
                    <span role={listed ? 'gridcell' : undefined} className="flex h-6 items-center" onClick={keep}>
                        {box}
                    </span>
                )}
                {opens && (
                    <span role={listed ? 'gridcell' : undefined} className="flex h-6 items-center">
                        {treeControl(entry)}
                    </span>
                )}
                {leadsOf(entry, listed)}
                <div className="flex min-w-0 flex-1 flex-col">
                    {title !== undefined &&
                        (edits !== undefined && isOpen(title) ? (
                            editing?.line(edits, entry, title, listed, undefined, false)
                        ) : (
                            <div
                                className={cn(
                                    'flex min-w-0 items-center',
                                    title.stackTitle === 'free' ? 'min-h-6 py-0.5' : titleEdits && !listed ? STACK_EDIT_HEIGHT : 'h-6',
                                )}
                            >
                                <span
                                    role={listed ? 'gridcell' : undefined}
                                    className={cn('min-w-0 flex-1', title.stackTitle !== 'free' && 'truncate')}
                                >
                                    {inColumn(title.id, valueOf(title))}
                                </span>
                                {endsOf(entry, listed)}
                            </div>
                        ))}
                    {primaryLines(entry, listed)}
                    {open !== undefined && edits !== undefined
                        ? editing?.line(edits, entry, open, listed)
                        : facts.length > 0 && factsLine(facts, listed, factsEdit ? STACK_EDIT_HEIGHT : 'h-6')}
                </div>
                {menu !== null && (
                    <span role={listed ? 'gridcell' : undefined} className="flex h-6 items-center">
                        {menu}
                    </span>
                )}
            </div>
        )
    }

    /** A row with actions, with its right-click menu around it. */
    /** A row's grip, with `onReorder`: what drags it once the drag layer is here, and the same grip until then. */
    const rowGrip = (row: T, handle: DragHandleProps | undefined) => {
        const { ref, ...rest } = handle ?? {}
        return (
            <button
                {...rest}
                ref={ref}
                type="button"
                tabIndex={-1}
                data-row-grip=""
                aria-label={words.moveRow(labelOf(row))}
                onClick={(event) => event.stopPropagation()}
                className="mr-1 -ml-1.5 flex size-6 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground hover:bg-hover hover:text-foreground active:cursor-grabbing"
            >
                <GripVerticalIcon className="size-3.5" aria-hidden />
            </button>
        )
    }
    /** A stacked row's selection box with its grip before it, while the rows reorder. */
    const leadWithGrip = (entry: FlatRow<T>, grip: DragHandleProps | undefined, box: ReactNode): ReactNode =>
        gripped ? (
            <>
                {rowGrip(entry.row, grip)}
                {box}
            </>
        ) : (
            box
        )
    /** A row on the drag layer once it is here, else the row as it is. */
    const reorderRow = (entry: FlatRow<T>, draw: (drag?: TableRowDrag & Record<string, unknown>) => ReactElement) =>
        reorderLayer !== undefined && gripped ? (
            <reorderLayer.TableReorderRow key={entry.key} rowKey={entry.key} label={labelOf(entry.row)} row={entry.row}>
                {draw}
            </reorderLayer.TableReorderRow>
        ) : (
            draw()
        )
    /** The rows, on the drag layer once it is here. */
    const wrapRows = (body: ReactElement) =>
        reorderLayer !== undefined && gripped ? (
            <reorderLayer.TableReorderArea
                keys={rowKeys}
                kind={dragKind}
                onReorder={ordering ? onReorder : undefined}
                show={showRowAt}
                announceIn={dragSaid}
            >
                {body}
            </reorderLayer.TableReorderArea>
        ) : (
            body
        )
    const withMenu = (entry: FlatRow<T>, actions: DataAction[] | undefined, body: ReactElement) =>
        actions === undefined || menus === undefined ? (
            body
        ) : (
            <menus.ContextMenu key={entry.key} onOpenChange={(open) => open && setActive(entry.key)}>
                <menus.ContextMenuTrigger render={body} />
                <menus.ContextMenuContent className="w-48">
                    <MenuItems actions={actions} parts={menus} />
                </menus.ContextMenuContent>
            </menus.ContextMenu>
        )

    /**
     * An open row's detail, drawn under it: across the table's width under a table row, starting
     * where the row's first cell does and kept in view as the table scrolls sideways; under the card
     * of a stacked row. Its keys and presses are its own, never the table's.
     */
    const detailFor = (entry: FlatRow<T>, kind: 'row' | 'item' | 'card', ground?: string) => {
        if (!entry.open || detail === undefined) return null
        const said = detail(entry.row)
        if (said === undefined || said === null || said === false) return null
        const content = (
            <div
                role="gridcell"
                aria-colspan={kind === 'row' ? shown.length + (selectable ? 1 : 0) + (endWidth === undefined ? 0 : 1) : undefined}
                className={cn('min-w-0 text-sm', kind === 'row' && 'sticky left-0 py-3 pr-3')}
                style={
                    kind === 'row'
                        ? {
                              maxWidth: view.width,
                              paddingLeft: `calc(${selectable ? CHECK : '0rem'} + ${String(entry.depth * 1.25 + 1.5)}rem + ${list ? 'var(--density-panel-pad)' : '0.75rem'})`,
                          }
                        : kind === 'item'
                          ? { paddingLeft: `${String(entry.depth * 1.25 + 1.5)}rem` }
                          : undefined
                }
            >
                {said}
            </div>
        )
        const own = {
            key: `${entry.key}:detail`,
            role: 'row',
            'data-detail': entry.key,
            onClick: keep,
            onKeyDown: (event: KeyboardEvent) => event.stopPropagation(),
        }
        if (kind === 'item')
            return (
                <li {...own} className="px-(--density-panel-pad) pb-3">
                    {content}
                </li>
            )
        if (kind === 'card')
            return (
                <div {...own} className="min-w-0 rounded-surface border border-border bg-panel-ground px-3 py-2">
                    {content}
                </div>
            )
        return (
            <div {...own} className={cn('border-b border-border', ground)} style={{ minWidth: rowMin }}>
                {content}
            </div>
        )
    }
    /** The line under a branch whose children did not load: what the server did, and Try again. */
    const refusedLine = (line: RefusedLine<T>, kind: 'row' | 'item', index = 0) => {
        const said = (
            <>
                <span className="min-w-0 truncate text-critical">{words.refused ?? pageState.refused}</span>
                <button
                    type="button"
                    onClick={() => retryChildren(line.entry.key)}
                    className="flex shrink-0 items-center gap-1 rounded-sm text-xs text-foreground hover:underline focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid"
                >
                    <RotateCwIcon className="size-3.5" aria-hidden />
                    {words.retry ?? pageState.retry}
                </button>
            </>
        )
        const own = { key: line.key, role: 'row', 'data-refused': line.entry.key, onClick: keep }
        const indent = `${String((line.entry.depth + 1) * 1.25 + 1.5)}rem`
        if (kind === 'item')
            return (
                <li
                    {...own}
                    className="flex min-w-0 items-center gap-2 px-(--density-panel-pad) py-2 text-sm"
                    style={{ paddingLeft: indent }}
                >
                    <span role="gridcell" className="contents">
                        {said}
                    </span>
                </li>
            )
        return (
            <div
                {...own}
                aria-rowindex={index + 2}
                className={cn('border-b border-border bg-card text-sm', every ? 'min-h-(--density-row)' : 'h-(--density-row)')}
                style={{ minWidth: rowMin }}
            >
                <div
                    role="gridcell"
                    aria-colspan={shown.length + (selectable ? 1 : 0) + (endWidth === undefined ? 0 : 1)}
                    className={cn('sticky left-0 flex h-full min-w-0 items-center gap-2 pr-3', every && 'py-2')}
                    style={{
                        maxWidth: view.width,
                        paddingLeft: `calc(${selectable ? CHECK : '0rem'} + ${indent} + ${list ? 'var(--density-panel-pad)' : '0.75rem'})`,
                    }}
                >
                    {said}
                </div>
            </div>
        )
    }

    /** A row's own element with its open detail after it. */
    const withDetail = (entry: FlatRow<T>, body: ReactElement, kind: 'row' | 'item' | 'card', ground?: string) => {
        const after = detailFor(entry, kind, ground)
        if (after === null) return body
        return (
            <Fragment key={entry.key}>
                {body}
                {after}
            </Fragment>
        )
    }

    /** A row as a card: the app's card, with the selection box and the menu laid over its top corners. */
    const cardFor = (entry: FlatRow<T>, place?: number) => {
        const chosen = selection.has(entry.key)
        const isOpened = opened?.(entry.row) === true
        const actions = actionsOf(entry.row)
        const box = boxFor(entry)
        const menu = stacked ? stackedEnd(actions) : menuFor(actions, 'secondary')
        const title = stackParts.title
        const tone = rowTone?.(entry.row)
        // Stacked, the box, the title and the menu share the first line, and every line starts at the box's edge.
        const stackedCard = (grip: DragHandleProps | undefined) => (
            <div
                role="gridcell"
                data-tone={tone}
                className={cn(
                    'flex h-full flex-col rounded-surface border border-border px-3 py-2 group-hover/card:bg-hover',
                    tone !== undefined && tone !== 'muted' ? TONE_GROUND[tone] : 'bg-card',
                    tone === 'muted' && MUTED_ITEM,
                )}
            >
                {compact ? (
                    compactRow(entry, false, leadWithGrip(entry, grip, box), menu)
                ) : (
                    <>
                        <div
                            className={cn(
                                'flex min-w-0 gap-2',
                                title?.stackTitle === 'free' ? 'min-h-6 items-start' : 'min-h-6 items-center',
                            )}
                        >
                            {gripped && rowGrip(entry.row, grip)}
                            {box !== null && (
                                <span className="flex" onClick={keep}>
                                    {box}
                                </span>
                            )}
                            {opens && treeControl(entry)}
                            {leadsOf(entry, false)}
                            {/* The title keeps to its line: a cell of two lines, a name over its code, shows its first. */}
                            {title?.stackTitle === 'free' ? (
                                <span className="min-w-0 flex-1 py-0.5 text-sm font-medium">
                                    {inColumn(title.id, title.cell(entry.row))}
                                </span>
                            ) : (
                                <span className="h-6 min-w-0 flex-1 truncate text-sm leading-6 font-medium">
                                    {title === undefined ? null : inColumn(title.id, title.cell(entry.row))}
                                </span>
                            )}
                            {endsOf(entry, false)}
                            {menu}
                        </div>
                        {stackedLines(entry, false)}
                    </>
                )}
            </div>
        )
        const draw = ({
            grip,
            ref: dragRef,
            'data-dragging': dragged,
            className: passedClass,
            ...passed
        }: TableRowDrag & Record<string, unknown> = {}) => (
            <div
                key={entry.key}
                {...passed}
                ref={dragRef}
                data-dragging={dragged}
                id={rowDomId(tableId, entry.key)}
                role="row"
                aria-selected={selectable ? chosen : opened === undefined ? undefined : isOpened}
                data-row={entry.key}
                data-card={tops === undefined ? undefined : place}
                data-active={entry.key === marked || undefined}
                onClick={(event) => press(entry, event)}
                className={cn(
                    'group/card relative min-w-0 overflow-hidden rounded-surface [&>*:first-child]:h-full',
                    pressable && 'cursor-pointer',
                    chosen ? 'ring-2 ring-primary' : isOpened && 'ring-2 ring-ring/60',
                    'group-focus-visible/table:data-active:ring-focus group-focus-visible/table:data-active:ring-ring',
                    dragged === true && 'opacity-40',
                    typeof passedClass === 'string' && passedClass,
                )}
                style={grows ? { minHeight: cardPixels } : { height: cardPixels }}
            >
                {stacked ? (
                    stackedCard(grip)
                ) : (
                    <div role="gridcell" className="[&>*:first-child]:h-full">
                        {card?.(entry.row)}
                    </div>
                )}
                {stacked && rowAt?.key === entry.key && <RowLine part={rowAt.part} inside />}
                {!stacked && box !== null && (
                    <span
                        role="gridcell"
                        onClick={keep}
                        className={cn(
                            'absolute top-2 left-2 flex rounded-md bg-background/85 p-1 opacity-0 group-hover/card:opacity-100',
                            (chosen || selection.size > 0) && 'opacity-100',
                        )}
                    >
                        {box}
                    </span>
                )}
                {!stacked && menu !== null && (
                    <span
                        role="gridcell"
                        className={cn(
                            'absolute top-2 right-2',
                            actionButton === 'hover' && 'opacity-0 group-hover/card:opacity-100 has-data-popup-open:opacity-100',
                        )}
                    >
                        {menu}
                    </span>
                )}
            </div>
        )
        return stacked ? withDetail(entry, withMenu(entry, actions, reorderRow(entry, draw)), 'card') : withMenu(entry, actions, draw())
    }

    /**
     * A placeholder for a stacked row on its way, in the shape its rows draw: a card, or a listed
     * row, with its title and each of its lines as a bar, as a table's placeholder rows bar each cell.
     */
    const stackedPlaceholder = (index: number, item: boolean) => {
        const bar = (width: string, height = 'h-2.5') => <Skeleton className={cn(height, width)} />
        const head = (
            <div className={cn('flex min-w-0 items-center gap-2', item ? 'h-5' : 'h-6')}>
                {selectable && <Skeleton className="size-4 shrink-0 rounded-sm" />}
                {bar(PLACEHOLDER_WIDTHS[index % PLACEHOLDER_WIDTHS.length], 'h-3')}
                {stackParts.end.length > 0 && <Skeleton className="ml-auto h-2.5 w-12 shrink-0" />}
            </div>
        )
        const facts = stackParts.facts.length > 0 && (
            <div className={cn('flex items-center gap-3', item ? 'h-4' : 'h-6')}>
                {stackParts.facts.slice(0, 4).map((column) => (
                    <Skeleton key={column.id} className="h-2.5 w-12" />
                ))}
            </div>
        )
        const lines = compact ? null : (
            <>
                {stackParts.primary.map((column) => (
                    <div
                        key={column.id}
                        className="flex flex-col justify-center gap-1.5"
                        style={item ? undefined : { height: (column.stackLines ?? 2) * STACK_PRIMARY_LINE }}
                    >
                        {Array.from({ length: column.stackLines ?? 2 }, (_, line) => (
                            <Skeleton key={line} className={cn('h-2.5', line === 0 ? 'w-4/5' : 'w-3/5')} />
                        ))}
                    </div>
                ))}
                {stackParts.lines.map((column, line) => (
                    <div key={column.id} className={cn('flex min-w-0 items-center gap-2', item ? 'h-4' : 'min-h-5')}>
                        {stackLineNamed(column) && bar('w-16 shrink-0')}
                        {bar(PLACEHOLDER_WIDTHS[(index + line + 1) % PLACEHOLDER_WIDTHS.length])}
                    </div>
                ))}
            </>
        )
        if (item)
            return (
                <li
                    key={`loading-${String(index)}`}
                    aria-hidden
                    className={cn('flex flex-col gap-1 overflow-hidden px-(--density-panel-pad)', compact ? 'py-2' : 'py-2.5')}
                    style={{ height: listedPixels }}
                >
                    {head}
                    {lines}
                    {facts}
                </li>
            )
        return (
            <div
                key={`loading-${String(index)}`}
                aria-hidden
                className="flex min-w-0 flex-col overflow-hidden rounded-surface border border-border bg-card px-3 py-2"
                style={{ height: cardPixels }}
            >
                {head}
                {lines}
                {facts}
            </div>
        )
    }
    // A listed placeholder's height: its padding, its title, and its lines with the gaps between them.
    const listedLines = [
        LISTED_TITLE,
        ...(compact
            ? []
            : [
                  ...stackParts.primary.map((column) => (column.stackLines ?? 2) * (LISTED_BAR + 6) - 6),
                  ...stackParts.lines.map(() => LISTED_LINE),
              ]),
        ...(stackParts.facts.length > 0 ? [LISTED_LINE] : []),
    ]
    const listedPixels = (compact ? 16 : 20) + listedLines.reduce((sum, line) => sum + line + 4, -4)
    /**
     * How many placeholders stand for rows on their way: as many as fill the view while there are
     * none, never more, so a table as tall as its rows does not grow with them; a few after rows.
     */
    const placeholderCount = (tall: number) => (flat.length === 0 ? Math.max(3, Math.floor(view.height / tall)) : 3)

    return (
        // Contained, so the table takes its width from its container and never widens a grid, a flex row or the page;
        // at least 15rem, so a container that sizes itself to its content still gets a readable table.
        <TableCellContext value={cell}>
            <div
                className={cn(
                    'flex min-h-0 min-w-60 flex-col overflow-hidden bg-card text-foreground [contain:inline-size]',
                    framed && 'rounded-surface border border-border-strong',
                    className,
                )}
                style={{ '--stack-label': `${String(labels.width)}px` } as CSSProperties}
            >
                {barShown && (
                    <ListingBar
                        search={search}
                        toolbar={toolbar}
                        selection={
                            selection.size > 0 ? (
                                <SelectionBar
                                    count={selection.size}
                                    onClear={clear}
                                    offer={
                                        offerEvery && (
                                            <Button
                                                variant="link"
                                                size="xs"
                                                onClick={() =>
                                                    paging === 'client' ? setSelection(new Set(allKeys)) : onSelectAllPages?.()
                                                }
                                            >
                                                {words.selectEvery(everyCount)}
                                            </Button>
                                        )
                                    }
                                    words={{
                                        selected: (count) => (everyChosen ? words.allSelected(everyCount) : words.selected(count)),
                                        clear: words.clear,
                                        label: words.selection,
                                    }}
                                >
                                    {bulkActions?.(selection, clear)}
                                </SelectionBar>
                            ) : undefined
                        }
                        // An empty or failed table says so in its own words, and one loading its first rows has
                        // nothing to count yet, so the bar adds no count of nothing.
                        count={
                            selection.size > 0 || failed || drawn.length === 0
                                ? undefined
                                : hasMore && total === undefined
                                  ? words.loaded(allCount(rows, treeKids))
                                  : words.rows(total ?? allCount(rows, treeKids))
                        }
                        end={
                            <>
                                {sortMenu && selection.size === 0 && (
                                    <DropdownMenu>
                                        <DropdownMenuTrigger render={<Button variant="ghost" size="sm" />}>
                                            {sort === null ? (
                                                <ArrowUpDownIcon />
                                            ) : sort.direction === 'asc' ? (
                                                <ArrowUpIcon />
                                            ) : (
                                                <ArrowDownIcon />
                                            )}
                                            {sortColumn?.header ?? words.sort}
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end" className="w-48">
                                            {later !== undefined && (
                                                <later.SortChoices
                                                    columns={sortable}
                                                    sort={sort}
                                                    onColumn={(value) => {
                                                        if (paging !== undefined) setPage(0)
                                                        setSort(
                                                            value === '' ? null : { column: value, direction: sort?.direction ?? 'asc' },
                                                        )
                                                    }}
                                                    onSortChange={setSort}
                                                    words={words}
                                                />
                                            )}
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                )}
                                {card !== undefined && !stacked && (
                                    <div className="flex items-center gap-0.5 rounded-md bg-muted p-0.5">
                                        {(['table', 'grid'] as const).map((one) => (
                                            <IconButton
                                                label={one === 'table' ? words.tableView : words.gridView}
                                                key={one}
                                                size="xs"
                                                pressed={shownView === one}
                                                onClick={() => setShownView(one)}
                                                className={cn(
                                                    'text-muted-foreground',
                                                    shownView === one && 'bg-background text-foreground shadow-surface hover:bg-background',
                                                )}
                                            >
                                                {one === 'table' ? <TableIcon /> : <LayoutGridIcon />}
                                            </IconButton>
                                        ))}
                                    </div>
                                )}
                                {columnMenu && (
                                    <Popover>
                                        <PopoverTrigger render={<Button variant="ghost" size="sm" square aria-label={words.columns} />}>
                                            <Columns3Icon />
                                        </PopoverTrigger>
                                        <PopoverContent
                                            align="end"
                                            aria-label={words.columns}
                                            className="w-64 max-w-(--available-width) gap-0 p-1"
                                        >
                                            <p className="px-1.5 py-1 text-xs font-medium text-muted-foreground">{words.columns}</p>
                                            {later !== undefined && (
                                                <later.ColumnChoices
                                                    columns={menuColumns}
                                                    hidden={hidden}
                                                    onHiddenChange={setHidden}
                                                    onMove={reorder ? move : undefined}
                                                    words={words}
                                                />
                                            )}
                                        </PopoverContent>
                                    </Popover>
                                )}
                            </>
                        }
                    />
                )}
                {ordering && (
                    <span aria-live="polite" className="sr-only">
                        {rowSaid}
                    </span>
                )}
                {/* A grid holds only rows, so what a drag says to a screen reader is before it. */}
                {gripped && <div ref={setDragSaid} />}
                <div
                    ref={gridBox}
                    // Rows that open, and groups, say so to a screen reader only in a treegrid.
                    role={opens || grouped ? 'treegrid' : 'grid'}
                    aria-label={label}
                    aria-rowcount={failed ? 1 : drawn.length + 1}
                    aria-multiselectable={selectable || undefined}
                    aria-activedescendant={activeCellId ?? activeRowId}
                    tabIndex={0}
                    onKeyDown={onKeyDown}
                    onContextMenu={onMenuEvent}
                    // A press on the table's empty ground, past its rows, leaves it, as a press outside would.
                    onMouseDown={(event) => {
                        if (event.target instanceof Element && onGround(event.target)) {
                            event.preventDefault()
                            if (event.currentTarget.contains(document.activeElement) && document.activeElement instanceof HTMLElement)
                                document.activeElement.blur()
                        }
                    }}
                    onFocus={(event) => {
                        // The table itself taking the focus, from Tab or a press, leaves the head row for the rows.
                        if (event.target === event.currentTarget) setHeadAt(undefined)
                        // The row at the top of the view becomes the active one, unless one still in the rows is.
                        if ((active === undefined || activeIndex === -1) && flat.length > 0 && !failed) {
                            const box = scroller.current
                            // Rows drawn whole are as tall as they grow, so the first one reaching into the view is found on the page.
                            const shownTop =
                                whole && box !== null
                                    ? Array.from(box.querySelectorAll<HTMLElement>('[data-row]')).find(
                                          (element) => element.getBoundingClientRect().bottom > box.getBoundingClientRect().top,
                                      )?.dataset.row
                                    : topRow(drawn, flat, { top: box?.scrollTop ?? 0, lineHeight, perLine, grid: gridView })?.key
                            setActive(shownTop ?? flat[0].key)
                        }
                        if (edits !== undefined) editing?.focus(edits)
                    }}
                    data-measuring={measuringContent || undefined}
                    className="group/table relative flex min-h-0 flex-1 flex-col outline-none data-measuring:[&_[data-measure=skip]]:hidden"
                >
                    {showHeads && (
                        // The head stands above the rows' scroller, so the scroll bar starts under it; it follows the
                        // rows sideways, and is padded by the width of their scroll bar so its columns stay over theirs.
                        <div
                            ref={headBox}
                            onScroll={(event) => {
                                const box = scroller.current
                                if (box !== null && box.scrollLeft !== event.currentTarget.scrollLeft)
                                    box.scrollLeft = event.currentTarget.scrollLeft
                            }}
                            className="shrink-0 overflow-hidden bg-table-head-ground bg-[linear-gradient(to_top,var(--table-head-line)_1px,transparent_1px)]"
                            style={gutter > 0 ? { paddingRight: gutter } : undefined}
                        >
                            {banded && (
                                <div
                                    role="row"
                                    className={cn(
                                        'grid items-center',
                                        TABLE_HEAD_ROW,
                                        list ? 'h-(--density-panel-head)' : 'h-(--density-row)',
                                        spaced,
                                        TABLE_HEAD_TEXT,
                                    )}
                                    style={grid}
                                >
                                    {selectable && <span aria-hidden className={cn(pinned, 'left-0 h-full')} />}
                                    {columnBands(shown).map((run) =>
                                        run.band === undefined ? (
                                            <span
                                                key={shown[run.start].id}
                                                aria-hidden
                                                className={cn(
                                                    'h-full',
                                                    run.start === 0 && cn(pinned, selectable ? 'left-(--check)' : 'left-0'),
                                                    bandEdge(run.start) && edge,
                                                )}
                                                style={run.start === 0 ? ({ '--check': CHECK } as React.CSSProperties) : undefined}
                                            />
                                        ) : (
                                            <span
                                                key={`band:${shown[run.start].id}`}
                                                role="columnheader"
                                                aria-colspan={run.span}
                                                title={run.band}
                                                className={cn('flex h-full min-w-0 items-center', pad, bandEdge(run.start) && edge)}
                                                style={{ gridColumn: `span ${String(run.span)}` }}
                                            >
                                                <span className="truncate">{run.band}</span>
                                            </span>
                                        ),
                                    )}
                                    {endWidth !== undefined && <span aria-hidden className={cn(pinnedEnd, 'right-0 h-full')} />}
                                </div>
                            )}
                            <div
                                role="row"
                                aria-rowindex={1}
                                className={cn(
                                    'grid items-center',
                                    TABLE_HEAD_ROW,
                                    list ? 'min-h-(--density-panel-head)' : 'min-h-(--density-row)',
                                    spaced,
                                    TABLE_HEAD_TEXT,
                                )}
                                style={grid}
                            >
                                {selectable && (
                                    <span role="columnheader" className={cn(pinned, 'left-0 flex h-full items-center justify-center')}>
                                        <SelectBox
                                            later={later}
                                            aria-label={words.selectAll}
                                            checked={headChosen}
                                            indeterminate={!headChosen && selection.size > 0}
                                            onCheckedChange={chooseHead}
                                        />
                                    </span>
                                )}
                                {shown.map((column, index) => {
                                    const sorted = sort?.column === column.id ? sort.direction : undefined
                                    const head = headRef(column.id)
                                    const nameAlign =
                                        column.align === 'end' ? 'text-end' : column.align === 'center' ? 'text-center' : 'text-start'
                                    return (
                                        <span
                                            key={column.id}
                                            ref={(element) => {
                                                head.current = element
                                            }}
                                            role="columnheader"
                                            data-track={column.id}
                                            aria-sort={sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : undefined}
                                            className={cn(
                                                'relative flex h-full min-w-0 items-center',
                                                pad,
                                                column.align === 'end' && 'justify-end',
                                                column.align === 'center' && 'justify-center',
                                                // One line of a name fills the row's height exactly, its rule below included; a name wrapped to two grows it.
                                                tallHeads
                                                    ? 'py-1.5'
                                                    : list
                                                      ? 'py-[calc((var(--density-panel-head)-1lh-1px)/2)]'
                                                      : 'py-[calc((var(--density-row)-1lh-1px)/2)]',
                                                index === 0 && cn(pinned, selectable ? 'left-(--check)' : 'left-0'),
                                                bandEdge(index) && edge,
                                            )}
                                            style={index === 0 ? ({ '--check': CHECK } as React.CSSProperties) : undefined}
                                        >
                                            {index === 0 && gripped && <span aria-hidden className="mr-1 w-6 shrink-0" />}
                                            {column.sortValue === undefined ? (
                                                column.head === undefined ? (
                                                    <span data-head-name className={cn(HEAD_NAME, nameAlign)} title={column.header}>
                                                        {column.header}
                                                    </span>
                                                ) : (
                                                    <span className="min-w-0">{column.head}</span>
                                                )
                                            ) : (
                                                <button
                                                    type="button"
                                                    tabIndex={-1}
                                                    // Focused from the head row's keys, or by a press, the keys go on from this head.
                                                    onFocus={() => setHeadAt(column.id)}
                                                    onClick={() => nextSort(column)}
                                                    className={cn(
                                                        // A button keeps its own case unless told, so the head's case reaches the sortable ones.
                                                        'flex min-w-0 items-center gap-1 rounded-sm [text-transform:inherit] outline-none hover:text-foreground focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid',
                                                        column.align === 'end' && 'flex-row-reverse',
                                                        sorted !== undefined && 'text-foreground',
                                                    )}
                                                >
                                                    {column.head === undefined ? (
                                                        <span data-head-name className={cn(HEAD_NAME, nameAlign)} title={column.header}>
                                                            {column.header}
                                                        </span>
                                                    ) : (
                                                        <span className="min-w-0">{column.head}</span>
                                                    )}
                                                    {sorted === 'asc' && <ArrowUpIcon className="size-3.5 shrink-0" />}
                                                    {sorted === 'desc' && <ArrowDownIcon className="size-3.5 shrink-0" />}
                                                </button>
                                            )}
                                            {canResize && column.resizable !== false && (
                                                // The handle's keys move the column, not the active row.
                                                <span className="contents" onKeyDown={(event) => event.stopPropagation()}>
                                                    <ResizeHandle
                                                        target={head}
                                                        follow={false}
                                                        size={widths[column.id]}
                                                        onSize={(size) => setWidths({ ...widths, [column.id]: size })}
                                                        onReset={() => {
                                                            const next = { ...widths }
                                                            delete next[column.id]
                                                            setWidths(next)
                                                        }}
                                                        min={column.minSize ?? 64}
                                                        max={2000}
                                                        label={words.resize(column.header)}
                                                        className="absolute inset-y-0 right-0 mx-0 pointer-coarse:hidden"
                                                    />
                                                </span>
                                            )}
                                        </span>
                                    )
                                })}
                                {endWidth !== undefined && (
                                    <span role="columnheader" aria-label={words.actions} className={cn(pinnedEnd, 'right-0 h-full')} />
                                )}
                            </div>
                        </div>
                    )}
                    <div
                        ref={setScroller}
                        onScroll={(event) => {
                            if (headBox.current !== null) headBox.current.scrollLeft = event.currentTarget.scrollLeft
                            // A scroll that draws nothing new, within the lines drawn or sideways, renders nothing.
                            const next = viewOf(event.currentTarget)
                            setView((before) => (tops !== undefined || redraws(before, next, lineWindow, moreRows) ? next : before))
                        }}
                        className="relative min-h-0 flex-1 overflow-auto"
                    >
                        {/* Measures the row and card sizes without adding to what scrolls. */}
                        <div aria-hidden className="pointer-events-none invisible absolute size-0 overflow-hidden">
                            <div ref={probe} className="h-(--density-row) w-px" />
                            <div ref={cardProbe} style={{ width: cardWidth, height: cardHeight }} />
                            <div ref={widthProbe} style={{ width: rowMin }} />
                            <div ref={editProbe} className={cn(STACK_EDIT_HEIGHT, 'w-px')} />
                            {stacked && (
                                <div ref={labelProbe} className="w-max text-xs">
                                    <span className="block w-48" />
                                    {stackParts.lines.map(
                                        (column) =>
                                            (stackLineNamed(column) || (column.stackLabel !== false && column.edit !== undefined)) && (
                                                <span key={column.id} data-label={column.id} className="block w-max whitespace-nowrap">
                                                    {stackName(column)}
                                                </span>
                                            ),
                                    )}
                                </div>
                            )}
                            <div
                                ref={stackProbe}
                                style={{
                                    width:
                                        stackBelow === false ? 0 : typeof stackBelow === 'number' ? `${String(stackBelow)}px` : stackBelow,
                                }}
                            />
                        </div>
                        {failed ? (
                            // What the table says in place of its rows is read and pressed as any text and control are.
                            <div data-table-says="" role="row" className="contents">
                                <div role="gridcell" className="contents">
                                    <PageState
                                        loading={false}
                                        error={error}
                                        status={status}
                                        problems={problems}
                                        onRetry={onRetry}
                                        frame={false}
                                        words={words}
                                    >
                                        {null}
                                    </PageState>
                                </div>
                            </div>
                        ) : drawn.length === 0 && !loading ? (
                            <div data-table-says="" role="row" className="contents">
                                <div role="gridcell" className="contents">
                                    {empty === undefined || typeof empty === 'string' ? (
                                        <p className="px-(--density-panel-pad) py-3 text-sm text-muted-foreground">
                                            {empty ?? words.empty}
                                        </p>
                                    ) : (
                                        empty
                                    )}
                                </div>
                            </div>
                        ) : listed ? (
                            wrapRows(
                                <ul role="rowgroup" className="divide-y divide-border">
                                    {drawn.map((entry) => {
                                        if (isRefusedLine(entry)) return refusedLine(entry, 'item')
                                        if (isGroupHead(entry))
                                            return (
                                                <li
                                                    key={`group:${entry.key}`}
                                                    role="row"
                                                    aria-expanded={!entry.folded}
                                                    data-group={entry.key}
                                                    onClick={() => foldGroup(entry.key)}
                                                    className={cn(
                                                        'flex min-w-0 cursor-pointer items-center bg-panel-ground px-(--density-panel-pad) py-1.5',
                                                        GROUP_HEAD_TEXT,
                                                    )}
                                                >
                                                    {selectable && (
                                                        <span
                                                            role="gridcell"
                                                            className="mr-2 flex"
                                                            onClick={(event) => event.stopPropagation()}
                                                        >
                                                            {groupBox(entry)}
                                                        </span>
                                                    )}
                                                    <span role="gridcell" className="contents">
                                                        {groupTitle(entry)}
                                                    </span>
                                                </li>
                                            )
                                        const chosen = selection.has(entry.key)
                                        const isOpened = opened?.(entry.row) === true
                                        const title = stackParts.title
                                        const actions = actionsOf(entry.row)
                                        const box = boxFor(entry)
                                        const menu = stackedEnd(actions)
                                        const tone = rowTone?.(entry.row)
                                        const item = ({
                                            grip,
                                            ref: dragRef,
                                            'data-dragging': dragged,
                                            className: passedClass,
                                            ...passed
                                        }: TableRowDrag & Record<string, unknown> = {}) => (
                                            <li
                                                key={entry.key}
                                                {...passed}
                                                ref={dragRef}
                                                data-dragging={dragged}
                                                id={rowDomId(tableId, entry.key)}
                                                role="row"
                                                data-tone={tone}
                                                aria-selected={selectable ? chosen : opened === undefined ? undefined : isOpened}
                                                aria-expanded={entry.branch ? entry.open : undefined}
                                                aria-level={tree ? entry.depth + 1 : undefined}
                                                data-row={entry.key}
                                                data-active={entry.key === marked || undefined}
                                                onClick={(event) => press(entry, event)}
                                                className={cn(
                                                    'flex flex-col gap-1 px-(--density-panel-pad) text-sm',
                                                    // A row and its open detail read as one item, with no line between them.
                                                    '[&:has(+[data-detail])]:border-b-0',
                                                    compact ? 'py-2' : 'py-2.5',
                                                    tone !== undefined && tone !== 'muted' && TONE_GROUND[tone],
                                                    tone === 'muted' && MUTED_ITEM,
                                                    hover && 'hover:bg-hover',
                                                    pressable && 'cursor-pointer',
                                                    (chosen || isOpened) && 'bg-secondary hover:bg-secondary',
                                                    'group-focus-visible/table:data-active:shadow-[inset_2px_0_0_var(--ring)]',
                                                    gripped && 'relative',
                                                    dragged === true && 'opacity-40',
                                                    typeof passedClass === 'string' && passedClass,
                                                )}
                                            >
                                                {rowAt?.key === entry.key && <RowLine part={rowAt.part} />}
                                                {compact ? (
                                                    compactRow(entry, true, leadWithGrip(entry, grip, box), menu)
                                                ) : (
                                                    <>
                                                        <div className="flex min-w-0 items-center gap-2">
                                                            {gripped && (
                                                                <span role="gridcell" className="contents">
                                                                    {rowGrip(entry.row, grip)}
                                                                </span>
                                                            )}
                                                            {box !== null && (
                                                                <span role="gridcell" className="flex" onClick={keep}>
                                                                    {box}
                                                                </span>
                                                            )}
                                                            {leadsOf(entry, true)}
                                                            {title !== undefined && (
                                                                <div
                                                                    role="gridcell"
                                                                    className="flex min-w-0 flex-1 items-center font-medium"
                                                                >
                                                                    {opens && treeControl(entry)}
                                                                    <span className="min-w-0 truncate">{title.cell(entry.row)}</span>
                                                                </div>
                                                            )}
                                                            {endsOf(entry, true)}
                                                            {menu !== null && (
                                                                <span role="gridcell" className="contents">
                                                                    {menu}
                                                                </span>
                                                            )}
                                                        </div>
                                                        {stackedLines(entry, true)}
                                                    </>
                                                )}
                                            </li>
                                        )
                                        return withDetail(entry, withMenu(entry, actions, reorderRow(entry, item)), 'item')
                                    })}
                                    {placeholders &&
                                        Array.from({ length: placeholderCount(listedPixels + 1) }, (_, index) =>
                                            stackedPlaceholder(index, true),
                                        )}
                                </ul>,
                            )
                        ) : gridView && groupHeads !== undefined ? (
                            <div className="flex flex-col gap-4 p-4">
                                {groupHeads.map((head) => (
                                    <section key={head.key} role="rowgroup" data-group={head.key}>
                                        <div
                                            role="row"
                                            aria-expanded={!head.folded}
                                            className={cn('flex min-w-0 items-center', GROUP_HEAD_TEXT)}
                                        >
                                            {selectable && (
                                                <span role="gridcell" className="mr-2 flex">
                                                    {groupBox(head)}
                                                </span>
                                            )}
                                            <span role="gridcell" className="contents">
                                                {groupTitle(head)}
                                            </span>
                                        </div>
                                        {!head.folded && (
                                            <div
                                                className="mt-2 grid gap-4"
                                                style={{ gridTemplateColumns: `repeat(${String(perLine)}, minmax(0, 1fr))` }}
                                            >
                                                {head.entries.map((entry) => cardFor(entry))}
                                            </div>
                                        )}
                                    </section>
                                ))}
                            </div>
                        ) : gridView ? (
                            wrapRows(
                                <div
                                    className="px-4 pt-4 [overflow-anchor:none]"
                                    style={{ minHeight: tops === undefined ? lines * lineHeight + GAP : tops[tops.length - 1] + GAP }}
                                >
                                    <div style={{ height: tops === undefined ? firstLine * lineHeight : tops[first] }} />
                                    <div
                                        className="grid gap-4"
                                        style={{ gridTemplateColumns: `repeat(${String(perLine)}, minmax(0, 1fr))` }}
                                    >
                                        {flat.slice(first, last).map((entry, offset) => cardFor(entry, first + offset))}
                                        {placeholders &&
                                            (stacked
                                                ? Array.from({ length: placeholderCount(lineHeight) }, (_, index) =>
                                                      stackedPlaceholder(index, false),
                                                  )
                                                : Array.from(
                                                      {
                                                          length:
                                                              flat.length === 0
                                                                  ? perLine * Math.max(1, Math.ceil(view.height / lineHeight))
                                                                  : perLine,
                                                      },
                                                      (_, index) => (
                                                          <Skeleton
                                                              key={`loading-${String(index)}`}
                                                              className="rounded-surface"
                                                              style={{ height: cardPixels }}
                                                          />
                                                      ),
                                                  ))}
                                    </div>
                                </div>,
                            )
                        ) : (
                            wrapRows(
                                <div
                                    style={whole ? { minWidth: rowMin } : { height: drawn.length * rowHeight, minWidth: rowMin }}
                                    className="relative"
                                >
                                    {!whole && <div style={{ height: first * rowHeight }} />}
                                    {drawn.slice(first, last).map((entry, offset) => {
                                        if (isGroupHead(entry)) return groupRow(entry, first + offset)
                                        if (isRefusedLine(entry)) return refusedLine(entry, 'row', first + offset)
                                        const chosen = selection.has(entry.key)
                                        const isOpened = opened?.(entry.row) === true
                                        const state = selectable ? branchState(entry) : 'none'
                                        const actions = actionsOf(entry.row)
                                        // Every other line on the zebra's ground, counted from the table's first line so a
                                        // line keeps its stripe as the table scrolls; a row's detail shares its ground.
                                        const tone = rowTone?.(entry.row)
                                        const ground =
                                            tone !== undefined && tone !== 'muted'
                                                ? TONE_GROUND[tone]
                                                : (first + offset) % 2 === 1
                                                  ? 'bg-table-zebra'
                                                  : 'bg-card'
                                        const row = ({
                                            grip,
                                            ref: dragRef,
                                            'data-dragging': draggedRow,
                                            className: passedClass,
                                            ...passed
                                        }: TableRowDrag & Record<string, unknown> = {}) => (
                                            <div
                                                key={entry.key}
                                                {...passed}
                                                ref={dragRef}
                                                data-dragging={draggedRow}
                                                id={rowDomId(tableId, entry.key)}
                                                role="row"
                                                data-tone={tone}
                                                aria-rowindex={first + offset + 2}
                                                aria-selected={selectable ? chosen : opened === undefined ? undefined : isOpened}
                                                aria-expanded={entry.branch ? entry.open : undefined}
                                                aria-level={tree ? entry.depth + 1 : undefined}
                                                aria-busy={(entry.waiting && !refusedNow(entry)) || undefined}
                                                data-row={entry.key}
                                                data-active={entry.key === marked || undefined}
                                                onClick={(event) => press(entry, event)}
                                                className={cn(
                                                    'group/row grid cursor-default items-center border-b border-border text-sm',
                                                    ground,
                                                    tone === 'muted' && MUTED_CELLS,
                                                    spaced,
                                                    list && first + offset === drawn.length - 1 && 'border-b-0',
                                                    every ? 'min-h-(--density-row)' : 'h-(--density-row)',
                                                    hover && 'hover:bg-hover',
                                                    pressable && 'cursor-pointer',
                                                    (chosen || isOpened) && 'bg-secondary hover:bg-secondary',
                                                    'group-focus-visible/table:data-active:shadow-[inset_2px_0_0_var(--ring)]',
                                                    cellFocus === 'row' && 'group-focus-within/table:has-data-cell-active:bg-hover',
                                                    gripped && 'relative',
                                                    draggedRow === true && 'opacity-40',
                                                    typeof passedClass === 'string' && passedClass,
                                                )}
                                                style={grid}
                                            >
                                                {rowAt?.key === entry.key && <RowLine part={rowAt.part} />}
                                                {selectable && (
                                                    <span
                                                        role="gridcell"
                                                        className={cn(pinned, 'left-0 flex h-full items-center justify-center')}
                                                    >
                                                        <SelectBox
                                                            later={later}
                                                            aria-label={words.selectRow}
                                                            tabIndex={-1}
                                                            checked={state === 'all'}
                                                            indeterminate={state === 'some'}
                                                            onClick={(event) => event.stopPropagation()}
                                                            onCheckedChange={(event) => toggle(entry, event.shiftKey)}
                                                        />
                                                    </span>
                                                )}
                                                {shown.map((column, index) => {
                                                    const pinnedHere = index === 0 && pinned !== ''
                                                    const cellProps =
                                                        edits === undefined
                                                            ? undefined
                                                            : editing?.cellProps(edits, entry, column, pinnedHere)
                                                    const filled = column.fill?.(entry.row)
                                                    return (
                                                        <span
                                                            key={column.id}
                                                            role="gridcell"
                                                            data-track={column.id}
                                                            data-pinned={pinnedHere || undefined}
                                                            data-filled={
                                                                filled === undefined ? undefined : filled.solid === true ? 'solid' : 'tint'
                                                            }
                                                            {...cellProps}
                                                            id={cellProps?.['data-cell-active'] === true ? activeCellId : undefined}
                                                            className={cn(
                                                                'flex h-full min-w-0 items-center',
                                                                pad,
                                                                bandEdge(index) && edge,
                                                                every && 'py-2',
                                                                column.align === 'end' && 'justify-end tabular-nums',
                                                                column.align === 'center' && 'justify-center',
                                                                index === 0 && cn(pinned, selectable ? 'left-(--check)' : 'left-0'),
                                                                filled !== undefined &&
                                                                    (filled.solid === true
                                                                        ? 'bg-(--fill) text-on-fill'
                                                                        : 'bg-[color-mix(in_oklab,var(--fill)_24%,var(--card))]'),
                                                                cellProps?.className,
                                                            )}
                                                            style={
                                                                index === 0 || filled !== undefined
                                                                    ? ({
                                                                          '--check': index === 0 ? CHECK : undefined,
                                                                          '--fill': filled?.color,
                                                                      } as React.CSSProperties)
                                                                    : undefined
                                                            }
                                                        >
                                                            {index === 0 && gripped && rowGrip(entry.row, grip)}
                                                            {index === 0 && opens && treeControl(entry)}
                                                            {/* Fills its track, so a part that takes the column's width fills more than its measure. */}
                                                            <span
                                                                ref={roomOf(column.id)}
                                                                className={cn(
                                                                    'min-w-0 flex-1',
                                                                    every ? 'break-words' : 'truncate',
                                                                    column.align === 'end' && 'text-right',
                                                                    column.align === 'center' && 'text-center',
                                                                )}
                                                            >
                                                                {inColumn(
                                                                    column.id,
                                                                    edits === undefined
                                                                        ? column.cell(entry.row)
                                                                        : editing?.content(edits, entry, column),
                                                                )}
                                                            </span>
                                                        </span>
                                                    )
                                                })}
                                                {endWidth !== undefined && (
                                                    <span
                                                        role="gridcell"
                                                        data-track={labeled ? END_TRACK : undefined}
                                                        className={cn(
                                                            pinnedEnd,
                                                            'right-0 flex h-full items-center justify-end gap-0.5 pr-1.5',
                                                        )}
                                                    >
                                                        {actions !== undefined && (inlineSlots > 0 || labeled) && (
                                                            <span
                                                                className={cn(
                                                                    'flex items-center gap-0.5',
                                                                    inlineActions === 'hover' &&
                                                                        'opacity-0 group-hover/row:opacity-100 focus-within:opacity-100',
                                                                )}
                                                            >
                                                                {actions.filter(drawnInline).map((action) => (
                                                                    <InlineAction key={action.id} action={action} />
                                                                ))}
                                                            </span>
                                                        )}
                                                        {actions !== undefined && actionButton !== 'none' && (
                                                            <DropdownMenu>
                                                                <DropdownMenuTrigger
                                                                    render={
                                                                        <Button
                                                                            variant="ghost"
                                                                            size="xs"
                                                                            square
                                                                            tabIndex={-1}
                                                                            aria-label={words.actions}
                                                                            className={cn(
                                                                                actionButton === 'hover' &&
                                                                                    'opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100 data-popup-open:opacity-100',
                                                                            )}
                                                                        />
                                                                    }
                                                                    onClick={(event) => event.stopPropagation()}
                                                                >
                                                                    {actionIcon}
                                                                </DropdownMenuTrigger>
                                                                <DropdownMenuContent align="end" className="w-48">
                                                                    <MenuItems actions={actions} />
                                                                </DropdownMenuContent>
                                                            </DropdownMenu>
                                                        )}
                                                        {chevron && <ChevronRightIcon aria-hidden className="size-4 shrink-0 text-faint" />}
                                                    </span>
                                                )}
                                            </div>
                                        )
                                        return withDetail(entry, withMenu(entry, actions, reorderRow(entry, row)), 'row', ground)
                                    })}
                                </div>,
                            )
                        )}
                        {placeholders &&
                            !gridView &&
                            Array.from({ length: flat.length === 0 ? Math.max(3, Math.ceil(view.height / rowHeight)) : 3 }, (_, index) => (
                                <div
                                    key={`loading-${String(index)}`}
                                    aria-hidden
                                    className={cn('grid h-(--density-row) items-center border-b border-border', spaced)}
                                    style={grid}
                                >
                                    {selectable && <span />}
                                    {shown.map((column) => (
                                        <span key={column.id} className={cn('flex', pad, column.align === 'end' && 'justify-end')}>
                                            <Skeleton className="h-3 w-3/5" />
                                        </span>
                                    ))}
                                    {endWidth !== undefined && <span />}
                                </div>
                            ))}
                        {moreButton && (
                            // Kept in view as the table scrolls sideways.
                            <div role="row" className="sticky left-0 flex justify-center px-(--density-panel-pad) py-3">
                                <span role="gridcell" className="contents">
                                    <Button variant="outline" size="sm" disabled={loading} onClick={() => onLoadMore?.()}>
                                        {loading && <Spinner />}
                                        {words.loadMore(loadMoreCount)}
                                    </Button>
                                </span>
                            </div>
                        )}
                    </div>
                    {/* After the scroller, so the scroller is there when the memory first reads it. */}
                    {memory !== undefined && scrollKey !== undefined && (
                        <memory.TableMemory
                            key={scrollKey}
                            scrollKey={scrollKey}
                            scroller={scroller}
                            ready={!(loading && flat.length === 0)}
                            onSeeking={setSeeking}
                        />
                    )}
                </div>
                {foot !== undefined && (
                    <div className="shrink-0 border-t border-border-strong px-(--density-panel-pad) py-1.5 font-mono text-xs text-muted-foreground">
                        {foot}
                    </div>
                )}
                {paging !== undefined && (
                    <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 border-t border-border px-(--density-panel-pad) py-1.5 text-xs text-muted-foreground">
                        <span className="font-mono tabular-nums">
                            {words.range(
                                pageCount === 0 ? 0 : current * pageSize + 1,
                                Math.min(pageCount, (current + 1) * pageSize),
                                pageCount,
                            )}
                        </span>
                        <label className="flex items-center gap-2">
                            {words.perPage}
                            {parts === undefined ? (
                                // The size as text until the select has loaded.
                                <span className="font-mono tabular-nums">{pageSize}</span>
                            ) : (
                                <parts.NativeSelect
                                    size="sm"
                                    value={String(pageSize)}
                                    onChange={(event) => {
                                        setPage(0)
                                        setPageSize(Number(event.target.value))
                                    }}
                                >
                                    {pageSizes.map((size) => (
                                        <parts.NativeSelectOption key={size} value={size}>
                                            {size}
                                        </parts.NativeSelectOption>
                                    ))}
                                </parts.NativeSelect>
                            )}
                        </label>
                        <div className="ml-auto flex items-center gap-1">
                            <span className="mr-2 tabular-nums">{words.page(current + 1, pages)}</span>
                            <IconButton label={words.firstPage} disabled={current === 0} onClick={() => setPage(0)}>
                                <ChevronsLeftIcon />
                            </IconButton>
                            <IconButton label={words.previousPage} disabled={current === 0} onClick={() => setPage(current - 1)}>
                                <ChevronLeftIcon />
                            </IconButton>
                            <IconButton label={words.nextPage} disabled={current >= pages - 1} onClick={() => setPage(current + 1)}>
                                <ChevronRightIcon />
                            </IconButton>
                            <IconButton label={words.lastPage} disabled={current >= pages - 1} onClick={() => setPage(pages - 1)}>
                                <ChevronsRightIcon />
                            </IconButton>
                        </div>
                    </div>
                )}
            </div>
        </TableCellContext>
    )
}

/** Every row, children included, for the count in the bar. */
/** The line where a dragged row lands: at a row's top or bottom edge, inside it where the row clips what overflows. */
function RowLine({ part, inside = false }: { part: 'before' | 'after'; inside?: boolean }) {
    return (
        <span
            aria-hidden
            className={cn(
                'pointer-events-none absolute inset-x-0 z-2 h-0.5 bg-primary',
                part === 'before' ? (inside ? 'top-0' : '-top-px') : inside ? 'bottom-0' : '-bottom-px',
            )}
        />
    )
}

/**
 * A hook that fetches a module once for every table, the first time a table that wants it is drawn,
 * and gives it once it has loaded; undefined until then and while unwanted. A failed fetch is tried
 * again by the next table that wants it.
 */
function layer<M>(load: () => Promise<M>): (wanted: boolean) => M | undefined {
    let module: M | undefined
    let pending: Promise<M> | undefined
    return function useLayer(wanted) {
        const [loaded, setLoaded] = useState(module)
        useEffect(() => {
            if (!wanted || loaded !== undefined) return
            let live = true
            pending ??= load().then(
                (done) => (module = done),
                (error: unknown) => {
                    pending = undefined
                    throw error
                },
            )
            pending.then(
                (done) => {
                    if (live) setLoaded(done)
                },
                () => undefined,
            )
            return () => {
                live = false
            }
        }, [wanted, loaded])
        return wanted ? (loaded ?? module) : undefined
    }
}

/** Whether a person types in a field inside `box`. */
function typesIn(box: HTMLElement | null): boolean {
    const active = document.activeElement
    return (
        box !== null &&
        active instanceof HTMLElement &&
        box.contains(active) &&
        (active.isContentEditable || active.matches('textarea, select, input:not([type=checkbox], [type=radio])'))
    )
}

/**
 * A late layer that goes around the rows and so draws them again. While a person types in a row, it waits
 * until the focus leaves the field, because the new row would lose the text.
 */
function useWhileNotTyping<M>(layer: M | undefined, box: RefObject<HTMLElement | null>): M | undefined {
    const [taken, setTaken] = useState(() => layer)
    // After each draw, because a field that is removed with the focus in it sends no event.
    useLayoutEffect(() => {
        if (layer === taken) return
        const take = () => {
            if (!typesIn(box.current)) setTaken(() => layer)
        }
        take()
        // The next field has the focus only after this event.
        let timer: ReturnType<typeof setTimeout> | undefined
        const later = () => {
            clearTimeout(timer)
            timer = setTimeout(take)
        }
        const element = box.current
        element?.addEventListener('focusout', later)
        return () => {
            clearTimeout(timer)
            element?.removeEventListener('focusout', later)
        }
    })
    return layer === undefined ? undefined : taken
}

/** How stacked cards that grow are placed and measured, for a table whose cards grow to their text. */
const useTableCards = layer(() => import('./table-cards'))

/** The pager's select and the own search, for a table that pages or has a `searchBy`. */
const useTableParts = layer(() => import('./table-parts'))

type TableParts = typeof import('./table-parts')

/**
 * The rows' right-click menus, for a table with row actions. They are here only when the context menu is
 * also here: the menu goes around the row, which draws the row again, and that must occur one time.
 */
const useRowMenus = layer(async () => {
    const parts = await import('./table-parts')
    await parts.contextMenuSettled()
    return parts
})

/** A table's scroll memory, for a table with `scrollKey`, so a table without one never carries it. */
const useTableMemory = layer(() => import('./table-memory'))

/** The rows' drag layer, for a table that reorders, so a table that does not never carries the drag engine. */
const useTableReorder = layer(() => import('./table-reorder'))

function allCount<T>(rows: readonly T[], childRows?: (row: T) => readonly T[] | undefined): number {
    if (childRows === undefined) return rows.length
    let count = 0
    const walk = (level: readonly T[]) => {
        for (const row of level) {
            count += 1
            const children = childRows(row)
            if (children !== undefined) walk(children)
        }
    }
    walk(rows)
    return count
}

interface SelectBoxProps {
    /** `./table-deferred`, once it has loaded. */
    later: Deferred | undefined
    checked: boolean
    indeterminate?: boolean
    'aria-label': string
    tabIndex?: number
    onClick?: (event: MouseEvent) => void
    /** Called on a press, with whether Shift was held. */
    onCheckedChange: (event: { shiftKey: boolean }) => void
}

/**
 * A selection box: Base UI's checkbox once `./table-deferred` has loaded, and until then the same box
 * drawn the same way, which takes a press the same, so a table that selects nothing never loads it.
 */
function SelectBox({ later, checked, indeterminate = false, onClick, onCheckedChange, ...rest }: SelectBoxProps) {
    if (later !== undefined)
        return (
            <later.Checkbox
                {...rest}
                checked={checked}
                indeterminate={indeterminate}
                onClick={onClick}
                onCheckedChange={(_, details) => onCheckedChange({ shiftKey: (details.event as { shiftKey?: boolean }).shiftKey === true })}
            />
        )
    // Base UI marks an indeterminate box as that alone, and a box as checked or unchecked otherwise.
    const state = indeterminate ? { 'data-indeterminate': '' } : checked ? { 'data-checked': '' } : { 'data-unchecked': '' }
    return (
        <span
            role="checkbox"
            aria-checked={indeterminate ? 'mixed' : checked}
            tabIndex={0}
            {...rest}
            data-slot="checkbox"
            {...state}
            className={CHECKBOX}
            onClick={(event) => {
                onClick?.(event)
                onCheckedChange({ shiftKey: event.shiftKey })
            }}
        >
            {(checked || indeterminate) && (
                <span data-slot="checkbox-indicator" {...state} className={CHECKBOX_INDICATOR}>
                    <CheckboxMarks />
                </span>
            )}
        </span>
    )
}

/** A row's actions as the items of its button menu, or of its right-click menu with the `parts` it is drawn from. */
function MenuItems({ actions, parts }: { actions: DataAction[]; parts?: TableParts }) {
    const Item = parts === undefined ? DropdownMenuItem : parts.ContextMenuItem
    const Separator = parts === undefined ? DropdownMenuSeparator : parts.ContextMenuSeparator
    return actions.map((action) => {
        if ('separator' in action) return <Separator key={action.id} />
        const held = givenReason(action.reason)
        return (
            <Item
                key={action.id}
                variant={action.destructive === true ? 'destructive' : 'default'}
                disabled={action.disabled === true || held}
                className={cn(held && 'items-start')}
                // A press reaches the row through React's tree from the menu's portal; it does the item's work alone, never the row's open.
                onClick={(event) => {
                    event.stopPropagation()
                    action.onSelect()
                }}
            >
                {action.icon}
                {held ? (
                    <span className="flex min-w-0 flex-col">
                        <span>{action.label}</span>
                        <span className="text-help text-muted-foreground">{action.reason}</span>
                    </span>
                ) : (
                    action.label
                )}
            </Item>
        )
    })
}

type ActionItem = Exclude<DataAction, { separator: true }>

/** Whether an action is also drawn as a button on its row. */
function drawnInline(action: DataAction): action is ActionItem {
    return !('separator' in action) && (action.inline === true || action.inline === 'label')
}

/** Whether a reason was given, so the action is shut. */
function givenReason(reason: ReactNode): boolean {
    return reason !== undefined && reason !== null && reason !== false
}

/** An action drawn on its row: an icon button, or with `inline: 'label'` its label beside its icon; shut with its reason in the tooltip. */
function InlineAction({ action }: { action: ActionItem }) {
    const press = (event: MouseEvent) => {
        event.stopPropagation()
        action.onSelect()
    }
    const tint = action.destructive === true && 'text-destructive hover:text-destructive'
    if (action.inline === 'label')
        return (
            <Button
                variant="ghost"
                size="xs"
                tabIndex={-1}
                disabled={action.disabled}
                reason={givenReason(action.reason) ? action.reason : undefined}
                onClick={press}
                className={cn(tint)}
            >
                {action.icon}
                {action.label}
            </Button>
        )
    return (
        <IconButton
            label={action.label}
            size="xs"
            tabIndex={-1}
            disabled={action.disabled}
            reason={givenReason(action.reason) ? action.reason : undefined}
            onClick={press}
            className={cn(tint)}
        >
            {action.icon}
        </IconButton>
    )
}

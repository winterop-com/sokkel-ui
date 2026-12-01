import { File, FileArchive, FileBraces, FileCode, FileImage, FileSpreadsheet, FileText, Folder, type LucideIcon } from 'lucide-react'
import type { KeyboardEvent, ReactNode } from 'react'

import { cn } from '../lib/cn'
import { DataTable, type DataColumn, type DataSort, type DataTableProps, type DataTableWords } from './DataTable'
import type { DragData } from './DragDrop'
import { DRAG_GROUP, DragSource, DragSourceGrip, GRIP_ON_HOVER, type DragSourceState } from './DragSource'
import { Checkbox } from './ui/checkbox'
import { useWords, type WordMessages, type WordsPart } from '../lib/words'

/** What a file is, which picks its icon and how it previews. */
export type FileKind = 'folder' | 'image' | 'table' | 'json' | 'text' | 'code' | 'pdf' | 'archive' | 'other'

/** One file or folder in a listing. */
export interface FileEntry {
    id: string
    name: string
    kind: FileKind
    /** The size in bytes; a folder has none. */
    size?: number
    /** When it last changed, as the reader sees it: `Nov 4, 14:02`, `yesterday`. */
    modified: string
    /** A value that sorts in time order, such as an ISO timestamp; `modified` sorts when absent. */
    modifiedAt?: string
    owner?: string
    /** A picture of the file for the grid, as a URL or a data URI. */
    thumbnail?: string
    /** What sets the file apart, such as not read yet or flagged, drawn after its name. */
    marks?: readonly FileMark[]
}

/** The color a file's mark is drawn in. */
export type FileMarkTone = 'accent' | 'info' | 'good' | 'warning' | 'critical' | 'muted'

/**
 * One thing that sets a file apart, such as not read yet or flagged: a dot in its tone, or its icon
 * when it has one, named by its label to a screen reader and in a tooltip.
 */
export interface FileMark {
    label: string
    /** `accent` when left out. */
    tone?: FileMarkTone
    icon?: LucideIcon
}

const MARK_DOT: Record<FileMarkTone, string> = {
    accent: 'bg-primary',
    info: 'bg-info',
    good: 'bg-good',
    warning: 'bg-warning',
    critical: 'bg-critical',
    muted: 'bg-muted-foreground',
}

const MARK_INK: Record<FileMarkTone, string> = {
    accent: 'text-primary',
    info: 'text-info-ink',
    good: 'text-good-ink',
    warning: 'text-warning-ink',
    critical: 'text-critical-ink',
    muted: 'text-muted-foreground',
}

export interface FileMarksProps {
    marks: readonly FileMark[] | undefined
    className?: string
}

/** A file's marks in a row, each a dot or an icon in its tone, named by its label. */
export function FileMarks({ marks, className }: FileMarksProps) {
    if (marks === undefined || marks.length === 0) return null
    return (
        <span data-slot="file-marks" className={cn('flex shrink-0 items-center gap-1', className)}>
            {marks.map((mark) => {
                const tone = mark.tone ?? 'accent'
                const Icon = mark.icon
                return Icon === undefined ? (
                    <span
                        key={mark.label}
                        role="img"
                        aria-label={mark.label}
                        title={mark.label}
                        className={cn('size-2 shrink-0 rounded-full', MARK_DOT[tone])}
                    />
                ) : (
                    <span key={mark.label} role="img" aria-label={mark.label} title={mark.label} className="flex shrink-0">
                        <Icon aria-hidden className={cn('size-3.5', MARK_INK[tone])} />
                    </span>
                )
            })}
        </span>
    )
}

/** The listing's own columns besides the name, which is always drawn. */
export type FileListColumn = 'size' | 'modified' | 'owner'

/** A column a listing sorts by: its own, or the id of one of the app's `columns`. */
export type FileSortKey = 'name' | FileListColumn | (string & {})

export interface FileSort {
    key: FileSortKey
    direction: 'asc' | 'desc'
}

export interface FileListWords {
    name: string
    size: string
    modified: string
    owner: string
    selectAll: string
    select: string
    /** A tile's checkbox, for the file it selects. */
    selectEntry: (name: string) => string
    empty: string
    /** A tile's grip, with `dragKind`: what the keyboard picks the file up by. */
    drag: (name: string) => string
}

export const FILE_LIST_WORDS: FileListWords = {
    name: 'Name',
    size: 'Size',
    modified: 'Modified',
    owner: 'Owner',
    selectAll: 'Select all',
    select: 'Select',
    selectEntry: (name) => `Select ${name}`,
    empty: 'This folder is empty.',
    drag: (name) => `Drag ${name}`,
}

/** Where a catalog holds a file list's words, and the arguments its phrases name. */
export const FILE_LIST_PART: WordsPart<FileListWords> = {
    id: 'fileList',
    words: FILE_LIST_WORDS,
    args: { selectEntry: 'name', drag: 'name' },
}

/** A file list's phrases as ICU messages in English, for the catalog. */
export const FILE_LIST_MESSAGES: WordMessages<FileListWords> = {
    selectEntry: 'Select {name}',
    drag: 'Drag {name}',
}

const ICONS: Record<FileKind, { icon: LucideIcon; tone: string }> = {
    folder: { icon: Folder, tone: 'text-kind-blue-ink' },
    image: { icon: FileImage, tone: 'text-kind-pink-ink' },
    table: { icon: FileSpreadsheet, tone: 'text-kind-green-ink' },
    json: { icon: FileBraces, tone: 'text-kind-violet-ink' },
    text: { icon: FileText, tone: 'text-muted-foreground' },
    code: { icon: FileCode, tone: 'text-kind-teal-ink' },
    pdf: { icon: FileText, tone: 'text-critical-ink' },
    archive: { icon: FileArchive, tone: 'text-warning-ink' },
    other: { icon: File, tone: 'text-muted-foreground' },
}

export interface FileTypeIconProps {
    kind: FileKind
    className?: string
}

/** The icon of a file's kind, in that kind's color. */
export function FileTypeIcon({ kind, className }: FileTypeIconProps) {
    const { icon: Icon, tone } = ICONS[kind]
    return <Icon aria-hidden className={cn('size-4 shrink-0', tone, className)} />
}

/**
 * A byte count in the largest unit that keeps it at one or more as shown, a tenth below ten and
 * whole above: `812 B`, `14 KB`, `3.1 MB`; 999,600 bytes are `1.0 MB`, never `1000 KB`.
 */
export function formatSize(bytes: number): string {
    const units = ['B', 'KB', 'MB', 'GB', 'TB']
    let value = bytes
    let unit = 0
    while ((value >= 1000 || (unit > 0 && Math.round(value) >= 1000)) && unit < units.length - 1) {
        value /= 1000
        unit += 1
    }
    if (unit === 0) return `${value} ${units[0]}`
    const tenths = Math.round(value * 10) / 10
    return `${tenths < 10 ? tenths.toFixed(1) : Math.round(value)} ${units[unit]}`
}

/**
 * The entries in the order a sort asks for, folders always before files. A key that is none of the
 * listing's own sorts by the `sortValue` of the app's column with that id, given its `columns`.
 */
export function sortFiles<T extends FileEntry>(
    entries: readonly T[],
    sort: FileSort,
    columns: readonly Pick<DataColumn<T>, 'id' | 'sortValue'>[] = [],
): T[] {
    const sign = sort.direction === 'asc' ? 1 : -1
    const own = columns.find((column) => column.id === sort.key)?.sortValue
    const value = (entry: T): string | number => {
        if (own !== undefined) return own(entry)
        if (sort.key === 'size') return entry.size ?? 0
        if (sort.key === 'modified') return entry.modifiedAt ?? entry.modified
        if (sort.key === 'owner') return entry.owner ?? ''
        return entry.name
    }
    return [...entries].sort((a, b) => {
        const folders = Number(b.kind === 'folder') - Number(a.kind === 'folder')
        if (folders !== 0) return folders
        const x = value(a)
        const y = value(b)
        const order =
            typeof x === 'number' && typeof y === 'number'
                ? x - y
                : String(x).localeCompare(String(y), undefined, { numeric: true, sensitivity: 'base' })
        return order !== 0 ? order * sign : a.name.localeCompare(b.name, undefined, { numeric: true })
    })
}

/** The selection after a checkbox on one entry is flipped. */
function flip(selected: readonly string[], id: string): string[] {
    return selected.includes(id) ? selected.filter((each) => each !== id) : [...selected, id]
}

function pressable(onPress: (() => void) | undefined) {
    if (onPress === undefined) return {}
    return {
        tabIndex: 0,
        onClick: onPress,
        onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
            if (event.target !== event.currentTarget) return
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                onPress()
            }
        },
    }
}

export interface FileListProps<T extends FileEntry = FileEntry> {
    /** The rows in the order to draw them; `sortFiles` orders them by `sort`. */
    entries: readonly T[]
    sort?: FileSort
    onSortChange?: (sort: FileSort) => void
    selected?: readonly string[]
    /** Draws the checkboxes; without it the listing has no selection. */
    onSelectedChange?: (ids: string[]) => void
    /** The row whose file is open, as in a preview beside the listing. */
    active?: string
    onOpen?: (entry: T) => void
    /**
     * Columns of the app's own after the listing's, such as where a file came from or who checked
     * it, each reading its entry: an entry may carry fields of the app's beside `FileEntry`'s. A
     * column with a `sortValue` sorts from its head as the listing's own do, and `onSortChange`
     * hears its id as the key.
     */
    columns?: readonly DataColumn<T>[]
    /** The listing's own columns left out, such as the owner of files that all have one. */
    hide?: readonly FileListColumn[]
    /** What an empty folder shows in place of the rows. */
    empty?: ReactNode
    /**
     * Puts the rows in the reader's order: each row dragged by the grip at its start, a line
     * showing where it lands, and Alt (Option) with the up and down arrows moving the active row.
     * Hears where the entry at `from` goes, both places among `entries`; the rows reorder only
     * while they are not sorted.
     */
    onReorder?: (from: number, to: number) => void
    /** What a row is called by its grip and to a screen reader as it moves; its name without it. */
    rowLabel?: (entry: T) => string
    /**
     * What a target elsewhere on the page, such as a tree's folders, takes the rows as, each
     * carrying its entry as `row`; given, the rows drag out by their grips whether or not they
     * reorder here.
     */
    dragKind?: string
    /** What a row's menu offers, opened from a button at its end or a right-click: rename, move, delete. */
    rowActions?: DataTableProps<T>['rowActions']
    /** The folder's entries are on their way: placeholder rows stand in for them. */
    loading?: boolean
    /** Why the folder did not load, said in place of its rows. */
    error?: DataTableProps<T>['error']
    /** How the failed read ended, as the table says it. */
    status?: DataTableProps<T>['status']
    /** Tries the read again, from a button under the failure. */
    onRetry?: () => void
    /** Keeps where the rows are scrolled under this key, and puts it back when a listing with the same key returns. */
    scrollKey?: string
    className?: string
    words?: Partial<FileListWords>
    /** The words of the table the rows are drawn in: how many are selected, the column menu, a row moved. */
    tableWords?: Partial<DataTableWords>
}

/**
 * A folder's contents as rows of a `DataTable` list: a checkbox, the name with its kind's icon, the
 * size, when it changed, and who owns it. A column header sorts by that column and a second press
 * reverses it; the app orders the entries (`sortFiles` keeps folders above files whichever way it
 * sorts). A press on a row opens it (`onOpen`), the checkbox adds it to the selection, and the
 * head's checkbox selects or clears every row.
 *
 * On a narrow box each row is its name over a quiet line of its size and time, so a listing beside
 * an open panel or on a phone still reads.
 *
 * An entry's `marks` stand after its name, such as a dot for a file not read yet or a flag; the
 * app's own `columns` follow the listing's, and `hide` leaves out the listing's it has no use for.
 *
 * With `onReorder` the folder is in the reader's order, its rows dragged by their grips, and with
 * `dragKind` its rows drag out to targets elsewhere on the page, such as a tree's folders, as
 * `DataTable`'s do.
 */
export function FileList<T extends FileEntry = FileEntry>({
    entries,
    sort,
    onSortChange,
    selected = [],
    onSelectedChange,
    active,
    onOpen,
    columns: own = [],
    hide = [],
    empty,
    onReorder,
    rowLabel = (entry) => entry.name,
    dragKind,
    rowActions,
    loading,
    error,
    status,
    onRetry,
    scrollKey,
    className,
    words: given,
    tableWords,
}: FileListProps<T>) {
    const words = useWords<FileListWords>(FILE_LIST_PART, given)
    // A column sorts from its head only when the app hears it; the app orders the entries, folders first.
    const sortable = (value: (entry: T) => string | number) => (onSortChange === undefined ? {} : { sortValue: value })
    const listing: DataColumn<T>[] = [
        {
            ...sortable((entry) => entry.name),
            id: 'name',
            header: words.name,
            width: 'minmax(12rem,1fr)',
            hideable: false,
            cell: (entry) => (
                <span className="flex min-w-0 items-center gap-2">
                    <FileTypeIcon kind={entry.kind} />
                    <span className="truncate">{entry.name}</span>
                    <FileMarks marks={entry.marks} />
                </span>
            ),
        },
        {
            ...sortable((entry) => entry.size ?? 0),
            id: 'size',
            header: words.size,
            width: '5.5rem',
            align: 'end',
            stack: 'secondary',
            cell: (entry) => (entry.size === undefined ? null : <span className="text-muted-foreground">{formatSize(entry.size)}</span>),
        },
        {
            ...sortable((entry) => entry.modifiedAt ?? entry.modified),
            id: 'modified',
            header: words.modified,
            width: '9rem',
            stack: 'secondary',
            cell: (entry) => <span className="text-muted-foreground tabular-nums">{entry.modified}</span>,
        },
        {
            ...sortable((entry) => entry.owner ?? ''),
            id: 'owner',
            header: words.owner,
            width: '6.5rem',
            stack: 'none',
            cell: (entry) => (entry.owner === undefined ? null : <span className="text-muted-foreground">{entry.owner}</span>),
        },
    ]
    const columns = [
        ...listing.filter((column) => !(hide as readonly string[]).includes(column.id)),
        ...own.map(({ sortValue, ...column }) =>
            onSortChange === undefined || sortValue === undefined ? column : { ...column, sortValue },
        ),
    ]
    /** A press on a head: the other way round on the sorted column, else that column's own first way. */
    const changeSort = (next: DataSort | null) => {
        if (onSortChange === undefined) return
        const key = (next?.column ?? sort?.key ?? 'name') as FileSortKey
        const flipped = sort?.key === key ? (sort.direction === 'asc' ? 'desc' : 'asc') : undefined
        onSortChange({ key, direction: flipped ?? (key === 'size' || key === 'modified' ? 'desc' : 'asc') })
    }
    return (
        <DataTable
            columns={columns}
            rows={entries}
            rowKey={(entry) => entry.id}
            variant="list"
            stackLayout="compact"
            sort={sort === undefined ? null : { column: sort.key, direction: sort.direction }}
            onSortChange={changeSort}
            manualSort
            selectable={onSelectedChange !== undefined}
            selection={new Set(selected)}
            onSelectionChange={(next) => onSelectedChange?.([...next])}
            onOpen={onOpen}
            opened={active === undefined ? undefined : (entry) => entry.id === active}
            onReorder={onReorder}
            rowLabel={rowLabel}
            dragKind={dragKind}
            rowActions={rowActions}
            loading={loading}
            error={error}
            status={status}
            onRetry={onRetry}
            scrollKey={scrollKey}
            empty={empty ?? words.empty}
            words={{ selectAll: words.selectAll, selectRow: words.select, empty: words.empty, ...tableWords }}
            className={className}
        />
    )
}

export interface FileTileProps {
    entry: FileEntry
    selected?: boolean
    /** Draws the checkbox; without it the tile has no selection. */
    onSelectedChange?: (selected: boolean) => void
    /** Whether anything in the grid is selected, which keeps every checkbox in view. */
    selecting?: boolean
    active?: boolean
    onOpen?: (entry: FileEntry) => void
    /** What the tile carries when it is dragged to a target elsewhere on the page; it does not drag without it. */
    drag?: DragData
    words?: Partial<Pick<FileListWords, 'selectEntry' | 'drag'>>
}

/**
 * One file as a tile: its picture when it has one, its kind's icon on a wash when not, then the
 * name with its marks and the size. The checkbox in its corner shows on hover, on focus, and whenever anything
 * is selected, so a selection grows by pressing boxes rather than hunting for them. With `drag`
 * the tile drags as a whole to a target elsewhere on the page, and from the keyboard by the grip
 * in its corner, shown on hover or focus.
 */
export function FileTile({
    entry,
    selected = false,
    onSelectedChange,
    selecting = false,
    active = false,
    onOpen,
    drag,
    words: given,
}: FileTileProps) {
    const words = useWords<FileListWords>(FILE_LIST_PART, given)
    return (
        <DragSource drag={drag === undefined ? undefined : { compact: true, ...drag }}>
            {(source) => (
                <TileFace
                    entry={entry}
                    selected={selected}
                    onSelectedChange={onSelectedChange}
                    selecting={selecting}
                    active={active}
                    onOpen={onOpen}
                    source={source}
                    words={words}
                />
            )}
        </DragSource>
    )
}

function TileFace({
    entry,
    selected,
    onSelectedChange,
    selecting,
    active,
    onOpen,
    source,
    words,
}: Required<Pick<FileTileProps, 'entry' | 'selected' | 'selecting' | 'active'>> &
    Pick<FileTileProps, 'onSelectedChange' | 'onOpen'> & { source: DragSourceState; words: FileListWords }) {
    return (
        <div
            ref={source.ref}
            {...source.press}
            role="gridcell"
            aria-selected={onSelectedChange === undefined ? undefined : selected}
            aria-current={active || undefined}
            data-dragging={source.dragging || undefined}
            {...pressable(onOpen === undefined ? undefined : () => onOpen(entry))}
            className={cn(
                'group/tile relative flex min-w-0 flex-col overflow-hidden rounded-surface border border-border bg-card text-sm outline-none',
                onOpen !== undefined && 'cursor-pointer hover:border-border-strong focus-visible:ring-focus focus-visible:ring-ring',
                selected && 'border-primary ring-1 ring-primary',
                active && !selected && 'border-border-strong ring-1 ring-border-strong',
                source.enabled && DRAG_GROUP,
                source.dragging && 'opacity-40',
            )}
        >
            <div className="flex aspect-[4/3] items-center justify-center overflow-hidden bg-muted">
                {entry.thumbnail !== undefined ? (
                    <img src={entry.thumbnail} alt="" className="size-full object-cover" draggable={false} />
                ) : (
                    <FileTypeIcon kind={entry.kind} className="size-9 stroke-[1.25]" />
                )}
            </div>
            <div className="flex min-w-0 items-center gap-1.5 border-t border-border px-2.5 py-2">
                <FileTypeIcon kind={entry.kind} className="size-3.5" />
                <span className="min-w-0 flex-1 truncate">{entry.name}</span>
                <FileMarks marks={entry.marks} />
            </div>
            <div className="-mt-1.5 truncate px-2.5 pb-2 text-xs text-muted-foreground tabular-nums">
                {[entry.size === undefined ? '' : formatSize(entry.size), entry.modified].filter((part) => part !== '').join(' · ')}
            </div>
            {onSelectedChange !== undefined && (
                <span
                    className={cn(
                        'absolute top-2 left-2 flex rounded-md bg-card/90 p-0.5 shadow-surface transition-opacity',
                        selected || selecting
                            ? 'opacity-100'
                            : 'opacity-0 group-focus-within/tile:opacity-100 group-hover/tile:opacity-100 pointer-coarse:opacity-100',
                    )}
                    onClick={(event) => event.stopPropagation()}
                >
                    <Checkbox
                        aria-label={words.selectEntry(entry.name)}
                        checked={selected}
                        onCheckedChange={(checked) => onSelectedChange(checked)}
                    />
                </span>
            )}
            {source.enabled && (
                <span
                    className={cn('absolute top-2 right-2 flex rounded-md bg-card/90 shadow-surface', GRIP_ON_HOVER)}
                    onClick={(event) => event.stopPropagation()}
                >
                    <DragSourceGrip source={source} size="icon-xs" label={words.drag(entry.name)} />
                </span>
            )}
        </div>
    )
}

export interface FileGridProps {
    entries: readonly FileEntry[]
    selected?: readonly string[]
    onSelectedChange?: (ids: string[]) => void
    active?: string
    onOpen?: (entry: FileEntry) => void
    empty?: ReactNode
    /** The narrowest a tile gets before the row holds one fewer. */
    minTile?: string
    /**
     * What a target elsewhere on the page, such as a tree's folders, takes the tiles as, each
     * carrying its entry as `row`, as `FileList`'s rows do; given, a tile drags out as a whole, and
     * from the keyboard by the grip in its corner.
     */
    dragKind?: string
    /** What a tile is called to a screen reader as it moves; its name without it. */
    rowLabel?: (entry: FileEntry) => string
    className?: string
    words?: Partial<FileListWords>
}

/**
 * A folder's contents as tiles, as many to a row as the box holds: pictures for images, icons for
 * everything else. Selection and opening work as in `FileList`, and with `dragKind` a tile drags to
 * a target elsewhere on the page.
 */
export function FileGrid({
    entries,
    selected = [],
    onSelectedChange,
    active,
    onOpen,
    empty,
    minTile = '9.5rem',
    dragKind,
    rowLabel = (entry) => entry.name,
    className,
    words: given,
}: FileGridProps) {
    const words = useWords<FileListWords>(FILE_LIST_PART, given)
    if (entries.length === 0) return <>{empty ?? <p className="py-3 text-sm text-muted-foreground">{words.empty}</p>}</>
    const chosen = new Set(selected)
    return (
        <div
            role="grid"
            className={cn('grid gap-3', className)}
            style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${minTile}, 1fr))` }}
        >
            {entries.map((entry) => (
                <FileTile
                    key={entry.id}
                    entry={entry}
                    selected={chosen.has(entry.id)}
                    selecting={selected.length > 0}
                    onSelectedChange={onSelectedChange === undefined ? undefined : () => onSelectedChange(flip(selected, entry.id))}
                    active={entry.id === active}
                    onOpen={onOpen}
                    drag={dragKind === undefined ? undefined : { kind: dragKind, label: rowLabel(entry), value: { row: entry } }}
                    words={words}
                />
            ))}
        </div>
    )
}

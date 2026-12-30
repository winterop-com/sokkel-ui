'use client'

import {
    Blend,
    Boxes,
    CloudSun,
    File,
    FileArchive,
    FileBraces,
    FileCode,
    FileImage,
    FileMusic,
    FileSpreadsheet,
    FileTerminal,
    FileText,
    Folder,
    Package,
    type LucideIcon,
} from 'lucide-react'
import type { KeyboardEvent, ReactNode } from 'react'

import { cn } from '../lib/cn'
import { DataTable, type DataColumn, type DataSort, type DataTableProps, type DataTableWords } from './DataTable'
import type { DragData } from './DragDrop'
import { DragSource, DragSourceGrip, type DragSourceState } from './DragSource'
import { DRAG_GROUP, GRIP_ON_HOVER } from './DragSource.shared'
import { Checkbox } from './ui/checkbox'
import { useLocale, useWords } from '../lib/words'
import { FILE_LIST_PART, formatSize } from './FileList.shared'

export { FILE_LIST_MESSAGES, FILE_LIST_PART, FILE_LIST_WORDS, formatSize, sortFiles } from './FileList.shared'

/**
 * The type of a file, which decides its icon and its preview. Beside documents, there are the asset
 * kinds of a project such as a scene. These are a `material`, an `audio` clip, a `script`, a
 * `scene`, a `prefab` (a stored object to place again) and a `sky`.
 */
export type FileKind =
    | 'folder'
    | 'image'
    | 'table'
    | 'json'
    | 'text'
    | 'code'
    | 'pdf'
    | 'archive'
    | 'material'
    | 'audio'
    | 'script'
    | 'scene'
    | 'prefab'
    | 'sky'
    | 'other'

/** One file or folder in a listing. */
export interface FileEntry {
    id: string
    name: string
    kind: FileKind
    /** The size in bytes. A folder has none. */
    size?: number
    /** When it last changed, in the format that the reader sees: `Nov 4, 14:02`, `yesterday`. */
    modified: string
    /** A value that sorts in time order, such as an ISO timestamp. Without it, the listing sorts by `modified`. */
    modifiedAt?: string
    owner?: string
    /** A picture of the file for the grid, as a URL or a data URI. */
    thumbnail?: string
    /** Marks after the file's name that show a special state, such as not read yet or flagged. */
    marks?: readonly FileMark[]
}

/** The color of a file's mark. */
export type FileMarkTone = 'accent' | 'info' | 'good' | 'warning' | 'critical' | 'muted'

/**
 * One mark for a file, such as not read yet or flagged. It is a dot in its tone, or its icon when
 * it has one. Its label names it for a screen reader and in a tooltip.
 */
export interface FileMark {
    label: string
    /** The default is `accent`. */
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

/** A file's marks in a row. Each is a dot or an icon in its tone, and its label names it. */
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

/** The listing's own columns. The name is not one of them, because it always shows. */
export type FileListColumn = 'size' | 'modified' | 'owner'

/** A column that sorts a listing: one of its own, or the id of one of the app's `columns`. */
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
    /** A tile's grip, with `dragKind`. It picks the file up from the keyboard. */
    drag: (name: string) => string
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
    material: { icon: Blend, tone: 'text-kind-violet-ink' },
    audio: { icon: FileMusic, tone: 'text-kind-jade-ink' },
    script: { icon: FileTerminal, tone: 'text-kind-teal-ink' },
    scene: { icon: Boxes, tone: 'text-primary-ink' },
    prefab: { icon: Package, tone: 'text-warning-ink' },
    sky: { icon: CloudSun, tone: 'text-info-ink' },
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
    /** The rows in the order to draw them. `sortFiles` puts them in the order of `sort`. */
    entries: readonly T[]
    sort?: FileSort
    onSortChange?: (sort: FileSort) => void
    selected?: readonly string[]
    /** Draws the checkboxes. Without it, the listing has no selection. */
    onSelectedChange?: (ids: string[]) => void
    /** The row whose file is open, as in a preview beside the listing. */
    active?: string
    onOpen?: (entry: T) => void
    /**
     * The app's own columns, after the listing's columns, such as the source of a file or the
     * person who checked it. Each column reads its entry, and an entry can have the app's own
     * fields beside those of `FileEntry`. A column with a `sortValue` sorts from its head like the
     * listing's own columns, and `onSortChange` gets its id as the key.
     */
    columns?: readonly DataColumn<T>[]
    /** The listing's own columns to omit, such as the owner when all files have the same one. */
    hide?: readonly FileListColumn[]
    /** What an empty folder shows in place of the rows. */
    empty?: ReactNode
    /**
     * Lets a person put the rows in their own order. A person drags a row by the grip at its start,
     * and a line shows where it will go. Alt (Option) with the up and down arrow keys moves the
     * active row. The callback gets the old and the new place of the entry in `entries`. The rows
     * can move only while they are not sorted.
     */
    onReorder?: (from: number, to: number) => void
    /** The name of a row for its grip and for a screen reader while the row moves. Without it, the entry's name is used. */
    rowLabel?: (entry: T) => string
    /**
     * The kind that a target elsewhere on the page, such as a tree's folders, takes the rows as.
     * Each row gives its entry as `row`. With it, a person can drag the rows out by their grips,
     * also when they cannot be reordered here.
     */
    dragKind?: string
    /** The items of a row's menu, such as rename, move and delete. A button at the row's end or a right-click opens it. */
    rowActions?: DataTableProps<T>['rowActions']
    /** The folder's entries are not loaded yet. Placeholder rows show in their place. */
    loading?: boolean
    /** Why the folder did not load, shown in place of its rows. */
    error?: DataTableProps<T>['error']
    /** The status of the failed read, as the table shows it. */
    status?: DataTableProps<T>['status']
    /** Tries the read again. A button under the failure calls it. */
    onRetry?: () => void
    /**
     * The key under which the listing keeps the scroll position of its rows. A listing with the
     * same key restores the position when it returns.
     */
    scrollKey?: string
    className?: string
    words?: Partial<FileListWords>
    /** The words of the table that draws the rows, such as the number of selected rows, the column menu and a moved row. */
    tableWords?: Partial<DataTableWords>
}

/**
 * A folder's contents as rows of a `DataTable` list. A row has a checkbox, the name with its kind's
 * icon, the size, the time of the last change and the owner. A press on a column header sorts by
 * that column, and a second press reverses the order. The app puts the entries in order, and
 * `sortFiles` always keeps folders above files. A press on a row opens it (`onOpen`). The checkbox
 * adds the row to the selection, and the head's checkbox selects or clears all rows.
 *
 * In a narrow box, each row is its name above a quiet line with its size and time. Thus a listing
 * beside an open panel or on a phone is still easy to read.
 *
 * An entry's `marks` are after its name, such as a dot for a file that is not read yet, or a flag.
 * The app's own `columns` are after the listing's columns. `hide` omits those columns of the
 * listing that the app does not need.
 *
 * With `onReorder`, a person puts the folder in their own order and drags the rows by their grips.
 * With `dragKind`, a person can drag the rows to targets elsewhere on the page, such as a tree's
 * folders, as in `DataTable`.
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
    const locale = useLocale()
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
            cell: (entry) =>
                entry.size === undefined ? null : <span className="text-muted-foreground">{formatSize(entry.size, locale)}</span>,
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
            selected={new Set(selected)}
            onSelectedChange={(next) => onSelectedChange?.([...next])}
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
    /** Draws the checkbox. Without it, the tile has no selection. */
    onSelectedChange?: (selected: boolean) => void
    /** Whether something in the grid is selected, which keeps all checkboxes in view. */
    selecting?: boolean
    active?: boolean
    onOpen?: (entry: FileEntry) => void
    /** The data of the tile when a person drags it to a target elsewhere on the page. Without it, the tile does not drag. */
    drag?: DragData
    words?: Partial<Pick<FileListWords, 'selectEntry' | 'drag'>>
}

/**
 * One file as a tile. It shows the file's picture, or its kind's icon on a light tint when there is
 * no picture. Below are the name with its marks, and the size. The checkbox in the tile's corner
 * shows on hover, on focus, and while something is selected. Thus a person can easily add more
 * files to a selection.
 *
 * With `drag`, a person can drag the full tile to a target elsewhere on the page. From the
 * keyboard, a person uses the grip in the tile's corner, which shows on hover or focus.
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
    const locale = useLocale()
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
                {[entry.size === undefined ? '' : formatSize(entry.size, locale), entry.modified].filter((part) => part !== '').join(' · ')}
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
                    <DragSourceGrip source={source} size="xs" label={words.drag(entry.name)} />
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
    /** The minimum width of a tile. If the tiles do not fit at that width, the row has one tile less. */
    minTile?: string
    /**
     * The kind that a target elsewhere on the page, such as a tree's folders, takes the tiles as.
     * Each tile gives its entry as `row`, as the rows of `FileList` do. With it, a person can drag
     * the full tile, and use the grip in its corner from the keyboard.
     */
    dragKind?: string
    /** The name of a tile for a screen reader while the tile moves. Without it, the entry's name is used. */
    rowLabel?: (entry: FileEntry) => string
    className?: string
    words?: Partial<FileListWords>
}

/**
 * A folder's contents as tiles, with as many in a row as the box has room for. Images show as
 * pictures, and all other files show as icons. Selection and opening work as in `FileList`. With
 * `dragKind`, a person can drag a tile to a target elsewhere on the page.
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
                // Each tile is a row, as a card of a table is: the width decides how many are side by side.
                <div key={entry.id} role="row" className="contents">
                    <FileTile
                        entry={entry}
                        selected={chosen.has(entry.id)}
                        selecting={selected.length > 0}
                        onSelectedChange={onSelectedChange === undefined ? undefined : () => onSelectedChange(flip(selected, entry.id))}
                        active={entry.id === active}
                        onOpen={onOpen}
                        drag={dragKind === undefined ? undefined : { kind: dragKind, label: rowLabel(entry), value: { row: entry } }}
                        words={words}
                    />
                </div>
            ))}
        </div>
    )
}

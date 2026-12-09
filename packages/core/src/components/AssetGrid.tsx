'use client'

import { LayoutGrid, List } from 'lucide-react'
import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import { pressOf, rangeSelect, type RangePress } from '../lib/range-select'
import { useWords } from '../lib/words'
import { DataTable, type DataColumn } from './DataTable'
import { DragSource, DragSourceGrip, type DragSourceState } from './DragSource'
import { DRAG_GROUP, GRIP_ON_HOVER } from './DragSource.shared'
import { FileTypeIcon, type FileKind } from './FileList'
import { Segmented } from './Segmented'
import { ASSET_DRAG_KIND, ASSET_GRID_PART, ASSET_TILE_SIZE, gridStep } from './AssetGrid.shared'

export { ASSET_DRAG_KIND, ASSET_GRID_MESSAGES, ASSET_GRID_PART, ASSET_GRID_WORDS, ASSET_TILE_SIZE, gridStep } from './AssetGrid.shared'

/** One asset of a project: a material, a clip, a script, a scene. */
export interface AssetItem {
    id: string
    name: string
    /** What it is, which picks its icon where it has no `thumbnail`. */
    kind: FileKind
    /** A picture of it, as a URL or a data URI. */
    thumbnail?: string
}

/** How the assets are laid out: tiles, or a list's rows. */
export type AssetView = 'grid' | 'list'

/** The words an asset grid says, each with an English default. */
export interface AssetGridWords {
    /** What the view switch is, for a screen reader. */
    view: string
    grid: string
    list: string
    /** The list view's column heads. */
    name: string
    kind: string
    /** Said while there are no assets, unless `empty` gives what shows. */
    empty: string
    /** A tile's grip, for the asset it drags. */
    drag: (name: string) => string
    /** Each kind's name, in the list view's kind column. */
    kinds: Record<FileKind, string>
}

export interface AssetTileProps {
    item: AssetItem
    selected?: boolean
    /** Holds the grid's one tab stop. */
    current?: boolean
    /** Drags the asset to a target elsewhere on the page, inside a `DragDrop` the app draws around both. */
    draggable?: boolean
    onPress?: (item: AssetItem, press: RangePress) => void
    onOpen?: (item: AssetItem) => void
    onFocus?: (item: AssetItem) => void
    words?: Partial<AssetGridWords>
}

/**
 * One asset as a tile: its picture, or its kind's icon on a wash where it has none, and its name
 * under it. With `draggable` it drags as a whole to a target such as a reference field, and from
 * the keyboard by the grip in its corner, shown on hover or focus.
 */
export function AssetTile({
    item,
    selected = false,
    current = false,
    draggable = false,
    onPress,
    onOpen,
    onFocus,
    words: given,
}: AssetTileProps) {
    const words = useWords(ASSET_GRID_PART, given)
    return (
        <DragSource drag={draggable ? { kind: ASSET_DRAG_KIND, label: item.name, value: { row: item }, compact: true } : undefined}>
            {(source) => (
                <TileFace
                    item={item}
                    selected={selected}
                    current={current}
                    source={source}
                    onPress={onPress}
                    onOpen={onOpen}
                    onFocus={onFocus}
                    words={words}
                />
            )}
        </DragSource>
    )
}

function TileFace({
    item,
    selected,
    current,
    source,
    onPress,
    onOpen,
    onFocus,
    words,
}: Required<Pick<AssetTileProps, 'item' | 'selected' | 'current'>> &
    Pick<AssetTileProps, 'onPress' | 'onOpen' | 'onFocus'> & { source: DragSourceState; words: AssetGridWords }) {
    return (
        <div
            ref={source.ref}
            {...source.press}
            role="option"
            aria-selected={selected}
            tabIndex={current ? 0 : -1}
            data-id={item.id}
            data-dragging={source.dragging || undefined}
            onClick={(event: MouseEvent) => onPress?.(item, pressOf(event))}
            onDoubleClick={() => onOpen?.(item)}
            onFocus={() => onFocus?.(item)}
            className={cn(
                'group/tile relative flex min-w-0 cursor-default flex-col gap-1 rounded-surface border border-transparent p-1 text-center outline-none select-none hover:bg-hover focus-visible:ring-focus focus-visible:ring-ring',
                selected && 'border-primary/50 bg-primary/12 text-primary-ink hover:bg-primary/18',
                source.enabled && DRAG_GROUP,
                source.dragging && 'opacity-40',
            )}
        >
            <span className="flex aspect-square items-center justify-center overflow-hidden rounded-control border border-border bg-muted">
                {item.thumbnail !== undefined ? (
                    <img src={item.thumbnail} alt="" className="size-full object-cover" draggable={false} />
                ) : (
                    <FileTypeIcon kind={item.kind} className="size-1/2 stroke-[1.25]" />
                )}
            </span>
            <span className="truncate px-0.5 text-xs">{item.name}</span>
            {source.enabled && (
                <span
                    className={cn('absolute top-1.5 right-1.5 flex rounded-md bg-card/90 shadow-surface', GRIP_ON_HOVER)}
                    onClick={(event) => event.stopPropagation()}
                >
                    <DragSourceGrip source={source} size="xs" label={words.drag(item.name)} />
                </span>
            )}
        </div>
    )
}

export interface AssetGridProps {
    items: readonly AssetItem[]
    /** What the assets are, for a screen reader: the folder they are in. */
    label: string
    /** The assets chosen, held from outside with `onSelectedChange`. */
    selected?: readonly string[]
    /** The assets chosen at the start when `selected` is not given. */
    defaultSelected?: readonly string[]
    onSelectedChange?: (ids: string[]) => void
    /** Tiles or a list, held from outside with `onViewChange`. */
    view?: AssetView
    /** The view at the start when `view` is not given. */
    defaultView?: AssetView
    /** Hears the view switch, which shows in the bar given this or `defaultView`. */
    onViewChange?: (view: AssetView) => void
    /** The narrowest a tile gets, in pixels, before a row holds one fewer. */
    tileSize?: number
    /** Opens an asset, by a double-click or Enter. */
    onOpen?: (item: AssetItem) => void
    /**
     * Lets an asset be dragged to a target elsewhere on the page, such as a reference field or a
     * viewport, inside a `DragDrop` the app draws around both: as `ASSET_DRAG_KIND`, carrying the
     * asset as `{ row }`.
     */
    draggable?: boolean
    /** The app's tools at the start of the bar over the assets, such as kind filters and a tile size. */
    toolbar?: ReactNode
    /** What shows while there are no assets, in place of `words.empty`. */
    empty?: ReactNode
    className?: string
    words?: Partial<AssetGridWords>
}

/**
 * A project's assets, as tiles as many to a row as the box holds, or as a list. A tile shows its
 * picture, or its kind's icon where it has none (`FileTypeIcon`), and its name.
 *
 * A press chooses a tile alone, Cmd (Ctrl) with a press adds or takes one away, and Shift chooses
 * the run from the last tile pressed; from the keyboard the arrows move, Shift with them extends
 * the run, Space adds or takes away, and Enter opens, as a double-click does (`onOpen`). The list
 * view is a `DataTable` list with a box on each row, where Shift and Cmd choose as they do in a table.
 *
 * `toolbar` puts the app's tools in a bar over the assets, such as kind filters and a tile size;
 * the view switch stands at its end given `onViewChange` or `defaultView`. With `draggable`, an asset
 * drags out to a target inside the same `DragDrop`, such as a reference field or a viewport.
 */
export function AssetGrid({
    items,
    label,
    selected: heldSelected,
    defaultSelected,
    onSelectedChange,
    view: heldView,
    defaultView,
    onViewChange,
    tileSize = ASSET_TILE_SIZE,
    onOpen,
    draggable = false,
    toolbar,
    empty,
    className,
    words: given,
}: AssetGridProps) {
    const words = useWords(ASSET_GRID_PART, given)
    const [ownSelected, setOwnSelected] = useState<readonly string[]>(defaultSelected ?? [])
    const selected = heldSelected ?? ownSelected
    const changeSelected = (next: string[]) => {
        if (heldSelected === undefined) setOwnSelected(next)
        onSelectedChange?.(next)
    }
    const [ownView, setOwnView] = useState<AssetView>(defaultView ?? 'grid')
    const view = heldView ?? ownView
    const changeView = (next: AssetView) => {
        if (heldView === undefined) setOwnView(next)
        onViewChange?.(next)
    }
    const switchable = onViewChange !== undefined || defaultView !== undefined

    const anchor = useRef<string | null>(null)
    const [focus, setFocus] = useState<string | null>(null)
    const grid = useRef<HTMLDivElement>(null)
    const order = items.map((item) => item.id)
    const current = items.find((item) => item.id === focus) ?? items.find((item) => selected.includes(item.id)) ?? items[0]
    const press = (item: AssetItem, how: RangePress) => {
        const next = rangeSelect(order, { selected: [...selected], anchor: anchor.current }, item.id, how)
        anchor.current = next.anchor
        changeSelected(next.selected)
    }
    // The focus follows the tile it moves to, once that tile is drawn.
    const pending = useRef<string | null>(null)
    useEffect(() => {
        const id = pending.current
        if (id === null) return
        pending.current = null
        grid.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`)?.focus()
    })
    /** How many tiles stand in the first row, the grid's columns. */
    const columns = () => {
        const tiles = [...(grid.current?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])]
        const top = tiles[0]?.offsetTop
        return Math.max(1, tiles.filter((tile) => tile.offsetTop === top).length)
    }
    const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        if (current === undefined || !(event.target as HTMLElement).matches('[role="option"]')) return
        const at = order.indexOf(current.id)
        const to = gridStep(event.key, at, items.length, columns())
        if (to !== undefined) {
            const item = items[to]
            setFocus(item.id)
            pending.current = item.id
            if (event.shiftKey) {
                if (anchor.current === null || !order.includes(anchor.current)) anchor.current = current.id
                press(item, { range: true })
            }
        } else if (event.key === ' ') press(current, { toggle: true })
        else if (event.key === 'Enter' && onOpen !== undefined) onOpen(current)
        else if (event.key === 'a' && (event.metaKey || event.ctrlKey)) changeSelected([...order])
        else return
        event.preventDefault()
    }

    const columnsOf: DataColumn<AssetItem>[] = [
        {
            id: 'name',
            header: words.name,
            width: 'minmax(10rem,1fr)',
            hideable: false,
            cell: (item) => (
                <span className="flex min-w-0 items-center gap-2">
                    {item.thumbnail !== undefined ? (
                        <img src={item.thumbnail} alt="" className="size-4 shrink-0 rounded-sm object-cover" draggable={false} />
                    ) : (
                        <FileTypeIcon kind={item.kind} />
                    )}
                    <span className="truncate">{item.name}</span>
                </span>
            ),
        },
        {
            id: 'kind',
            header: words.kind,
            width: '7rem',
            stack: 'secondary',
            cell: (item) => <span className="text-muted-foreground">{words.kinds[item.kind]}</span>,
        },
    ]

    const bar =
        toolbar !== undefined || switchable ? (
            <div data-slot="asset-bar" className="flex flex-wrap items-center gap-1.5 pb-1.5">
                {toolbar}
                <span className="flex-1" />
                {switchable && (
                    <Segmented<AssetView>
                        label={words.view}
                        value={view}
                        onValueChange={changeView}
                        options={[
                            { value: 'grid', label: words.grid, icon: LayoutGrid, iconOnly: true },
                            { value: 'list', label: words.list, icon: List, iconOnly: true },
                        ]}
                    />
                )}
            </div>
        ) : null

    return (
        <div data-slot="asset-grid" className={cn('flex min-h-0 min-w-0 flex-col', className)}>
            {bar}
            {view === 'list' ? (
                <DataTable
                    columns={columnsOf}
                    rows={items}
                    rowKey={(item) => item.id}
                    variant="list"
                    stackLayout="compact"
                    selectable
                    selected={new Set(selected)}
                    onSelectedChange={(next) => changeSelected(order.filter((id) => next.has(id)))}
                    onOpen={onOpen}
                    dragKind={draggable ? ASSET_DRAG_KIND : undefined}
                    rowLabel={(item) => item.name}
                    empty={empty ?? words.empty}
                    words={{ empty: words.empty }}
                    className="min-h-0 flex-1"
                />
            ) : items.length === 0 ? (
                <div className="py-3 text-sm text-muted-foreground">{empty ?? words.empty}</div>
            ) : (
                <div
                    ref={grid}
                    role="listbox"
                    aria-label={label}
                    aria-multiselectable
                    aria-orientation="horizontal"
                    onKeyDown={onKeyDown}
                    className="grid min-h-0 flex-1 content-start gap-1.5 overflow-x-hidden overflow-y-auto"
                    style={{ gridTemplateColumns: `repeat(auto-fill, minmax(min(${tileSize}px, 100%), 1fr))` }}
                >
                    {items.map((item) => (
                        <AssetTile
                            key={item.id}
                            item={item}
                            selected={selected.includes(item.id)}
                            current={item === current}
                            draggable={draggable}
                            onPress={press}
                            onOpen={onOpen}
                            onFocus={(focused) => setFocus(focused.id)}
                            words={words}
                        />
                    ))}
                </div>
            )}
        </div>
    )
}

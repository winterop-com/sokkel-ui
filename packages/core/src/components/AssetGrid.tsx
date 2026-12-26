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
    /** The type of the asset. It sets the icon when there is no `thumbnail`. */
    kind: FileKind
    /** A picture of the asset, as a URL or a data URI. */
    thumbnail?: string
}

/** The layout of the assets: tiles, or the rows of a list. */
export type AssetView = 'grid' | 'list'

/** The words of an asset grid, each with an English default. */
export interface AssetGridWords {
    /** The name of the view switch, for a screen reader. */
    view: string
    grid: string
    list: string
    /** The column heads of the list view. */
    name: string
    kind: string
    /** The text while there are no assets, unless the prop `empty` replaces it. */
    empty: string
    /** The name of a tile's grip, from the asset that it drags. */
    drag: (name: string) => string
    /** The name of each kind, in the kind column of the list view. */
    kinds: Record<FileKind, string>
}

export interface AssetTileProps {
    item: AssetItem
    selected?: boolean
    /** Whether this tile is the one tab stop of the grid. */
    current?: boolean
    /** Lets the user drag the asset to a target elsewhere on the page. The app must put a `DragDrop` around both. */
    draggable?: boolean
    onPress?: (item: AssetItem, press: RangePress) => void
    onOpen?: (item: AssetItem) => void
    onFocus?: (item: AssetItem) => void
    words?: Partial<AssetGridWords>
}

/**
 * One asset as a tile, with its name below. The tile shows the asset's picture, or the icon of its
 * kind on a light ground when there is no picture. With `draggable`, the user can drag the full tile
 * to a target such as a reference field. From the keyboard, the user drags it by the grip in its
 * corner, which shows on hover or focus.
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
    /** The name of the assets for a screen reader: the folder that they are in. */
    label: string
    /** The selected assets, when the app controls them with `onSelectedChange`. */
    selected?: readonly string[]
    /** The selected assets at the start, when there is no `selected`. */
    defaultSelected?: readonly string[]
    onSelectedChange?: (ids: string[]) => void
    /** Tiles or a list, when the app controls it with `onViewChange`. */
    view?: AssetView
    /** The view at the start, when there is no `view`. */
    defaultView?: AssetView
    /** Called when the view changes. The view switch shows in the bar only with this or `defaultView`. */
    onViewChange?: (view: AssetView) => void
    /** The minimum width of a tile in pixels, before a row holds one tile fewer. */
    tileSize?: number
    /** Opens an asset, on a double-click or Enter. */
    onOpen?: (item: AssetItem) => void
    /**
     * Lets the user drag an asset to a target elsewhere on the page, such as a reference field or a
     * viewport. The app must put a `DragDrop` around both. The asset drags as `ASSET_DRAG_KIND`, with
     * the value `{ row }`.
     */
    draggable?: boolean
    /** The app's tools at the start of the bar above the assets, such as kind filters and a tile size. */
    toolbar?: ReactNode
    /** The content while there are no assets, in place of `words.empty`. */
    empty?: ReactNode
    className?: string
    words?: Partial<AssetGridWords>
}

/**
 * The assets of a project as tiles, or as a list. A row holds as many tiles as fit in the box. A tile
 * shows its picture and its name. When there is no picture, it shows the icon of its kind
 * (`FileTypeIcon`).
 *
 * With the pointer:
 *
 * - A press selects one tile alone.
 * - Cmd (Ctrl) with a press adds a tile or removes it.
 * - Shift with a press selects the run from the last pressed tile.
 * - A double-click opens the asset (`onOpen`).
 *
 * With the keyboard, the arrows move, and Shift with an arrow extends the run. Space adds or removes a
 * tile, and Enter opens it. The list view is a `DataTable` list with a checkbox on each row. There,
 * Shift and Cmd select as they do in a table.
 *
 * `toolbar` puts the app's tools in a bar above the assets, such as kind filters and a tile size. The
 * view switch is at the end of the bar, if the app gives `onViewChange` or `defaultView`. With
 * `draggable`, the user can drag an asset to a target inside the same `DragDrop`, such as a reference
 * field or a viewport.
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

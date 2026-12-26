import type { WordMessages, WordsPart } from '../lib/words'
import type { AssetGridWords } from './AssetGrid'

export const ASSET_GRID_WORDS: AssetGridWords = {
    view: 'View',
    grid: 'Grid',
    list: 'List',
    name: 'Name',
    kind: 'Kind',
    empty: 'Nothing here.',
    drag: (name) => `Drag ${name}`,
    kinds: {
        folder: 'Folder',
        image: 'Image',
        table: 'Table',
        json: 'JSON',
        text: 'Text',
        code: 'Code',
        pdf: 'PDF',
        archive: 'Archive',
        material: 'Material',
        audio: 'Audio',
        script: 'Script',
        scene: 'Scene',
        prefab: 'Prefab',
        sky: 'Sky',
        other: 'File',
    },
}

/** Where a catalog holds an asset grid's words, and the arguments its phrases name. */
export const ASSET_GRID_PART: WordsPart<AssetGridWords> = { id: 'assetGrid', words: ASSET_GRID_WORDS, args: { drag: 'name' } }

/** An asset grid's phrases as ICU messages in English, for the catalog. */
export const ASSET_GRID_MESSAGES: WordMessages<AssetGridWords> = { drag: 'Drag {name}' }

/**
 * The `kind` of a dragged asset in its `DragData`, for a drop target such as a reference field or a
 * viewport. The `value` is `{ row: item }`, as for the rows of a listing.
 */
export const ASSET_DRAG_KIND = 'asset'

/** The minimum width of a tile in pixels, before a row holds one tile fewer. `tileSize` replaces it. */
export const ASSET_TILE_SIZE = 88

/**
 * The place that a key moves to among `count` tiles, with `columns` tiles in a row. Left and Right
 * move one tile, Up and Down move one row, and Home and End go to the ends. The place does not
 * change at an edge. The result is undefined for any other key.
 */
export function gridStep(key: string, at: number, count: number, columns: number): number | undefined {
    if (count === 0) return undefined
    const across = Math.max(1, columns)
    const to =
        key === 'ArrowRight'
            ? at + 1
            : key === 'ArrowLeft'
              ? at - 1
              : key === 'ArrowDown'
                ? at + across
                : key === 'ArrowUp'
                  ? at - across
                  : key === 'Home'
                    ? 0
                    : key === 'End'
                      ? count - 1
                      : undefined
    if (to === undefined) return undefined
    if (to < 0 || to >= count) return key === 'ArrowDown' || key === 'ArrowUp' ? at : Math.min(Math.max(to, 0), count - 1)
    return to
}

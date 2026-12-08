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
 * What a dragged asset is to a drop target, such as a reference field or a viewport: the `kind` of
 * its `DragData`, whose `value` is `{ row: item }`, as a listing's rows carry theirs.
 */
export const ASSET_DRAG_KIND = 'asset'

/** The narrowest a tile gets, in pixels, before a row holds one fewer, unless `tileSize` says otherwise. */
export const ASSET_TILE_SIZE = 88

/**
 * The place an arrow key moves to among `count` tiles laid `columns` to a row: Left and Right a
 * tile, Up and Down a row, Home and End the ends; it stays at an edge. Undefined for any other key.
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

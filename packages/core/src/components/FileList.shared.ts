import type { WordsPart, WordMessages } from '../lib/words'
import type { DataColumn } from './DataTable'
import type { FileListWords, FileEntry, FileSort } from './FileList'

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

/**
 * A byte count in the largest unit that shows a value of one or more. It has one decimal below ten
 * and none above: `812 B`, `14 KB`, `3.1 MB`. For example, 999,600 bytes are `1.0 MB`, never
 * `1000 KB`.
 *
 * `locale` gives the decimal mark: `3,1 MB` in `nb-NO`. The units are the same in each locale.
 */
export function formatSize(bytes: number, locale = 'en-US'): string {
    const units = ['B', 'KB', 'MB', 'GB', 'TB']
    let value = bytes
    let unit = 0
    while ((value >= 1000 || (unit > 0 && Math.round(value) >= 1000)) && unit < units.length - 1) {
        value /= 1000
        unit += 1
    }
    const tenths = Math.round(value * 10) / 10
    const places = unit > 0 && tenths < 10 ? 1 : 0
    const written = new Intl.NumberFormat(locale, {
        minimumFractionDigits: places,
        maximumFractionDigits: places,
        useGrouping: false,
    }).format(places === 1 ? tenths : Math.round(value))
    return `${written} ${units[unit]}`
}

/**
 * The entries in the order of a sort, with folders always before files. If the key is not one of
 * the listing's own, it is the id of a column in the given `columns`. The entries then sort by the
 * `sortValue` of that column.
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

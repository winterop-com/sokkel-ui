/**
 * A table's column head text: the column head role (`text-column-head`, the table-head tokens' size,
 * weight and tracking, one text step above the body text of the cells it heads), its ink and its
 * case, so every table and listing head reads alike.
 */
export const TABLE_HEAD_TEXT = 'text-column-head text-table-head-ink [text-transform:var(--table-head-transform)]'

/**
 * A group's head row: the column heads' role and ink, one step above the rows under it, in its own
 * case, since a group is named by its value (a job, a state).
 */
export const GROUP_HEAD_TEXT = 'text-column-head text-table-head-ink'

/** A table's head row: its ground and the rule under it, from the table-head tokens. */
export const TABLE_HEAD_ROW = 'border-b border-table-head-line bg-table-head-ground'

/**
 * The height of a stacked card's line that holds a field to edit in: 36 px, and below `md` a finger
 * and 4 px, as its field and editor stand a finger tall there. A compact card's editable title and
 * facts take it too, as their editor opens in their place.
 */
export const STACK_EDIT_HEIGHT = 'h-9 max-md:h-[calc(var(--spacing-finger)+--spacing(1))]'

/** A column's name where it stands alone, as in a stacked card's line: its band before its header. */
export function columnName(column: { header: string; band?: string }): string {
    return column.band === undefined ? column.header : `${column.band} · ${column.header}`
}

/** A column's `stackLabel`: a name drawn or not, a word for it, or what says the whole fact. */
type StackLabel = boolean | string | ((value: never, row: never) => unknown)

/** A column's name on a stacked card: the word its `stackLabel` gives, else its name. */
export function stackName(column: { header: string; band?: string; stackLabel?: StackLabel }): string {
    return typeof column.stackLabel === 'string' ? column.stackLabel : columnName(column)
}

/** Whether a stacked card's line starts with its column's name: unless `stackLabel` is `false` or says the whole line. */
export function stackLineNamed(column: { stackLabel?: StackLabel }): boolean {
    return column.stackLabel !== false && typeof column.stackLabel !== 'function'
}

/** Whether a stacked card's secondary fact is named after its value: when `stackLabel` is `true` or a word. */
export function stackFactNamed(column: { stackLabel?: StackLabel }): boolean {
    return column.stackLabel === true || typeof column.stackLabel === 'string'
}

/** A run of side-by-side columns under one band head, or under none: the band, where the run starts, and how many columns it spans. */
export interface ColumnBand {
    band: string | undefined
    start: number
    span: number
}

/** The columns as runs under their band heads: neighbors with the same band share one run. */
export function columnBands(columns: readonly { band?: string }[]): ColumnBand[] {
    const runs: ColumnBand[] = []
    columns.forEach((column, index) => {
        const last = runs.at(-1)
        if (last !== undefined && last.band !== undefined && last.band === column.band) last.span += 1
        else runs.push({ band: column.band, start: index, span: 1 })
    })
    return runs
}

/**
 * The ids of the columns in the order in which a table draws them. The columns in `order` come
 * first, each one time, and then the others in their given order. The first column always stays
 * first, whatever `order` says, because it is the title of each row.
 */
export function columnOrder(order: readonly string[], columns: readonly string[]): string[] {
    if (columns.length < 2) return [...columns]
    const [first, ...rest] = columns
    const named = order.filter((id, index) => id !== first && rest.includes(id) && order.indexOf(id) === index)
    return [first, ...named, ...rest.filter((id) => !named.includes(id))]
}

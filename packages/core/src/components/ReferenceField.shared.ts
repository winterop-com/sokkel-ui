import type { WordMessages, WordsPart } from '../lib/words'
import type { DragData } from './DragDrop'
import type { FieldSize } from './entry.shared'
import type { Reference, ReferenceFieldWords } from './ReferenceField'

export const REFERENCE_FIELD_WORDS: ReferenceFieldWords = {
    none: 'None',
    pick: 'Pick',
    clear: 'Clear',
    drop: (item) => `Drop to set ${item}`,
}

/**
 * The field's frame at each size: its height, insets, gap and text, and its buttons at `xs`. On a
 * phone, the text is 16px at every size, as in the other fields. `md` and `sm` also grow there to a
 * height for a finger.
 */
export const REFERENCE_FIELD_SIZES: Record<FieldSize, string> = {
    md: 'h-(--density-control) gap-1.5 pr-0.5 pl-2 text-base max-md:min-h-finger md:text-sm',
    sm: 'h-(--density-control-sm) gap-1 pr-0.5 pl-2 text-base max-md:min-h-finger md:text-xs',
    xs: 'h-(--density-control-xs) gap-0.5 pr-px pl-1.5 text-base md:text-xs [&>button]:size-4',
}

/** Where a catalog holds a reference field's words, and the arguments its phrases name. */
export const REFERENCE_FIELD_PART: WordsPart<ReferenceFieldWords> = {
    id: 'referenceField',
    words: REFERENCE_FIELD_WORDS,
    args: { drop: 'item' },
}

/** A reference field's phrases as ICU messages in English, for the catalog. */
export const REFERENCE_FIELD_MESSAGES: WordMessages<ReferenceFieldWords> = {
    drop: 'Drop to set {item}',
}

/** Whether a field takes a reference. Without `accept` it takes every kind, otherwise only the kinds in `accept`. */
export function acceptsReference(reference: Reference, accept: readonly string[] | undefined): boolean {
    return accept === undefined || (reference.kind !== undefined && accept.includes(reference.kind))
}

const text = (value: unknown): string | undefined => (typeof value === 'string' ? value : undefined)

/**
 * The reference that a dragged thing carries. It is the drag's `value`, or its `value.row` when
 * there is one, as for the rows of a listing and the tiles of an asset grid. The name is its
 * `label` or `name`, or else the drag's label. The kind is its `kind`, or else the drag's. Null for
 * a drag that carries no `id`.
 */
export function referenceOf(drag: DragData): Reference | null {
    const value = drag.value
    if (typeof value !== 'object' || value === null) return null
    const row = (value as { row?: unknown }).row
    const item = (typeof row === 'object' && row !== null ? row : value) as Record<string, unknown>
    const id = item.id
    if (typeof id !== 'string' && typeof id !== 'number') return null
    return {
        id: String(id),
        label: text(item.label) ?? text(item.name) ?? drag.label,
        kind: text(item.kind) ?? drag.kind,
    }
}

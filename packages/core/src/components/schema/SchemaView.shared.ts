import type { WordsPart } from '../../lib/words'
import type { SchemaViewWords } from './SchemaView'

export const SCHEMA_VIEW_WORDS: SchemaViewWords = {
    required: 'required',
    optional: 'optional',
    default: 'default',
    values: 'values',
    constant: 'always',
    readOnly: 'read only',
    deprecated: 'deprecated',
    empty: 'No fields.',
}

/** Where a catalog holds a schema view's words. */
export const SCHEMA_VIEW_PART: WordsPart<SchemaViewWords> = { id: 'schemaView', words: SCHEMA_VIEW_WORDS }

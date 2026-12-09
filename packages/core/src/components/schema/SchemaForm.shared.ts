import { type SchemaIssueWords, type SchemaIssue, SCHEMA_ISSUE_WORDS, fieldSchema, types, scalarUnion } from './issues'
import { type JsonSchema, literal } from './read'
import { loadedSay, loadValidate } from './checker'
import { writeCount } from '../../lib/numbers'
import { ISSUE_WORDS, ISSUE_PART } from '../IssueMark.shared'
import type { WordsPart, WordMessages } from '../../lib/words'
import type { SchemaFormWords } from './SchemaForm'

/**
 * An issue in issue words, by `./issue-words` once the checker has loaded with it; until then only
 * the issues known without it are said: text that does not read as a number, and a checker that
 * cannot be fetched.
 */
export function sayIn(words: SchemaIssueWords, issue: SchemaIssue, schema: JsonSchema): { text: string; detail?: string } {
    const later = loadedSay()
    if (later !== undefined) return later(issue, schema, words)
    if (issue.kind === 'unchecked') return { text: words.unchecked, detail: issue.reason }
    return { text: issue.kind === 'type' && issue.expected === 'integer' ? words.wholeNumber : words.number }
}

/** An issue in English. */
const say = (issue: SchemaIssue, schema: JsonSchema) => sayIn(SCHEMA_ISSUE_WORDS, issue, schema)

export const SCHEMA_FORM_WORDS: SchemaFormWords = {
    say,
    use: (fix) => (fix === undefined ? 'Use the list without the extras' : `Use ${fix}`),
    add: 'Add',
    remove: 'Remove',
    choose: 'Choose',
    none: 'None',
    notJson: 'Not valid JSON',
    item: (place) => `Item ${writeCount(place)}`,
    itemAction: (action, item) => `${action}: ${item}`,
    moveUp: 'Move up',
    moveDown: 'Move down',
    first: 'Already first',
    last: 'Already last',
    required: 'required',
    fallback: (value) => `Default is ${value}`,
    default: 'default',
    key: 'Key',
    value: 'Value',
    mapKey: (field, row) => `${field} key ${String(row)}`,
    mapValue: (field, row) => `${field} value ${String(row)}`,
    removeEntry: (field, key) => `Remove ${field} ${key}`,
    removeRow: (field, row) => `Remove ${field} row ${writeCount(row)}`,
    useDefault: (value) => `Default (${value})`,
    repeatedKey: 'Each key only once',
    more: (count) => `${count.toLocaleString('en-US')} more ${count === 1 ? 'field' : 'fields'}`,
    fewer: 'Fewer fields',
    marks: 'Issues in this form',
    ...ISSUE_WORDS,
}

/** Where a catalog holds a schema form's words, and the arguments its phrases name. */
export const SCHEMA_FORM_PART: WordsPart<SchemaFormWords> = {
    id: 'schemaForm',
    words: SCHEMA_FORM_WORDS,
    args: {
        use: 'fix',
        item: 'place',
        itemAction: 'action item',
        fallback: 'value',
        mapKey: 'field row',
        mapValue: 'field row',
        removeEntry: 'field key',
        removeRow: 'field row',
        useDefault: 'value',
        more: 'count',
    },
    from: [ISSUE_PART],
}

/** A schema form's phrases as ICU messages in English, for the catalog. */
export const SCHEMA_FORM_MESSAGES: WordMessages<SchemaFormWords> = {
    say: null,
    use: '{fix, select, undefined {Use the list without the extras} other {Use {fix}}}',
    item: 'Item {place, number}',
    itemAction: '{action}: {item}',
    fallback: 'Default is {value}',
    mapKey: '{field} key {row}',
    mapValue: '{field} value {row}',
    removeEntry: 'Remove {field} {key}',
    removeRow: 'Remove {field} row {row}',
    useDefault: 'Default ({value})',
    more: '{count, plural, one {# more field} other {# more fields}}',
}

/**
 * A form's value with every nested object in place, and the schema defaults a field cannot show
 * itself: an object's or a list's, and a required field's. An optional field with a plain default
 * is left unset and shows the default as what applies. A required boolean without a default, and
 * a list's boolean item, starts as false, as its switch reads.
 */
export function initialValue(schema: JsonSchema, root: JsonSchema = schema, keep = true): unknown {
    const at = fieldSchema(schema, root)
    if (at.default !== undefined && (keep || (at.default !== null && typeof at.default === 'object'))) return structuredClone(at.default)
    if (at.const !== undefined) return at.const
    if (at.properties !== undefined) {
        const entries: [string, unknown][] = []
        for (const [key, child] of Object.entries(at.properties)) {
            const value = initialValue(child, root, at.required?.includes(key))
            if (value !== undefined) entries.push([key, value])
        }
        return Object.fromEntries(entries)
    }
    const main = types(at).main
    if (main[0] === 'array') {
        const length = widgetOf(at, root) === 'vector' ? vectorLength(at, root) : undefined
        return length === undefined ? [] : Array.from({ length }, () => 0)
    }
    // A required switch reads off, so it starts as false rather than unset.
    if (keep && main.length === 1 && main[0] === 'boolean' && at.enum === undefined) return false
    return undefined
}

/**
 * What a list's new or emptied item holds: its initial value, else '' for a plain string, so a list
 * never holds undefined where a string goes. A number or a choice without a default stays unset.
 */
export function blankItem(items: JsonSchema, root: JsonSchema): unknown {
    const start = initialValue(items, root)
    if (start !== undefined) return start
    const at = fieldSchema(items, root)
    const main = types(at).main
    return main.length === 1 && main[0] === 'string' && at.enum === undefined && scalarUnion(at, root) === undefined ? '' : undefined
}

/**
 * Loads the schema checker (ajv) once, and resolves when it is ready. `useSchemaForm` calls it
 * itself when a form is first drawn; an app that knows a form is coming can call it ahead, so the
 * first one checks at once.
 */
export function loadSchemaChecks(): Promise<void> {
    return loadValidate().then(() => undefined)
}

/**
 * The words of a select's empty choice, which unsets the field: named by the default it then shows
 * on an optional field with one, else None where unset is allowed, else undefined for no such choice.
 */
export function unsetChoice(at: JsonSchema, required: boolean, words: Pick<SchemaFormWords, 'none' | 'useDefault'>): string | undefined {
    const fallback = at.default === null ? undefined : at.default
    if (fallback !== undefined && !required) return words.useDefault(typeof fallback === 'string' ? fallback : literal(fallback))
    return types(at).nullable || at.default === undefined ? words.none : undefined
}

/** A built-in widget a field can be drawn with in place of the form's own control. */
export type SchemaWidget = 'vector' | 'color' | 'slider' | 'reference'

const WIDGETS: readonly SchemaWidget[] = ['vector', 'color', 'slider', 'reference']

/** How many numbers a vector holds: a list of numbers whose `minItems` and `maxItems` are one length from 2 to 4. */
export function vectorLength(at: JsonSchema, root: JsonSchema): 2 | 3 | 4 | undefined {
    if (at.items === undefined) return undefined
    const item = types(fieldSchema(at.items, root)).main
    if (item.length !== 1 || (item[0] !== 'number' && item[0] !== 'integer')) return undefined
    const length = at.minItems
    return length === at.maxItems && (length === 2 || length === 3 || length === 4) ? length : undefined
}

/**
 * The built-in widget a field is drawn with, by its schema, or undefined for the form's own control.
 * `x-widget` names one: `vector`, `color`, `slider` or `reference`; any other `x-widget` keeps the
 * form's own control. Without it, a list of two to four numbers of one length is a `vector`, and a
 * string of `format: "color"` a `color`. A widget is drawn only where the schema fits it: a vector
 * needs that list, a color or a reference a string, and a slider a number with `minimum` and
 * `maximum`.
 */
export function widgetOf(at: JsonSchema, root: JsonSchema): SchemaWidget | undefined {
    const main = types(at).main
    const one = main.length === 1 ? main[0] : undefined
    const fits = (widget: SchemaWidget): boolean => {
        switch (widget) {
            case 'vector':
                return one === 'array' && vectorLength(at, root) !== undefined
            case 'slider':
                return (one === 'number' || one === 'integer') && at.minimum !== undefined && at.maximum !== undefined
            default:
                return one === 'string' && at.enum === undefined
        }
    }
    const asked = at['x-widget']
    if (asked !== undefined) return WIDGETS.find((widget) => widget === asked && fits(widget))
    if (fits('vector')) return 'vector'
    if (at.format === 'color' && fits('color')) return 'color'
    return undefined
}

/** Whether a color field carries its alpha (`#rrggbbaa`): `x-alpha` says so, else a `pattern` that takes eight hex digits. */
export function colorAlpha(at: JsonSchema): boolean {
    if (typeof at['x-alpha'] === 'boolean') return at['x-alpha']
    if (at.pattern === undefined) return false
    try {
        return new RegExp(at.pattern, 'u').test(`#${'0'.repeat(8)}`)
    } catch {
        return false
    }
}

/** The kinds a reference field takes, from `x-accept` (one kind or a list), or undefined for every kind. */
export function acceptOf(at: JsonSchema): string[] | undefined {
    const accept = at['x-accept']
    if (typeof accept === 'string') return [accept]
    return Array.isArray(accept) ? accept.filter((kind): kind is string => typeof kind === 'string') : undefined
}

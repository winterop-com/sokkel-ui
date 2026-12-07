/**
 * Where a value sits in a document and what a schema says is wrong with it: the paths, the issues
 * and the reading of a field's schema that a form draws with. It needs no schema checker, so a form
 * draws before `validate`, which carries ajv, has loaded.
 */
import { resolve, type JsonSchema } from './read'
import { NUMBER_PATTERN } from '../../lib/numbers'
import type { WordMessages, WordsPart } from '../../lib/words'

/** Where a value sits in a document: the keys and indexes from the root down. */
export type Path = readonly (string | number)[]

/** A path as one string, a JSON Pointer: `/schedule/0/at`. The root is the empty string. */
export function pointer(path: Path): string {
    return path.map((part) => `/${String(part).replaceAll('~', '~0').replaceAll('/', '~1')}`).join('')
}

/**
 * A JSON Pointer read back into a path. A part of digits is an index where the document holds a
 * list at that place, and a key where it holds an object, so a map keyed `"8080"` stays a map; past
 * the end of the document, digits read as an index.
 */
export function readPointer(at: string, document: unknown): Path {
    if (at === '') return []
    let current: unknown = document
    return at
        .slice(1)
        .split('/')
        .map((raw) => {
            const part = raw.replaceAll('~1', '/').replaceAll('~0', '~')
            const here = current
            const index = /^\d+$/.test(part) && (Array.isArray(here) || here === null || typeof here !== 'object')
            current = here !== null && typeof here === 'object' ? (here as Record<string, unknown>)[part] : undefined
            return index ? Number(part) : part
        })
}

/** What is wrong with a value, by rule; the form says it in words. */
export type SchemaIssueKind =
    | { kind: 'required' }
    | { kind: 'type'; expected: string }
    | { kind: 'enum'; values: readonly unknown[] }
    | { kind: 'const'; value: unknown }
    | { kind: 'minimum'; limit: number; exclusive: boolean }
    | { kind: 'maximum'; limit: number; exclusive: boolean }
    | { kind: 'minLength'; limit: number }
    | { kind: 'maxLength'; limit: number }
    | { kind: 'pattern'; pattern: string }
    /** `phrase` is the words the format was registered with, when it was given some. */
    | { kind: 'format'; format: string; phrase?: string }
    | { kind: 'minItems'; limit: number }
    | { kind: 'maxItems'; limit: number }
    | { kind: 'uniqueItems' }
    | { kind: 'deprecated' }
    /** The object has a property the schema does not allow; the issue sits at the object. */
    | { kind: 'additional'; property: string }
    /** The schema could not be compiled, so nothing can be checked and nothing passes. */
    | { kind: 'unchecked'; reason: string }
    /** A rule without words of its own, said as the validator says it. */
    | { kind: 'other'; keyword: string; message: string }

/** One thing a schema says about a value: where, how bad, which rule, and a value that satisfies it when one is plain. */
export type SchemaIssue = SchemaIssueKind & {
    path: Path
    /** `warning` is allowed but worth a look; only `critical` stops a submit. */
    tone: 'critical' | 'warning'
    fix?: unknown
}

/** Whether a value counts as given: not undefined, not null, and not an empty string. */
export function given(value: unknown): boolean {
    return value !== undefined && value !== null && value !== ''
}

/** The schema's types, without `null`, and whether `null` is allowed. */
export function types(schema: JsonSchema): { main: string[]; nullable: boolean } {
    const all = Array.isArray(schema.type) ? schema.type : schema.type === undefined ? [] : [schema.type]
    const variants = [...(schema.anyOf ?? []), ...(schema.oneOf ?? [])]
    const nullable = all.includes('null') || variants.some((variant) => variant.type === 'null')
    return { main: all.filter((type) => type !== 'null'), nullable }
}

/**
 * The schema a field is drawn from: `anyOf: [X, {type: null}]`, the shape a nullable field is
 * often written in, reads as X.
 */
export function fieldSchema(schema: JsonSchema, root: JsonSchema): JsonSchema {
    const resolved = resolve(schema, root)
    const variants = resolved.anyOf ?? resolved.oneOf
    if (variants === undefined) return resolved
    const real = variants.filter((variant) => variant.type !== 'null')
    if (real.length !== 1) return resolved
    const { anyOf: _any, oneOf: _one, ...rest } = resolved
    return { ...resolve(real[0], root), ...rest }
}

const SCALARS = ['integer', 'number', 'boolean', 'string']

/**
 * The scalar types a field takes when it takes more than one and nothing else, as `anyOf` of
 * `{type: string}` and `{type: integer}` with no `type` of its own, or `type: [string, integer]`;
 * undefined for any other field. `null` is left out.
 */
export function scalarUnion(schema: JsonSchema, root: JsonSchema): string[] | undefined {
    const variants = schema.anyOf ?? schema.oneOf
    if (schema.enum !== undefined || (variants !== undefined && schema.type !== undefined)) return undefined
    const all = (variants ?? [schema]).flatMap((variant) => {
        const at = resolve(variant, root)
        // A branch of set values counts as their types: `30` or `"none"`.
        const values = at.const !== undefined ? [at.const] : at.enum
        return values === undefined ? types(at).main : values.flatMap((one) => (one === null ? [] : [typeof one]))
    })
    const kinds = [...new Set(all)]
    return kinds.length > 1 && kinds.every((type) => SCALARS.includes(type)) ? kinds : undefined
}

/**
 * Text typed for a field that takes several scalar types, read as the narrowest it parses as: an
 * integer, then a number, then true or false, else the text itself; undefined for nothing typed.
 */
export function readScalar(text: string, allowed: readonly string[]): unknown {
    const trimmed = text.trim()
    if (trimmed === '') return undefined
    if (allowed.includes('integer') && /^[+-]?\d+$/.test(trimmed)) return Number(trimmed)
    if (allowed.includes('number') && NUMBER_PATTERN.test(trimmed)) return Number(trimmed)
    if (allowed.includes('boolean') && (trimmed === 'true' || trimmed === 'false')) return trimmed === 'true'
    return text
}

/** The value at a path, or undefined where the path runs out. */
export function valueAt(value: unknown, path: Path): unknown {
    let current = value
    for (const part of path) {
        if (current === null || typeof current !== 'object') return undefined
        current = (current as Record<string | number, unknown>)[part]
    }
    return current
}

/** A key held by place, moved as a list's items are taken out or moved: the new index for an old one, or null for gone. */
export function shiftKey(key: string, list: string, map: (index: number) => number | null): string | null {
    if (!key.startsWith(`${list}/`)) return key
    const rest = key.slice(list.length + 1)
    const slash = rest.indexOf('/')
    const head = slash === -1 ? rest : rest.slice(0, slash)
    if (!/^\d+$/.test(head)) return key
    const next = map(Number(head))
    return next === null ? null : `${list}/${String(next)}${slash === -1 ? '' : rest.slice(slash)}`
}

export function shiftSet(keys: ReadonlySet<string>, list: string, map: (index: number) => number | null): ReadonlySet<string> {
    return new Set([...keys].map((key) => shiftKey(key, list, map)).filter((key): key is string => key !== null))
}

export function shiftRecord<T>(record: Record<string, T>, list: string, map: (index: number) => number | null): Record<string, T> {
    const out: Record<string, T> = {}
    for (const [key, value] of Object.entries(record)) {
        const next = shiftKey(key, list, map)
        if (next !== null) out[next] = value
    }
    return out
}

/** Whether a value is left unchecked, such as one holding a reference that is filled in later. */
export type DeferredValue = (value: unknown) => boolean

/**
 * The issues a check found, without those about a value `deferred` leaves unchecked or anything
 * inside one: a field holding `${steps.fetch.rows}` where a number goes is not an error, as it is
 * filled in later.
 */
export function withoutDeferred<I extends { path: Path }>(
    issues: readonly I[],
    document: unknown,
    deferred: DeferredValue | undefined,
): I[] {
    if (deferred === undefined) return [...issues]
    return issues.filter((issue) => {
        for (let depth = issue.path.length; depth >= 0; depth -= 1)
            if (deferred(valueAt(document, issue.path.slice(0, depth)))) return false
        return true
    })
}

/** The words a schema form says each issue in (`sayIssue`); a `detail` word says what to do where the issue alone does not. */
export interface SchemaIssueWords {
    /** A required value left out: one chosen from a list, or one typed. */
    choose: string
    enter: string
    wholeNumber: string
    number: string
    /** A value of another JSON type, given the type it must be. */
    type: (type: string) => string
    /** A value not among the schema's values, which `oneOfDetail` lists. */
    oneOf: string
    /** A value that must be one value, given it as the schema writes it. */
    must: (value: string) => string
    atLeast: (limit: number) => string
    moreThan: (limit: number) => string
    atMost: (limit: number) => string
    lessThan: (limit: number) => string
    minLength: (count: number) => string
    maxLength: (count: number) => string
    minItems: (count: number) => string
    maxItems: (count: number) => string
    /** A string not in its pattern's form, and the pattern, where the schema gives no description. */
    pattern: string
    patternDetail: (pattern: string) => string
    /** A value not in a format the form has no words of its own for, given the format's name. */
    format: (format: string) => string
    email: string
    emailDetail: string
    address: string
    addressDetail: string
    date: string
    dateDetail: string
    dateTime: string
    dateTimeDetail: string
    time: string
    timeDetail: string
    uuid: string
    uuidDetail: string
    hostname: string
    hostnameDetail: string
    ipv4: string
    ipv4Detail: string
    unique: string
    deprecated: string
    deprecatedDetail: string
    /** A field the schema does not allow, given its name. */
    additional: (property: string) => string
    /** The schema cannot be compiled; the reason follows as its detail. */
    unchecked: string
}

const counted = (count: number, unit: string) => `${count.toLocaleString('en-US')} ${unit}${count === 1 ? '' : 's'}`

export const SCHEMA_ISSUE_WORDS: SchemaIssueWords = {
    choose: 'Choose a value',
    enter: 'Enter a value',
    wholeNumber: 'Enter a whole number',
    number: 'Enter a number',
    type: (type) => `Enter a value of type ${type}`,
    oneOf: 'Choose one of the values',
    must: (value) => `Must be ${value}`,
    atLeast: (limit) => `Must be at least ${limit.toLocaleString('en-US')}`,
    moreThan: (limit) => `Must be more than ${limit.toLocaleString('en-US')}`,
    atMost: (limit) => `Must be at most ${limit.toLocaleString('en-US')}`,
    lessThan: (limit) => `Must be less than ${limit.toLocaleString('en-US')}`,
    minLength: (count) => `Use at least ${counted(count, 'character')}`,
    maxLength: (count) => `Use at most ${counted(count, 'character')}`,
    minItems: (count) => `Add at least ${counted(count, 'item')}`,
    maxItems: (count) => `Keep at most ${counted(count, 'item')}`,
    pattern: 'Not in the expected form',
    patternDetail: (pattern) => `It must match ${pattern}.`,
    format: (format) => `Enter a value in the ${format} format`,
    email: 'Enter an email address',
    emailDetail: 'As in ada@example.org.',
    address: 'Enter a full address',
    addressDetail: 'Starting with https://.',
    date: 'Enter a date',
    dateDetail: 'As in 2026-11-05.',
    dateTime: 'Enter a date and time',
    dateTimeDetail: 'As in 2026-11-05T09:30:00Z.',
    time: 'Enter a time',
    timeDetail: 'As in 09:30:00.',
    uuid: 'Enter a UUID',
    uuidDetail: 'As in 0b6f4c1e-2f6a-4c9e-9d3b-6f1d2e8a7c55.',
    hostname: 'Enter a host name',
    hostnameDetail: 'As in hooks.example.org.',
    ipv4: 'Enter an IPv4 address',
    ipv4Detail: 'As in 192.0.2.10.',
    unique: 'Each value only once',
    deprecated: 'Deprecated',
    deprecatedDetail: 'Still accepted, and may be removed in a later version.',
    additional: (property) => `No field ${property} is allowed here`,
    unchecked: 'The values cannot be checked, so the form cannot be sent',
}

/** Where a catalog holds a schema form's issue words, and the arguments its phrases name. */
export const SCHEMA_ISSUE_PART: WordsPart<SchemaIssueWords> = {
    id: 'schemaIssue',
    words: SCHEMA_ISSUE_WORDS,
    args: {
        type: 'type',
        must: 'value',
        atLeast: 'limit',
        moreThan: 'limit',
        atMost: 'limit',
        lessThan: 'limit',
        minLength: 'count',
        maxLength: 'count',
        minItems: 'count',
        maxItems: 'count',
        patternDetail: 'pattern',
        format: 'format',
        additional: 'property',
    },
}

/** A schema form's issue phrases as ICU messages in English, for the catalog. */
export const SCHEMA_ISSUE_MESSAGES: WordMessages<SchemaIssueWords> = {
    type: 'Enter a value of type {type}',
    must: 'Must be {value}',
    atLeast: 'Must be at least {limit, number}',
    moreThan: 'Must be more than {limit, number}',
    atMost: 'Must be at most {limit, number}',
    lessThan: 'Must be less than {limit, number}',
    minLength: 'Use at least {count, plural, one {# character} other {# characters}}',
    maxLength: 'Use at most {count, plural, one {# character} other {# characters}}',
    minItems: 'Add at least {count, plural, one {# item} other {# items}}',
    maxItems: 'Keep at most {count, plural, one {# item} other {# items}}',
    patternDetail: 'It must match {pattern}.',
    format: 'Enter a value in the {format} format',
    additional: 'No field {property} is allowed here',
}

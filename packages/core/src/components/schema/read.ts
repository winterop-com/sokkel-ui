import { writeCount } from '../../lib/numbers'
import type { WordMessages, WordsPart } from '../../lib/words'

/** The parts of a JSON Schema that this library reads. All other parts stay unchanged. */
export interface JsonSchema {
    $ref?: string
    $defs?: Record<string, JsonSchema>
    definitions?: Record<string, JsonSchema>
    type?: string | string[]
    title?: string
    description?: string
    format?: string
    enum?: unknown[]
    const?: unknown
    default?: unknown
    examples?: unknown[]
    properties?: Record<string, JsonSchema>
    required?: string[]
    additionalProperties?: boolean | JsonSchema
    items?: JsonSchema
    oneOf?: JsonSchema[]
    anyOf?: JsonSchema[]
    allOf?: JsonSchema[]
    minimum?: number
    maximum?: number
    exclusiveMinimum?: number
    exclusiveMaximum?: number
    minLength?: number
    maxLength?: number
    minItems?: number
    maxItems?: number
    pattern?: string
    readOnly?: boolean
    writeOnly?: boolean
    deprecated?: boolean
    [key: string]: unknown
}

/** A schema after its local `$ref` is resolved, with the `$defs` or `definitions` of the root. */
export function resolve(schema: JsonSchema, root: JsonSchema): JsonSchema {
    let current = schema
    for (let hops = 0; current.$ref !== undefined && hops < 16; hops += 1) {
        const match = /^#\/(\$defs|definitions)\/(.+)$/.exec(current.$ref)
        const target = match === null ? undefined : root[match[1] === '$defs' ? '$defs' : 'definitions']?.[match[2]]
        if (target === undefined) break
        const { $ref: _ref, ...rest } = current
        current = { ...target, ...rest }
    }
    if (current.allOf !== undefined) {
        const merged: JsonSchema = { ...current }
        delete merged.allOf
        for (const part of current.allOf.map((each) => resolve(each, root))) {
            merged.properties = { ...merged.properties, ...part.properties }
            merged.required = [...(merged.required ?? []), ...(part.required ?? [])]
            for (const [key, value] of Object.entries(part)) if (!(key in merged)) merged[key] = value
        }
        return merged
    }
    return current
}

/** The name a reference points at, for a type label: `#/$defs/Address` reads `Address`. */
function refName(schema: JsonSchema): string | undefined {
    return schema.$ref?.split('/').pop()
}

/** A string held only to a pattern, the shape a placeholder such as `${steps.fetch.rows}` is allowed in beside a field's real type. */
function patternOnly(schema: JsonSchema): boolean {
    return (
        schema.type === 'string' &&
        schema.pattern !== undefined &&
        schema.format === undefined &&
        schema.enum === undefined &&
        schema.const === undefined
    )
}

/**
 * A choice's type in a few words: its branches' joined (`string or integer`), a branch that is
 * only a patterned string left out beside one that is more, and `one of 4` past three.
 */
function choiceLabel(variants: JsonSchema[], root: JsonSchema, word: string): string {
    const resolved = variants.map((variant) => resolve(variant, root))
    const nullable = resolved.some((variant) => variant.type === 'null')
    const real = variants.filter((_, index) => resolved[index].type !== 'null')
    const typed = variants.filter((_, index) => resolved[index].type !== 'null' && !patternOnly(resolved[index]))
    const kept = typed.length === 1 ? typed : real
    const labels = [...new Set(kept.map((variant) => typeLabel(variant, root)))]
    const label = labels.length === 0 ? 'null' : labels.length > 3 ? `${word} of ${String(kept.length)}` : labels.join(' or ')
    return nullable && labels.length > 0 && !label.endsWith(' or null') ? `${label} or null` : label
}

/**
 * A schema's type in a few words: `string, email`, `array of Address`, `integer or null`,
 * `string or number`. For a `$ref`, the type is that of its target. Only an object uses its `$defs`
 * key as its name, and a target without a type is `any`.
 */
export function typeLabel(schema: JsonSchema, root: JsonSchema): string {
    const name = refName(schema)
    const resolved = resolve(schema, root)
    if (resolved.const !== undefined) return 'constant'
    if (resolved.enum !== undefined) return 'one of the values'
    if (resolved.oneOf !== undefined) return choiceLabel(resolved.oneOf, root, 'one')
    if (resolved.anyOf !== undefined) return choiceLabel(resolved.anyOf, root, 'any')
    const types = Array.isArray(resolved.type) ? resolved.type : resolved.type === undefined ? [] : [resolved.type]
    const nullable = types.includes('null')
    const main = types.filter((type) => type !== 'null')
    let label: string
    if (main.length === 0) label = resolved.properties !== undefined ? 'object' : 'any'
    else if (main.length > 1) label = main.join(' or ')
    else if (main[0] === 'array') label = resolved.items === undefined ? 'array' : `array of ${typeLabel(resolved.items, root)}`
    else if (main[0] === 'object' && name !== undefined) label = name
    else label = main[0]
    if (resolved.format !== undefined && main.length === 1 && main[0] === 'string') label = `string, ${resolved.format}`
    return nullable ? `${label} or null` : label
}

/** A value as a schema writes it: strings in quotation marks, all other values as JSON. */
export function literal(value: unknown): string {
    return typeof value === 'string' ? JSON.stringify(value) : (JSON.stringify(value) ?? String(value))
}

/** The unit of a length or a count: the characters of a string or the items of a list. */
export type SchemaUnit = 'character' | 'item'

/** The words for the rules of a schema (`constraints`), each a few words beside its field. */
export interface SchemaRuleWords {
    /** A value from one number to another. */
    range: (low: number, high: number) => string
    atLeast: (limit: number) => string
    atMost: (limit: number) => string
    moreThan: (limit: number) => string
    lessThan: (limit: number) => string
    /** A length or a count that must be one number. */
    exactly: (count: number, unit: SchemaUnit) => string
    /** A length or a count from one number to another. */
    countRange: (low: number, high: number, unit: SchemaUnit) => string
    countAtLeast: (count: number, unit: SchemaUnit) => string
    countUpTo: (count: number, unit: SchemaUnit) => string
    /** A string that must match a pattern. It gets the pattern. */
    matches: (pattern: string) => string
    /** An object that takes only its own fields. */
    closed: string
}

const units = (count: number, unit: SchemaUnit) => `${writeCount(count)} ${unit === 'item' ? 'item' : 'character'}${count === 1 ? '' : 's'}`

export const SCHEMA_RULE_WORDS: SchemaRuleWords = {
    range: (low, high) => `${writeCount(low)} to ${writeCount(high)}`,
    atLeast: (limit) => `at least ${writeCount(limit)}`,
    atMost: (limit) => `at most ${writeCount(limit)}`,
    moreThan: (limit) => `more than ${writeCount(limit)}`,
    lessThan: (limit) => `less than ${writeCount(limit)}`,
    exactly: (count, unit) => `exactly ${units(count, unit)}`,
    countRange: (low, high, unit) => `${writeCount(low)} to ${units(high, unit)}`,
    countAtLeast: (count, unit) => `at least ${units(count, unit)}`,
    countUpTo: (count, unit) => `up to ${units(count, unit)}`,
    matches: (pattern) => `matches ${pattern}`,
    closed: 'no other fields',
}

/** Where a catalog holds a schema's rules' words, and the arguments its phrases name. */
export const SCHEMA_RULE_PART: WordsPart<SchemaRuleWords> = {
    id: 'schemaRule',
    words: SCHEMA_RULE_WORDS,
    args: {
        range: 'low high',
        atLeast: 'limit',
        atMost: 'limit',
        moreThan: 'limit',
        lessThan: 'limit',
        exactly: 'count unit',
        countRange: 'low high unit',
        countAtLeast: 'count unit',
        countUpTo: 'count unit',
        matches: 'pattern',
    },
}

const COUNTED = (count: string) =>
    `{unit, select, item {{${count}, plural, one {# item} other {# items}}} other {{${count}, plural, one {# character} other {# characters}}}}`

/** A schema's rules' phrases as ICU messages in English, for the catalog. */
export const SCHEMA_RULE_MESSAGES: WordMessages<SchemaRuleWords> = {
    range: '{low, number} to {high, number}',
    atLeast: 'at least {limit, number}',
    atMost: 'at most {limit, number}',
    moreThan: 'more than {limit, number}',
    lessThan: 'less than {limit, number}',
    exactly: `exactly ${COUNTED('count')}`,
    countRange: `{low, number} to ${COUNTED('high')}`,
    countAtLeast: `at least ${COUNTED('count')}`,
    countUpTo: `up to ${COUNTED('count')}`,
    matches: 'matches {pattern}',
}

/** The rules for a value, each in a few words: `at least 1`, `up to 64 characters`, `matches ^[a-z]`. */
export function constraints(schema: JsonSchema, words: SchemaRuleWords = SCHEMA_RULE_WORDS): string[] {
    const out: string[] = []
    const { minimum: low, maximum: high, exclusiveMinimum: lowOpen, exclusiveMaximum: highOpen } = schema
    if (low !== undefined && high !== undefined) out.push(words.range(low, high))
    else if (low !== undefined) out.push(words.atLeast(low))
    else if (high !== undefined) out.push(words.atMost(high))
    if (lowOpen !== undefined) out.push(words.moreThan(lowOpen))
    if (highOpen !== undefined) out.push(words.lessThan(highOpen))
    const count = (low: number | undefined, high: number | undefined, unit: SchemaUnit) => {
        if (low !== undefined && high !== undefined) out.push(low === high ? words.exactly(low, unit) : words.countRange(low, high, unit))
        else if (low !== undefined) out.push(words.countAtLeast(low, unit))
        else if (high !== undefined) out.push(words.countUpTo(high, unit))
    }
    count(schema.minLength, schema.maxLength, 'character')
    count(schema.minItems, schema.maxItems, 'item')
    if (schema.pattern !== undefined) out.push(words.matches(schema.pattern))
    if (schema.additionalProperties === false) out.push(words.closed)
    return out
}

/** The schema with the fields that a row shows when it opens: that of an object, or that of an array's items. */
export function childSchema(schema: JsonSchema, root: JsonSchema): JsonSchema | undefined {
    const resolved = resolve(schema, root)
    if (resolved.properties !== undefined) return resolved
    if (resolved.items !== undefined) {
        const items = resolve(resolved.items, root)
        if (items.properties !== undefined) return items
    }
    return undefined
}

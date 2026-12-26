import type { ChartSpec } from './kinds'

/** Whether a value is a list or a record written as a literal, whose entries say what it holds. */
function isPlain(value: unknown): value is Record<string, unknown> {
    if (typeof value !== 'object' || value === null) return false
    if (Array.isArray(value)) return true
    const prototype = Object.getPrototypeOf(value)
    return prototype === Object.prototype || prototype === null
}

/** Whether two values are the same, or lists or records of the same entries at any depth, such as `steps` or `fieldNames` written inline. */
function sameField(a: unknown, b: unknown): boolean {
    if (Object.is(a, b)) return true
    if (!isPlain(a) || !isPlain(b) || Array.isArray(a) !== Array.isArray(b)) return false
    const keys = Object.keys(a)
    return keys.length === Object.keys(b).length && keys.every((key) => Object.hasOwn(b, key) && sameField(a[key], b[key]))
}

/**
 * Whether two specs hold the same value in every field. It compares the rows by identity. It compares a field that
 * holds a list or a record (`y`, `fieldNames`, `colors`, `steps`) by its entries at any depth. Thus such a field
 * written inline does not build the chart again on every render.
 */
export function sameSpec(a: ChartSpec, b: ChartSpec): boolean {
    const keys = Object.keys(a) as (keyof ChartSpec)[]
    return (
        keys.length === Object.keys(b).length &&
        keys.every((key) => (key === 'rows' ? Object.is(a[key], b[key]) : sameField(a[key], b[key])))
    )
}

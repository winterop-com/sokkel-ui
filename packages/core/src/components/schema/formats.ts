/**
 * The string formats that an app adds to the schema checks, in addition to the standard formats.
 * This module needs no schema checker, so an app can register its formats at the start without a
 * download of ajv.
 */

/** How a format checks a string: a pattern, a test, or `true` to accept any string under that name. */
export type SchemaFormatTest = RegExp | ((value: string) => boolean) | true

/**
 * A format: only its check, or its check and `say`. `say` is the phrase that an issue shows in
 * place of the format's name, such as `Expected a duration such as 30s or 5m`.
 */
export type SchemaFormat = SchemaFormatTest | { test: SchemaFormatTest; say?: string }

/** Formats by name, as in the `format` keyword of a schema. */
export type SchemaFormats = Readonly<Record<string, SchemaFormat>>

let registered: Record<string, SchemaFormat> = {}
let version = 0

/**
 * Adds formats to every schema check, in `SchemaForm` and in `CodeEditor`. A name that already
 * exists replaces the earlier format, also a standard one. The next check compiles the schemas
 * again. A format that is not registered has no check and gives no issue.
 */
export function registerSchemaFormats(formats: SchemaFormats): void {
    registered = { ...registered, ...formats }
    version += 1
}

/** The check of a format, without its phrase. */
export function formatTest(format: SchemaFormat): SchemaFormatTest {
    return typeof format === 'object' && !(format instanceof RegExp) ? format.test : format
}

/** The phrase that an issue shows for a registered format, if the format has one. */
export function formatPhrase(name: string): string | undefined {
    const format = registered[name] as SchemaFormat | undefined
    return typeof format === 'object' && !(format instanceof RegExp) ? format.say : undefined
}

/** The registered formats, and a count that changes each time they change. */
export function schemaFormats(): { formats: SchemaFormats; version: number } {
    return { formats: registered, version }
}

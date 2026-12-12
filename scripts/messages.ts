/**
 * Write each package's English catalog, packages/<package>/messages/en.json: every word a part says,
 * by message id, as an ICU MessageFormat string. A part's words are its `<NAME>_WORDS`, found through
 * its `<NAME>_PART` (`lib/words`): a plain word is written as it is, quoted where ICU would read it
 * otherwise, and a phrase taking arguments is its English message in `<NAME>_MESSAGES`. A phrase whose
 * message is null formats rather than says and is left out. Ids are sorted, so a part's words stand together.
 *
 * A package's translations sit beside it, one catalog per locale (`messages/nb.json`), each with the
 * English it was made from (`messages/nb.from.json`, by id). `--check` holds each to the English: it
 * fails an id the English does not have, an English id it lacks, a message that does not parse, a
 * message taking other arguments than the English, and a message whose English changed since it was
 * translated, so a word added or reworded in English is translated in the same change.
 *
 *   bun scripts/messages.ts                     write the catalogs
 *   bun scripts/messages.ts --check             fail when a catalog is not what the parts make, or a
 *                                               translation does not fit its English
 *   bun scripts/messages.ts --stamp nb [id...]  record that the nb messages `id...` were translated from
 *                                               the English as it is now; with no ids, those with no
 *                                               record yet
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'

import { partMessageIds } from '../packages/core/src/lib/catalog'
import { compileMessage, messageArguments } from '../packages/core/src/lib/message-format'
import type { WordsPart } from '../packages/core/src/lib/words'

import { PACKAGES, type PackageDir } from './components-index'

const ROOT = join(import.meta.dirname, '..')

/** A part found in a package: its words, the module it is in and its English messages. */
export interface FoundPart {
    name: string
    file: string
    part: WordsPart<object>
    messages: Record<string, string | null> | undefined
}

function sources(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
        const path = join(dir, name)
        if (statSync(path).isDirectory()) return sources(path)
        return /\.tsx?$/.test(name) && !/\.(test|stories)\.tsx?$/.test(name) ? [path] : []
    })
}

/** Every part of a package, by the `<NAME>_PART` its modules export. */
export async function partsOf(pkg: PackageDir): Promise<FoundPart[]> {
    const found: FoundPart[] = []
    for (const file of sources(join(ROOT, 'packages', pkg, 'src'))) {
        const text = readFileSync(file, 'utf8')
        const names = [...text.matchAll(/^export const ([A-Z][A-Z0-9_]*)_PART\b/gm)].map((match) => match[1] as string)
        if (names.length === 0) continue
        const module = (await import(file)) as Record<string, unknown>
        for (const name of names) {
            found.push({
                name,
                file: relative(ROOT, file),
                part: module[`${name}_PART`] as WordsPart<object>,
                messages: module[`${name}_MESSAGES`] as Record<string, string | null> | undefined,
            })
        }
    }
    return found.sort((a, b) => a.part.id.localeCompare(b.part.id))
}

/** Plain text as an ICU message that reads back as the same text. */
export function quoted(text: string): string {
    return text.replace(/'(?=['{}]|$)/g, "''").replace(/[{}]+/g, (braces) => `'${braces}'`)
}

/** A package's English catalog, by message id; throws on a phrase with no English message. */
export function catalogOf(parts: readonly FoundPart[]): Record<string, string> {
    const catalog: Record<string, string> = {}
    for (const { name, part, messages } of parts) {
        for (const [id, value] of partMessageIds(part)) {
            if (id in catalog) throw new Error(`${id} is held by two parts`)
            if (typeof value === 'string') catalog[id] = quoted(value)
            else if (typeof value === 'function') {
                const key = id.slice(part.id.length + 1)
                const message = messages?.[key]
                if (message === undefined) throw new Error(`${name}_MESSAGES has no message for ${key}, a phrase of ${name}_WORDS`)
                if (message !== null) catalog[id] = message
            }
        }
    }
    return Object.fromEntries(Object.entries(catalog).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
}

export const catalogPath = (pkg: PackageDir) => join(ROOT, 'packages', pkg, 'messages', 'en.json')

/** A translation's file name: a locale's BCP 47 tag, such as `nb.json` or `pt-BR.json`. */
const TRANSLATION = /^(?!en\.json$)[a-z]{2,3}(-[A-Z][A-Za-z0-9]+)?\.json$/

/** Where the English a translation was made from is kept: `nb.json` beside `nb.from.json`. */
const fromPath = (dir: string, name: string) => join(dir, name.replace(/\.json$/, '.from.json'))

function readCatalog(path: string): Record<string, unknown> {
    return existsSync(path) ? (JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>) : {}
}

/** A catalog as the files keep it: ids in the English's order, four spaces, a final newline. */
function catalogText(catalog: Readonly<Record<string, unknown>>, english: Readonly<Record<string, string>>): string {
    const ordered = Object.fromEntries(
        Object.keys(english)
            .filter((id) => id in catalog)
            .map((id) => [id, catalog[id]]),
    )
    return `${JSON.stringify(ordered, null, 4)}\n`
}

/** The argument names a message takes, sorted. */
function argumentsOf(message: string): string {
    return [...new Set(messageArguments(message))].sort().join(', ')
}

/**
 * What is wrong with the translations of a package whose English catalog is `english`: `failures`,
 * which `--check` fails, and `missing`, ids a translation lacks, which fall back to English.
 */
export function checkTranslations(pkg: PackageDir, english: Readonly<Record<string, string>>): string[] {
    const dir = join(ROOT, 'packages', pkg, 'messages')
    const failures: string[] = []
    if (!existsSync(dir)) return failures
    for (const name of readdirSync(dir)
        .filter((each) => TRANSLATION.test(each))
        .sort()) {
        const path = relative(ROOT, join(dir, name))
        const translated = readCatalog(join(dir, name))
        const from = readCatalog(fromPath(dir, name))
        for (const [id, message] of Object.entries(translated)) {
            const source = english[id]
            if (source === undefined) {
                failures.push(`${path}: ${id} is not an English message id`)
                continue
            }
            if (typeof message !== 'string') {
                failures.push(`${path}: ${id} is not a string`)
                continue
            }
            try {
                compileMessage(message)
            } catch (error) {
                failures.push(`${path}: ${id} does not parse: ${(error as Error).message}`)
                continue
            }
            if (argumentsOf(message) !== argumentsOf(source)) {
                failures.push(`${path}: ${id} takes {${argumentsOf(message)}}, the English {${argumentsOf(source)}}`)
                continue
            }
            if (from[id] === undefined) failures.push(`${path}: ${id} has no record of the English it was made from`)
            else if (from[id] !== source) {
                failures.push(
                    `${path}: ${id} was translated from ${JSON.stringify(from[id])}, and the English is now ${JSON.stringify(source)}`,
                )
            }
        }
        for (const id of Object.keys(english)) {
            if (!(id in translated)) failures.push(`${path}: ${id} is not translated`)
        }
    }
    return failures
}

/**
 * Record that `locale`'s messages `ids` were translated from the English as it is now; with no ids,
 * every translated message with no record yet. A record already there changes only when its id is named.
 */
export function stamp(pkg: PackageDir, english: Readonly<Record<string, string>>, locale: string, ids: readonly string[]): string[] {
    const dir = join(ROOT, 'packages', pkg, 'messages')
    const name = `${locale}.json`
    if (!existsSync(join(dir, name))) return []
    const translated = readCatalog(join(dir, name))
    const path = fromPath(dir, name)
    const from = readCatalog(path)
    const stamped: string[] = []
    for (const id of Object.keys(translated)) {
        const source = english[id]
        if (source === undefined) continue
        if (ids.length > 0 ? ids.includes(id) : from[id] === undefined) {
            from[id] = source
            stamped.push(id)
        }
    }
    writeFileSync(path, catalogText(from, english))
    return stamped
}

if (import.meta.main) {
    const check = process.argv.includes('--check')
    const stampAt = process.argv.indexOf('--stamp')
    const stampLocale = stampAt === -1 ? undefined : process.argv[stampAt + 1]
    const stampIds = stampAt === -1 ? [] : process.argv.slice(stampAt + 2)
    if (stampAt !== -1 && (stampLocale === undefined || !TRANSLATION.test(`${stampLocale}.json`))) {
        console.error('Name a locale to stamp: bun scripts/messages.ts --stamp nb [id...]')
        process.exit(1)
    }
    const stale: string[] = []
    for (const pkg of PACKAGES) {
        const parts = await partsOf(pkg)
        const path = catalogPath(pkg)
        if (parts.length === 0) {
            if (existsSync(path)) stale.push(`${relative(ROOT, path)} is there, but ${pkg} has no words`)
            continue
        }
        const english = catalogOf(parts)
        if (stampLocale !== undefined) {
            const stamped = stamp(pkg, english, stampLocale, stampIds)
            if (stamped.length > 0) console.log(`Stamped ${stamped.length} in ${pkg}/messages/${stampLocale}.from.json`)
            continue
        }
        stale.push(...checkTranslations(pkg, english))
        const text = `${JSON.stringify(english, null, 4)}\n`
        const current = existsSync(path) ? readFileSync(path, 'utf8') : undefined
        if (current === text) continue
        if (check) stale.push(`${relative(ROOT, path)} is not what the parts make`)
        else {
            mkdirSync(dirname(path), { recursive: true })
            writeFileSync(path, text)
            console.log(`Wrote ${relative(ROOT, path)}`)
        }
    }
    if (stale.length > 0) {
        console.error(
            `${stale.join('\n')}\nRun \`bun run messages\` for an English catalog; translate a word by hand, then \`bun run messages --stamp <locale> <id>\`; and commit the result.`,
        )
        process.exit(1)
    }
    // A module the parts import can keep a timer alive; the catalogs are written, so stop here.
    process.exit(0)
}

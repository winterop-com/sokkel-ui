#!/usr/bin/env bun
/**
 * Write an English catalog, messages/en.json: every word a part says, by message id, as an ICU
 * MessageFormat string. A part's words are its `<NAME>_WORDS`, found through its `<NAME>_PART`
 * (`lib/words`): a plain word is written as it is, quoted where ICU would read it otherwise, and a
 * phrase taking arguments is its English message in `<NAME>_MESSAGES`. A phrase whose message is null
 * formats rather than says and is left out. A word a part takes unchanged from a part it names in
 * `from` stays under that part's id, so it is left out too. Ids are sorted, so a part's words stand
 * together.
 *
 * The translations sit beside the English, one catalog per locale (`messages/nb.json`), each with the
 * English it was made from (`messages/nb.from.json`, by id). `--check` holds each to the English: it
 * fails an id the English does not have, an English id it lacks, a message that does not parse, a
 * message taking other arguments than the English, a `plural` or `selectordinal` branch the locale
 * never chooses (`few` in Norwegian: a branch is `other`, `=N` or one of the locale's
 * `Intl.PluralRules` categories, and the English is held to English's), and a message whose English
 * changed since it was translated, so a word added or reworded in English is translated in the same
 * change.
 *
 * A machine-drafted translation counts as unverified until a person who speaks the language checks
 * it. `--verify nb [id...]` records that check in `messages/nb.verified.json`: by id, the English and
 * the translation as they were when verified (`{ "from": ..., "text": ... }`). An entry counts only
 * while both still match, as Weblate and Crowdin drop an approval when either side changes; `--check`
 * warns of one that no longer does, a stale verification, without failing. `--status` gives, per
 * locale, how many ids are translated, stale (their English changed since they were stamped) and
 * verified.
 *
 *   sokkel-messages [--parts <glob>]... [--out <dir>]                  write the English catalog
 *   sokkel-messages [--parts <glob>]... [--out <dir>] --check          fail when the catalog is not what
 *                                                                      the parts make, or a translation
 *                                                                      does not fit its English
 *   sokkel-messages [--parts <glob>]... [--out <dir>] --stamp nb [id...]
 *                                                                      record that the nb messages `id...`
 *                                                                      were translated from the English
 *                                                                      as it is now; with no ids, those
 *                                                                      with no record yet
 *   sokkel-messages [--parts <glob>]... [--out <dir>] --verify nb [id...]
 *                                                                      record that a speaker checked the
 *                                                                      nb messages `id...` against the
 *                                                                      English as both are now; with no
 *                                                                      ids, every translated message
 *   sokkel-messages [--parts <glob>]... [--out <dir>] --status         count each locale's translated,
 *                                                                      stale and verified messages
 *
 * `--parts` defaults to every .ts and .tsx module under src, and `--out` to messages, both from the
 * working directory. Test and story modules are skipped, and so is anything under node_modules. Each module
 * that exports a `<NAME>_PART` is imported, so it runs with bun, which reads TypeScript and the
 * project's tsconfig paths. The library's own `bun run messages` runs this over each of its packages.
 */
import { existsSync, globSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'

import { partMessageIds } from '../src/lib/catalog'
import { compileMessage, messageArguments, messageBranches } from '../src/lib/message-format'
import type { WordsPart } from '../src/lib/words'

/** A part found in a module: its words, the module it is in and its English messages. */
export interface FoundPart {
    name: string
    file: string
    part: WordsPart<object>
    messages: Record<string, string | null> | undefined
}

const SKIPPED = /\.(test|stories)\.tsx?$/

/** The modules a part may be in: TypeScript files the globs match, from `cwd`, leaving out tests, stories and node_modules. */
export function modulesMatching(globs: readonly string[], cwd: string): string[] {
    const files = globSync([...globs], { cwd }).map((file) => resolve(cwd, file))
    return [...new Set(files)].filter((file) => /\.tsx?$/.test(file) && !SKIPPED.test(file) && !/[\\/]node_modules[\\/]/.test(file)).sort()
}

/** Every part in `files`, by the `<NAME>_PART` they export; `root` is what each file is named relative to. */
export async function partsIn(files: readonly string[], root: string): Promise<FoundPart[]> {
    const found: FoundPart[] = []
    for (const file of files) {
        const text = readFileSync(file, 'utf8')
        const names = [...text.matchAll(/^export const ([A-Z][A-Z0-9_]*)_PART\b/gm)].map((match) => match[1] as string)
        if (names.length === 0) continue
        const module = (await import(file)) as Record<string, unknown>
        for (const name of names) {
            found.push({
                name,
                file: relative(root, file),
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

/** The English catalog of `parts`, by message id; throws on a phrase with no English message. */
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

/** A translation's file name: a locale's BCP 47 tag, such as `nb.json` or `pt-BR.json`. */
const TRANSLATION = /^(?!en\.json$)[a-z]{2,3}(-[A-Z][A-Za-z0-9]+)?\.json$/

/** Where the English a translation was made from is kept: `nb.json` beside `nb.from.json`. */
const fromPath = (dir: string, name: string) => join(dir, name.replace(/\.json$/, '.from.json'))

/** Where the record of verified translations is kept: `nb.json` beside `nb.verified.json`. */
const verifiedPath = (dir: string, name: string) => join(dir, name.replace(/\.json$/, '.verified.json'))

/** What a speaker checked: the English and the translation as they were then. */
export interface VerifiedEntry {
    from: string
    text: string
}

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
 * The branches of a message's `plural` and `selectordinal` arguments that `locale` can never choose: a
 * name other than `other`, `=N` or one of the locale's plural categories (`Intl.PluralRules`), such as
 * `few` in Norwegian. Nothing for a locale `Intl` does not know.
 */
export function unreachableBranches(message: string, locale: string): string[] {
    if (Intl.PluralRules.supportedLocalesOf(locale).length === 0) return []
    const problems: string[] = []
    for (const { arg, type, keys } of messageBranches(message)) {
        const categories = new Intl.PluralRules(locale, { type: type === 'plural' ? 'cardinal' : 'ordinal' }).resolvedOptions()
            .pluralCategories as readonly string[]
        const never = keys.filter((key) => key !== 'other' && !/^=\d+(\.\d+)?$/.test(key) && !categories.includes(key))
        if (never.length > 0) {
            const list = never.map((key) => `"${key}"`).join(', ')
            const kind = type === 'plural' ? 'plural' : 'ordinal'
            problems.push(
                `{${arg}, ${type}} has ${list}, which ${locale} never chooses: its ${kind} categories are ${categories.join(', ')}, beside =N`,
            )
        }
    }
    return problems
}

/** What is wrong with the translations in `dir` against the English catalog `english`; `root` is what paths are named relative to. */
export function checkTranslations(dir: string, english: Readonly<Record<string, string>>, root: string): string[] {
    const failures: string[] = []
    if (!existsSync(dir)) return failures
    const englishPath = relative(root, join(dir, 'en.json'))
    for (const [id, message] of Object.entries(english)) {
        try {
            for (const problem of unreachableBranches(message, 'en')) failures.push(`${englishPath}: ${id}: ${problem}`)
        } catch (error) {
            failures.push(`${englishPath}: ${id} does not parse: ${(error as Error).message}`)
        }
    }
    for (const name of readdirSync(dir)
        .filter((each) => TRANSLATION.test(each))
        .sort()) {
        const path = relative(root, join(dir, name))
        const locale = name.replace(/\.json$/, '')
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
            const unreachable = unreachableBranches(message, locale)
            if (unreachable.length > 0) {
                failures.push(...unreachable.map((problem) => `${path}: ${id}: ${problem}`))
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
 * Record that `locale`'s messages `ids` in `dir` were translated from the English as it is now; with
 * no ids, every translated message with no record yet. A record already there changes only when its
 * id is named. Gives the ids stamped.
 */
export function stamp(dir: string, english: Readonly<Record<string, string>>, locale: string, ids: readonly string[]): string[] {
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

/** The translation catalogs in `dir`, by file name (`nb.json`), sorted. */
const translationsIn = (dir: string) =>
    existsSync(dir)
        ? readdirSync(dir)
              .filter((each) => TRANSLATION.test(each))
              .sort()
        : []

/**
 * Record that a person who speaks `locale` checked its messages `ids` in `dir` against the English, as
 * both are now; with no ids, every translated message. Gives the ids verified; writes nothing when
 * none is.
 */
export function verify(dir: string, english: Readonly<Record<string, string>>, locale: string, ids: readonly string[]): string[] {
    const name = `${locale}.json`
    if (!existsSync(join(dir, name))) return []
    const translated = readCatalog(join(dir, name))
    const path = verifiedPath(dir, name)
    const verified = readCatalog(path)
    const done: string[] = []
    for (const [id, text] of Object.entries(translated)) {
        const source = english[id]
        if (source === undefined || typeof text !== 'string') continue
        if (ids.length === 0 || ids.includes(id)) {
            verified[id] = { from: source, text } satisfies VerifiedEntry
            done.push(id)
        }
    }
    if (done.length > 0) writeFileSync(path, catalogText(verified, english))
    return done
}

/** Whether a recorded verification still holds: its English and its translation are both as they were. */
const holds = (entry: unknown, source: string | undefined, text: unknown): boolean =>
    typeof entry === 'object' &&
    entry !== null &&
    source !== undefined &&
    (entry as VerifiedEntry).from === source &&
    (entry as VerifiedEntry).text === text

/** The verifications in `dir` that no longer hold, said for a person; `root` is what paths are named relative to. */
export function staleVerifications(dir: string, english: Readonly<Record<string, string>>, root: string): string[] {
    const stale: string[] = []
    for (const name of translationsIn(dir)) {
        const path = relative(root, verifiedPath(dir, name))
        const translated = readCatalog(join(dir, name))
        for (const [id, entry] of Object.entries(readCatalog(verifiedPath(dir, name)))) {
            const source = english[id]
            const text = translated[id]
            if (holds(entry, source, text)) continue
            const { from, text: was } = (typeof entry === 'object' && entry !== null ? entry : {}) as Partial<VerifiedEntry>
            if (source === undefined) stale.push(`${path}: ${id} is not an English message id`)
            else if (typeof text !== 'string') stale.push(`${path}: ${id} is no longer translated`)
            else if (from !== source)
                stale.push(`${path}: ${id} was verified against ${JSON.stringify(from)}, and the English is now ${JSON.stringify(source)}`)
            else stale.push(`${path}: ${id} was verified as ${JSON.stringify(was)}, and the translation is now ${JSON.stringify(text)}`)
        }
    }
    return stale
}

/** How far one locale's catalog has come: ids translated, stale (English changed since stamped) and verified, of the English's. */
export interface TranslationStatus {
    locale: string
    english: number
    translated: number
    stale: number
    verified: number
}

/** Each translation in `dir`, counted against the English catalog `english`. */
export function translationStatus(dir: string, english: Readonly<Record<string, string>>): TranslationStatus[] {
    return translationsIn(dir).map((name) => {
        const translated = readCatalog(join(dir, name))
        const from = readCatalog(fromPath(dir, name))
        const verified = readCatalog(verifiedPath(dir, name))
        const ids = Object.keys(translated).filter((id) => english[id] !== undefined && typeof translated[id] === 'string')
        return {
            locale: name.replace(/\.json$/, ''),
            english: Object.keys(english).length,
            translated: ids.length,
            stale: ids.filter((id) => from[id] !== undefined && from[id] !== english[id]).length,
            verified: ids.filter((id) => holds(verified[id], english[id], translated[id])).length,
        }
    })
}

/**
 * What a run does: write the English (the default), check it and the translations, count each
 * locale's progress, stamp a locale or record a speaker's check of one.
 */
export type MessagesMode =
    | { check?: undefined }
    | { check: true }
    | { status: true }
    | { stamp: { locale: string; ids: readonly string[] } }
    | { verify: { locale: string; ids: readonly string[] } }

/**
 * Write, check or stamp the catalogs in `dir` for `parts`, logging what it writes; gives what `--check`
 * fails. `root` is what paths are named relative to.
 */
export function runCatalogs(parts: readonly FoundPart[], dir: string, mode: MessagesMode, root: string): string[] {
    const path = join(dir, 'en.json')
    if (parts.length === 0) return existsSync(path) ? [`${relative(root, path)} is there, but no part has words`] : []
    const english = catalogOf(parts)
    if ('stamp' in mode) {
        const stamped = stamp(dir, english, mode.stamp.locale, mode.stamp.ids)
        if (stamped.length > 0) console.log(`Stamped ${stamped.length} in ${relative(root, fromPath(dir, `${mode.stamp.locale}.json`))}`)
        return []
    }
    if ('verify' in mode) {
        const verified = verify(dir, english, mode.verify.locale, mode.verify.ids)
        if (verified.length > 0) {
            console.log(`Verified ${verified.length} in ${relative(root, verifiedPath(dir, `${mode.verify.locale}.json`))}`)
        }
        return []
    }
    if ('status' in mode) {
        for (const each of translationStatus(dir, english)) {
            console.log(
                `${relative(root, join(dir, `${each.locale}.json`))}: ${each.translated} of ${each.english} translated, ${each.stale} stale, ${each.verified} verified`,
            )
        }
        return []
    }
    for (const stale of staleVerifications(dir, english, root)) console.warn(`Stale verification: ${stale}`)
    const problems = checkTranslations(dir, english, root)
    const text = `${JSON.stringify(english, null, 4)}\n`
    const current = existsSync(path) ? readFileSync(path, 'utf8') : undefined
    if (current === text) return problems
    if ('check' in mode && mode.check) problems.push(`${relative(root, path)} is not what the parts make`)
    else {
        mkdirSync(dir, { recursive: true })
        writeFileSync(path, text)
        console.log(`Wrote ${relative(root, path)}`)
    }
    return problems
}

/** Whether `locale` names a translation catalog: a BCP 47 tag other than `en`. */
export const isLocale = (locale: string | undefined): locale is string => locale !== undefined && TRANSLATION.test(`${locale}.json`)

/**
 * The mode the flags in `args` name (`--check`, `--status`, `--stamp <locale> [id...]` or
 * `--verify <locale> [id...]`, at most one), or what is wrong with them; `command` is how the
 * messages say to run it.
 */
export function readMode(args: readonly string[], command: string): MessagesMode | string {
    const modes: MessagesMode[] = []
    for (let index = 0; index < args.length; index++) {
        const arg = args[index] as string
        if (arg === '--check') modes.push({ check: true })
        else if (arg === '--status') modes.push({ status: true })
        else if (arg === '--stamp' || arg === '--verify') {
            const locale = args[index + 1]
            if (!isLocale(locale)) return `Name a locale to ${arg.slice(2)}: ${command} ${arg} nb [id...]`
            index++
            const ids: string[] = []
            while (index + 1 < args.length && !(args[index + 1] as string).startsWith('--')) ids.push(args[++index] as string)
            modes.push(arg === '--stamp' ? { stamp: { locale, ids } } : { verify: { locale, ids } })
        } else return `Unknown argument ${arg}`
    }
    if (modes.length > 1) return 'Give one of --check, --status, --stamp and --verify'
    return modes[0] ?? {}
}

const USAGE = `Usage: sokkel-messages [--parts <glob>]... [--out <dir>] [--check | --status | --stamp <locale> [id...] | --verify <locale> [id...]]

  --parts <glob>   modules to find <NAME>_PART in (repeatable; default src/**/*.{ts,tsx})
  --out <dir>      where messages/en.json and the translations are (default messages)
  --check          fail when en.json is not what the parts make, or a translation does not fit its English
                   (another argument, a message that does not parse, a plural branch the locale never
                   chooses, or English changed since it was stamped); warn of a stale verification
  --status         count each locale's messages: translated, stale (English changed since stamped)
                   and verified
  --stamp <locale> [id...]
                   record the English the locale's messages were translated from: the ids named, or
                   with none, those with no record yet
  --verify <locale> [id...]
                   record that a person who speaks the locale checked its messages, against the
                   English and the translation as they are now: the ids named, or with none, every
                   translated message`

async function main(args: readonly string[]): Promise<number> {
    const globs: string[] = []
    let out = 'messages'
    const rest: string[] = []
    for (let index = 0; index < args.length; index++) {
        const arg = args[index] as string
        const next = args[index + 1]
        if (arg === '--help' || arg === '-h') {
            console.log(USAGE)
            return 0
        } else if (arg === '--parts' || arg === '--out') {
            if (next === undefined || next.startsWith('--')) {
                console.error(`${arg} takes a value\n\n${USAGE}`)
                return 1
            }
            if (arg === '--parts') globs.push(next)
            else out = next
            index++
        } else rest.push(arg)
    }
    const mode = readMode(rest, 'sokkel-messages')
    if (typeof mode === 'string') {
        console.error(`${mode}\n\n${USAGE}`)
        return 1
    }
    const cwd = process.cwd()
    const patterns = globs.length > 0 ? globs : ['src/**/*.{ts,tsx}']
    const parts = await partsIn(modulesMatching(patterns, cwd), cwd)
    if (parts.length === 0) {
        console.error(`No module exports a <NAME>_PART in ${patterns.join(', ')}`)
        return 1
    }
    const problems = runCatalogs(parts, resolve(cwd, out), mode, cwd)
    if (problems.length > 0) {
        console.error(
            `${problems.join('\n')}\nRun sokkel-messages for the English catalog; translate a word by hand, then sokkel-messages --stamp <locale> <id>; and commit the result.`,
        )
        return 1
    }
    return 0
}

if (import.meta.main) {
    // A module the parts import can keep a timer alive; the catalogs are written, so stop here.
    process.exit(await main(process.argv.slice(2)))
}

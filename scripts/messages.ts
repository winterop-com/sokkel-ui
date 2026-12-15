/**
 * Write each package's English catalog, packages/<package>/messages/en.json, and hold its
 * translations to it: the core's `sokkel-messages` (packages/core/bin/sokkel-messages.ts), the tool an
 * app runs over its own words, run over every package's src with its catalogs in its messages/.
 *
 *   bun scripts/messages.ts                     write the catalogs
 *   bun scripts/messages.ts --check             fail when a catalog is not what the parts make, or a
 *                                               translation does not fit its English, such as a plural
 *                                               branch its locale never chooses
 *   bun scripts/messages.ts --stamp nb [id...]  record that the nb messages `id...` were translated from
 *                                               the English as it is now; with no ids, those with no
 *                                               record yet
 *   bun scripts/messages.ts --verify nb [id...] record that a person who speaks nb checked the messages
 *                                               `id...` against the English as both are now; with no
 *                                               ids, every translated message
 *   bun scripts/messages.ts --status            count each package's translated, stale and verified
 *                                               messages, per locale
 */
import { readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

import { partsIn, readMode, runCatalogs, type FoundPart } from '../packages/core/bin/sokkel-messages'

import { PACKAGES, type PackageDir } from './components-index'

export { catalogOf, quoted, type FoundPart } from '../packages/core/bin/sokkel-messages'

const ROOT = join(import.meta.dirname, '..')

function sources(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
        const path = join(dir, name)
        if (statSync(path).isDirectory()) return sources(path)
        return /\.tsx?$/.test(name) && !/\.(test|stories)\.tsx?$/.test(name) ? [path] : []
    })
}

/** Every part of a package, by the `<NAME>_PART` its modules export. */
export const partsOf = (pkg: PackageDir): Promise<FoundPart[]> => partsIn(sources(join(ROOT, 'packages', pkg, 'src')), ROOT)

const messagesDir = (pkg: PackageDir) => join(ROOT, 'packages', pkg, 'messages')

export const catalogPath = (pkg: PackageDir) => join(messagesDir(pkg), 'en.json')

if (import.meta.main) {
    const mode = readMode(process.argv.slice(2), 'bun run messages')
    if (typeof mode === 'string') {
        console.error(mode)
        process.exit(1)
    }
    const stale: string[] = []
    for (const pkg of PACKAGES) stale.push(...runCatalogs(await partsOf(pkg), messagesDir(pkg), mode, ROOT))
    if (stale.length > 0) {
        console.error(
            `${stale.join('\n')}\nRun \`bun run messages\` for an English catalog; translate a word by hand, then \`bun run messages --stamp <locale> <id>\`; and commit the result.`,
        )
        process.exit(1)
    }
    // A module the parts import can keep a timer alive; the catalogs are written, so stop here.
    process.exit(0)
}

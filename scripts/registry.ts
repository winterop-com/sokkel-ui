/**
 * Write registry.json, the library in the shadcn registry schema, so agent tools that read a shadcn
 * registry find its parts: one item per component module (the rows of docs/components.md) and per
 * hook module, each naming the published package at the current version as its dependency and the
 * path to import it by. No item carries files: apps install the package and never copy from it.
 *
 *   bun scripts/registry.ts              write registry.json
 *   bun scripts/registry.ts --check      fail when registry.json is not what the sources make
 *   bun scripts/registry.ts --out <dir>  write the served registry to <dir>: registry.json and
 *                                        <name>.json for each item, as Pages serves them under r/
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'

import {
    collect,
    docBefore,
    type Entry,
    firstSentence,
    importPath,
    manifestOf,
    modulesOf,
    PACKAGES,
    type PackageDir,
} from './components-index'

const ROOT = join(import.meta.dirname, '..')
const OUT = join(ROOT, 'registry.json')
const HOMEPAGE = 'https://winterop-com.github.io/sokkel-ui/'
const README = 'https://github.com/winterop-com/sokkel-ui/blob/main/README.md'
export const REGISTRY_SCHEMA = 'https://ui.shadcn.com/schema/registry.json'
export const ITEM_SCHEMA = 'https://ui.shadcn.com/schema/registry-item.json'

/** One item in the shadcn registry-item schema, with no `files`: the code stays in the package. */
export interface RegistryItem {
    name: string
    type: 'registry:ui' | 'registry:component' | 'registry:hook'
    title: string
    description: string
    dependencies: string[]
    docs: string
    categories: string[]
    meta: {
        /** The published package the item is in. */
        package: string
        /** The path an app imports it by. */
        import: string
        /** The names the module exports, its main one first. */
        exports: string[]
        story?: string
    }
}

export interface Registry {
    $schema: string
    name: string
    homepage: string
    items: RegistryItem[]
}

/**
 * The item name of a module: its import path in kebab case, with `/` as `-`, an add-on's short name
 * first, and a folder or add-on dropped where the next part starts with it (`charts/Chart` is `chart`,
 * `media/MediaBar` is `media-bar`, `@winterop-com/sokkel-ui/hooks/use-copy` is `use-copy`).
 */
export function itemName(path: string): string {
    const parts = path
        .replace(/^@winterop-com\//, '')
        .replace(/^sokkel-ui\/(hooks\/)?/, '')
        .replace(/^sokkel-ui-/, '')
        .split('/')
        .map((part) =>
            part
                .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
                .replace(/([A-Z])([A-Z][a-z])/g, '$1-$2')
                .replace(/\./g, '-')
                .toLowerCase(),
        )
    const starts = (next: string, part: string) => next === part || next.startsWith(`${part}-`)
    return parts
        .filter((part, index) => {
            const next = parts[index + 1]
            return next === undefined || !(starts(next, part) || (part.endsWith('s') && starts(next, part.slice(0, -1))))
        })
        .join('-')
}

/** The hooks a module exports, in source order, each with its doc comment. */
export function exportedHooks(source: string): { name: string; doc?: string }[] {
    return [...source.matchAll(/^export (?:function|const) (use[A-Z][A-Za-z0-9]*)/gm)].map((match) => {
        const doc = docBefore(source, match.index)
        return doc === undefined ? { name: match[1] } : { name: match[1], doc }
    })
}

/** camelCase of a hook module's file name: `use-media-session` is `useMediaSession`. */
const camel = (name: string) => name.replace(/-([a-z0-9])/g, (_, letter: string) => letter.toUpperCase())

/** Every exported hook module in the packages (a module named `use-*`), as entries like the components'. */
export function collectHooks(): Omit<Entry, 'area'>[] {
    const entries: Omit<Entry, 'area'>[] = []
    for (const pkg of PACKAGES) {
        const manifest = manifestOf(pkg)
        for (const module of modulesOf(pkg)) {
            if (!basename(module).startsWith('use-') || module.endsWith('.shared')) continue
            const path = importPath(manifest.name, manifest.exports, module)
            if (path === undefined) continue
            const file = ['.ts', '.tsx']
                .map((ext) => join(ROOT, 'packages', pkg, 'src', module + ext))
                .find((candidate) => existsSync(candidate))
            if (file === undefined) continue
            const hooks = exportedHooks(readFileSync(file, 'utf8'))
            if (hooks.length === 0) continue
            const main = hooks.find((hook) => hook.name === camel(basename(module))) ?? hooks[0]
            entries.push({
                pkg: manifest.name,
                module: `${pkg}:${module}`,
                path,
                names: [main.name, ...hooks.filter((hook) => hook !== main).map((hook) => hook.name)],
                description: main.doc === undefined ? '' : firstSentence(main.doc),
            })
        }
    }
    return entries
}

/** The version every package carries; they are released together at one. */
export function version(): string {
    const versions = new Set(PACKAGES.map((pkg: PackageDir) => readManifestVersion(pkg)))
    if (versions.size !== 1) throw new Error(`the packages carry different versions: ${[...versions].join(', ')}`)
    return [...versions][0]
}

function readManifestVersion(pkg: PackageDir): string {
    return (JSON.parse(readFileSync(join(ROOT, 'packages', pkg, 'package.json'), 'utf8')) as { version: string }).version
}

const CORE = '@winterop-com/sokkel-ui'

/** A registry item for a module: the package it is in at `at`, and how to import it, never its code. */
export function toItem(entry: Omit<Entry, 'area'> & { area?: string }, type: RegistryItem['type'], at: string): RegistryItem {
    const [main] = entry.names
    const packages = entry.pkg === CORE ? [CORE] : [CORE, entry.pkg]
    const imports = entry.names.join(', ')
    const docs = [
        `Installs \`${packages.join('` and `')}\` from GitHub Packages (the app's \`.npmrc\` points \`@winterop-com\` at`,
        `https://npm.pkg.github.com); no source is copied. Import it from the package:`,
        '',
        '```ts',
        `import { ${imports} } from '${entry.path}'`,
        '```',
        '',
        `Styles, themes and optional peer dependencies: ${README}`,
    ]
    return {
        name: itemName(entry.path),
        type,
        title: main,
        description: entry.description === '' ? `${main}, from \`${entry.path}\`.` : entry.description,
        dependencies: packages.map((name) => `${name}@${at}`),
        docs: docs.join('\n'),
        categories: entry.area === undefined ? ['Hooks'] : [entry.area],
        meta: {
            package: entry.pkg,
            import: entry.path,
            exports: entry.names,
            ...(entry.story ? { story: entry.story } : {}),
        },
    }
}

/** The registry from the component and hook entries, items sorted by name; throws on a name two share. */
export function build(components: Entry[], hooks: Omit<Entry, 'area'>[], at: string): Registry {
    const items = [
        ...components.map((entry) =>
            toItem(entry, entry.module.startsWith('core:components/ui/') ? 'registry:ui' : 'registry:component', at),
        ),
        ...hooks.map((entry) => toItem(entry, 'registry:hook', at)),
    ].sort((a, b) => a.name.localeCompare(b.name))
    const seen = new Map<string, string>()
    for (const item of items) {
        const other = seen.get(item.name)
        if (other !== undefined) throw new Error(`${other} and ${item.meta.import} are both the item ${item.name}`)
        seen.set(item.name, item.meta.import)
    }
    return { $schema: REGISTRY_SCHEMA, name: 'sokkel-ui', homepage: HOMEPAGE, items }
}

/** JSON as the repository's formatter writes it: four spaces, a closing newline. */
export const json = (value: unknown) => `${JSON.stringify(value, null, 4)}\n`

if (import.meta.main) {
    const registry = build(collect(), collectHooks(), version())
    const text = json(registry)
    const out = process.argv.indexOf('--out')
    if (out >= 0) {
        const dir = process.argv[out + 1]
        if (dir === undefined) throw new Error('--out takes a folder')
        mkdirSync(dir, { recursive: true })
        writeFileSync(join(dir, 'registry.json'), text)
        for (const item of registry.items) writeFileSync(join(dir, `${item.name}.json`), json({ $schema: ITEM_SCHEMA, ...item }))
        console.log(`wrote ${dir}: registry.json and ${registry.items.length} items`)
    } else if (process.argv.includes('--check')) {
        if (!existsSync(OUT) || readFileSync(OUT, 'utf8') !== text) {
            console.error('registry.json is not what the packages and stories make: run bun run registry')
            process.exit(1)
        }
        console.log(`registry.json matches the packages: ${registry.items.length} items`)
    } else {
        writeFileSync(OUT, text)
        console.log(`wrote registry.json: ${registry.items.length} items`)
    }
}

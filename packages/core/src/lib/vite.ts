/// <reference types="node" />
/**
 * A Vite plugin that gives an app the stylesheet of only the parts that it imports. The app imports the
 * core's `styles.css` from its stylesheet or its code. The plugin replaces it with `styles-base.css`
 * and the list of sources, `sources/<module>.css`, of every library module that the app's code imports.
 * It removes the `styles.css` of the add-ons, and their lists replace them.
 *
 * The plugin reads the app's code from the root of Vite, and from every file that a relative import
 * there reaches. It also reads every imported package that depends on the library.
 *
 *   // vite.config.ts
 *   import tailwindcss from '@tailwindcss/vite'
 *   import { sokkelStyles } from '@winterop-com/sokkel-ui/vite'
 *   export default { plugins: [sokkelStyles(), tailwindcss()] }
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs'
import { dirname, isAbsolute, join, resolve } from 'node:path'

import type { Plugin, ResolvedConfig } from 'vite'

export interface SokkelStylesOptions {
    /** The folders with the code of the app. The default is the root of Vite. A relative path starts at the root. */
    dirs?: readonly string[]
}

const CORE = '@winterop-com/sokkel-ui'
/** A module of the library as an app imports it: the package and its path in the package's `exports`. */
const IMPORT = /['"](@winterop-com\/sokkel-ui(?:-[a-z0-9]+)?)\/([\w./-]+?)['"]/g
/** A relative import or re-export, static or dynamic. */
const RELATIVE = /(?:\bfrom\s*|\bimport\s*\(?\s*)['"](\.{1,2}\/[^'"?]+)['"]/g
/** A bare import: a package, or a module in one. */
const BARE = /(?:\bfrom\s*|\bimport\s*\(?\s*)['"]((?:@[\w-][\w.-]*\/)?\w[\w.-]*)(?:\/[^'"]*)?['"]/g
/** The core's stylesheet and the add-ons', as a stylesheet imports them. */
const STYLES_IMPORT = /^[ \t]*@import\s+['"](@winterop-com\/sokkel-ui(?:-[a-z0-9]+)?)\/styles\.css['"][^;\n]*;?[ \t]*\r?\n?/gm
const CODE = /\.(?:[cm]?[jt]sx?|vue|svelte|astro|mdx)$/
const NOT_CODE = /\.(?:test|spec|stories|d)\.[cm]?[jt]sx?$/
/** The folders left out of an app's own code: installed packages, built output and reports. */
const OUTPUT = new Set(['node_modules', 'dist', 'build', 'coverage', 'storybook-static'])
/** The folders left out of an installed package, whose built output is its code. */
const INSTALLED = new Set(['node_modules'])

/** A path with forward slashes, as a stylesheet's import takes it on every system. */
const slashed = (path: string) => path.replaceAll('\\', '/')

const isLibrary = (name: string) => name === CORE || name.startsWith(`${CORE}-`)

/** Every file of code under `dir`, leaving out hidden folders, the folders `left` names and the paths in `skip`. */
function codeUnder(dir: string, left: ReadonlySet<string>, skip: ReadonlySet<string>): string[] {
    if (!existsSync(dir)) return []
    return readdirSync(dir).flatMap((name) => {
        const path = join(dir, name)
        if (name.startsWith('.') || left.has(name) || skip.has(path)) return []
        if (statSync(path).isDirectory()) return codeUnder(path, left, skip)
        return CODE.test(name) && !NOT_CODE.test(name) ? [path] : []
    })
}

/** The file a relative import names, trying the extensions and the folder's index a bundler would. */
function sourceOf(from: string, spec: string): string | undefined {
    const base = resolve(dirname(from), spec)
    const tried = [base, ...['.ts', '.tsx', '.js', '.jsx', '.mjs', '/index.ts', '/index.tsx', '/index.js'].map((ext) => base + ext)]
    return tried.find((path) => CODE.test(path) && existsSync(path) && statSync(path).isFile())
}

/** The folder of the installed package `name` as seen from `from`, looking up through each `node_modules`. */
function packageDir(from: string, name: string): string | undefined {
    for (let dir = dirname(from); ; dir = dirname(dir)) {
        const found = join(dir, 'node_modules', name)
        if (existsSync(join(found, 'package.json'))) return realpathSync(found)
        if (dirname(dir) === dir) return undefined
    }
}

/** Whether the package at `dir` depends on the library, so it draws parts of it as the app does. */
function drawsTheLibrary(dir: string): boolean {
    try {
        const manifest = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as Record<string, Record<string, string> | undefined>
        return ['dependencies', 'peerDependencies', 'devDependencies'].some((field) => Object.keys(manifest[field] ?? {}).some(isLibrary))
    } catch {
        return false
    }
}

/**
 * The library modules that the code in `dirs` imports, as `<package>/<module>`, in sorted order. The
 * function reads every file there, and every file that their relative imports reach. It also reads
 * every imported package that itself depends on the library, such as an app's own shared package. It
 * ignores a file that it cannot read.
 */
export function importedModules(dirs: readonly string[], skip: ReadonlySet<string> = new Set()): string[] {
    const queue = dirs.flatMap((dir) => codeUnder(dir, OUTPUT, skip))
    const seen = new Set(queue)
    const packages = new Set<string>()
    const found = new Set<string>()
    const add = (file: string) => {
        if (seen.has(file)) return
        seen.add(file)
        queue.push(file)
    }
    while (queue.length > 0) {
        const file = queue.pop() as string
        let text: string
        try {
            text = readFileSync(file, 'utf8')
        } catch {
            continue
        }
        for (const [, pkg, module] of text.matchAll(IMPORT)) if (!/\.(?:css|json|js)$/.test(module)) found.add(`${pkg}/${module}`)
        for (const [, spec] of text.matchAll(RELATIVE)) {
            const next = sourceOf(file, spec)
            if (next !== undefined) add(next)
        }
        for (const [, name] of text.matchAll(BARE)) {
            if (isLibrary(name) || packages.has(name)) continue
            packages.add(name)
            const dir = packageDir(file, name)
            if (dir !== undefined && drawsTheLibrary(dir)) for (const next of codeUnder(dir, INSTALLED, skip)) add(next)
        }
    }
    return [...found].sort()
}

/**
 * Changes a stylesheet that imports the core's `styles.css`. `styles-base.css` and the `@import`s in
 * `lists` replace that import, and the `styles.css` import of every add-on is removed. If the
 * stylesheet does not import the core's `styles.css`, the result is undefined and nothing changes.
 */
export function leanStylesheet(css: string, lists: readonly string[]): string | undefined {
    if (![...css.matchAll(STYLES_IMPORT)].some(([, pkg]) => pkg === CORE)) return undefined
    return css.replace(STYLES_IMPORT, (_line: string, pkg: string) =>
        pkg === CORE
            ? [`@import '${CORE}/styles-base.css';`, ...lists.map((list) => `@import '${list}';`)].map((at) => `${at}\n`).join('')
            : '',
    )
}

/**
 * Writes `text` to `file` unless it already holds it, so the file's time moves only when its text
 * changes.
 */
function writeChanged(file: string, text: string): void {
    try {
        if (readFileSync(file, 'utf8') === text) return
    } catch {
        mkdirSync(dirname(file), { recursive: true })
    }
    writeFileSync(file, text)
}

/**
 * The plugin. Put it before `tailwindcss()` in `plugins`.
 *
 * In the dev server, a change in the app's code can add or remove an import of the library, also in a
 * new file. The plugin then writes the stylesheet again. There, the lists go into a separate file in
 * the cache folder of Vite, which the stylesheet imports. Tailwind builds a stylesheet again only when
 * a file that it read changes on disk, and not when a plugin gives it other text. Thus the change of
 * that file makes Tailwind draw a part that is imported for the first time.
 */
export function sokkelStyles(options: SokkelStylesOptions = {}): Plugin {
    let config: ResolvedConfig | undefined
    let modules: string[] | undefined
    // The stylesheets this plugin rewrote, so the dev server sends them again when the modules change.
    const rewritten = new Set<string>()
    const dirs = () => (options.dirs ?? ['.']).map((dir) => (isAbsolute(dir) ? dir : resolve(config?.root ?? '.', dir)))
    const scan = () => importedModules(dirs(), new Set(config === undefined ? [] : [resolve(config.root, config.build.outDir)]))
    const clean = (id: string) => id.replace(/\?.*$/, '')
    // In the dev server, the file the lists are written to, which a stylesheet imports in their place.
    const listsFile = () => (config?.command === 'serve' ? join(config.cacheDir, 'sokkel-ui', 'sources.css') : undefined)
    return {
        name: 'sokkel-ui:styles',
        enforce: 'pre',
        configResolved(resolved) {
            config = resolved
        },
        buildStart() {
            modules = scan()
        },
        transform: {
            order: 'pre',
            async handler(code, id) {
                const file = clean(id)
                if (!file.endsWith('.css') || /[?&](?:raw|url|inline)\b/.test(id)) return
                modules ??= scan()
                const lists: string[] = []
                const addons = new Set<string>()
                // Each list's file, as the dev server's lists file imports it.
                const found: string[] = []
                for (const module of modules) {
                    const [, pkg, path] = /^(@winterop-com\/[^/]+)\/(.+)$/.exec(module) ?? []
                    if (pkg === undefined) continue
                    if (pkg !== CORE) addons.add(pkg)
                    const list = `${pkg}/sources/${path}.css`
                    const resolved = await this.resolve(list, id)
                    if (resolved !== null && existsSync(clean(resolved.id))) {
                        lists.push(list)
                        found.push(clean(resolved.id))
                    }
                }
                const written = listsFile()
                if (written !== undefined) writeChanged(written, found.map((path) => `@import '${slashed(path)}';\n`).join(''))
                const imports = written === undefined ? lists : [slashed(written)]
                // A library's styles.css imported from the app's code is the module itself: the core's
                // is rewritten whole, and an add-on's left empty.
                const styles = async (pkg: string) => {
                    const resolved = await this.resolve(`${pkg}/styles.css`, id)
                    return resolved !== null && clean(resolved.id) === file
                }
                let lean: string | undefined
                if (await styles(CORE)) lean = [`@import './base.css';`, ...imports.map((list) => `@import '${list}';`)].join('\n') + '\n'
                else if ((await Promise.all([...addons].map(styles))).some(Boolean)) lean = '\n'
                else if (!file.includes('/node_modules/')) lean = leanStylesheet(code, imports)
                if (lean === undefined) return
                rewritten.add(file)
                return { code: lean, map: null }
            },
        },
        // Hears of files added and removed as well as changed, since a new file may be the first to
        // import a module.
        hotUpdate({ file }) {
            if (this.environment.name !== 'client' || !CODE.test(file) || modules === undefined) return
            const next = scan()
            if (next.join('\n') === modules.join('\n')) return
            modules = next
            const graph = this.environment.moduleGraph
            const stale = [...rewritten].flatMap((path) => [...(graph.getModulesByFile(path) ?? [])])
            for (const module of stale) graph.invalidateModule(module)
            if (stale.length > 0) this.environment.hot.send({ type: 'full-reload' })
        },
    }
}

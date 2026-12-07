/**
 * Points every example's web app at the packed packages in place of the folders in `packages/`, as an
 * app installing them from the registry gets them: only what each package's `files` ships, its
 * `exports` and its `workspace:` dependency on the core written as the version. It packs each folder
 * in `packages/` (built first, `bun run build`) into `packed/`, then rewrites each
 * `examples/<name>/web/package.json`: every `file:` reference to a package becomes its tarball, and
 * `overrides` hold every package to its tarball, so an add-on's peer on the core and the shared
 * folder's resolve to the same one. CI runs it before installing and building the web apps; the
 * rewritten manifests and lockfiles are not to be committed (`git checkout examples` puts them back).
 *
 *     bun scripts/examples-packed.ts
 */
import { spawnSync } from 'node:child_process'
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const packed = join(root, 'packed')

rmSync(packed, { recursive: true, force: true })
mkdirSync(packed)

/** Each package's name and the absolute path of its tarball, by the package's folder. */
const tarballs = new Map<string, { name: string; tarball: string }>()
for (const folder of readdirSync(join(root, 'packages')).sort()) {
    const dir = join(root, 'packages', folder)
    let manifest: { name: string }
    try {
        manifest = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as { name: string }
    } catch {
        continue
    }
    const before = new Set(readdirSync(packed))
    const pack = spawnSync('bun', ['pm', 'pack', '--destination', packed, '--quiet'], { cwd: dir, stdio: 'inherit' })
    if (pack.status !== 0) throw new Error(`packing ${folder} failed`)
    const made = readdirSync(packed).filter((file) => !before.has(file) && file.endsWith('.tgz'))
    if (made.length !== 1) throw new Error(`packing ${folder} made ${String(made.length)} tarballs`)
    tarballs.set(folder, { name: manifest.name, tarball: join(packed, made[0]) })
}

const PACKAGE_REFERENCE = /^file:(?:\.\.\/)+packages\/([^/]+)\/?$/
const SECTIONS = ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies', 'overrides'] as const

let apps = 0
for (const example of readdirSync(join(root, 'examples')).sort()) {
    const path = join(root, 'examples', example, 'web', 'package.json')
    let manifest: Record<string, unknown>
    try {
        manifest = JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>
    } catch {
        continue
    }
    for (const section of SECTIONS) {
        const entries = manifest[section] as Record<string, string> | undefined
        if (entries === undefined) continue
        for (const [name, spec] of Object.entries(entries)) {
            const folder = PACKAGE_REFERENCE.exec(spec)?.[1]
            if (folder === undefined) continue
            const found = tarballs.get(folder)
            if (found === undefined) throw new Error(`${relative(root, path)}: ${name} names packages/${folder}, which packs nothing`)
            entries[name] = `file:${found.tarball}`
        }
    }
    const overrides = (manifest.overrides ?? {}) as Record<string, string>
    for (const { name, tarball } of tarballs.values()) overrides[name] = `file:${tarball}`
    manifest.overrides = overrides
    writeFileSync(path, `${JSON.stringify(manifest, null, 4)}\n`)
    apps += 1
}

console.log(`packed ${String(tarballs.size)} packages into ${relative(root, packed)}/ and pointed ${String(apps)} example web apps at them`)

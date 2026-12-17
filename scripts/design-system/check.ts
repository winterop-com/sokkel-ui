/**
 * Mounts every preview of a built design system in Chromium, in light and in dark, as the artifact
 * shows it: the tokens, the stylesheet, React and the bundle loaded before the preview's own script,
 * in a frame the card's width and height. It fails a preview that throws, logs an error, reaches the
 * network or draws nothing, and warns of one that scrolls sideways or runs past its card's height.
 *
 *     bun scripts/design-system/check.ts                        # dist/design-system/project
 *     bun scripts/design-system/check.ts --project <dir>        # another build's project/
 *     bun scripts/design-system/check.ts --only A,B             # these previews
 *     bun scripts/design-system/check.ts --shots <dir>          # and a picture of each, light and dark
 *
 * A local check, never in CI: it needs Playwright's Chromium, and the project built first by
 * `bun run design-system`.
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

import { chromium, type Page } from '@playwright/test'

const ROOT = resolve(import.meta.dirname, '../..')
const arg = (flag: string) => {
    const at = process.argv.indexOf(flag)
    return at === -1 ? undefined : process.argv[at + 1]
}
const PROJECT = resolve(arg('--project') ?? join(ROOT, 'dist/design-system/project'))
const ONLY = arg('--only')?.split(',')
const SHOTS = arg('--shots') ? resolve(arg('--shots')!) : undefined
const WIDTH = 960
const SETTLE = 900

const COMPONENTS = join(PROJECT, 'components')
const HARNESS = join(PROJECT, '..', 'check')
mkdirSync(HARNESS, { recursive: true })
if (SHOTS) mkdirSync(SHOTS, { recursive: true })

const libraries = (JSON.parse(readFileSync(join(PROJECT, 'design-system.json'), 'utf8')) as { libraries: { file: string }[] }).libraries
const url = (path: string) => pathToFileURL(join(PROJECT, path)).href

/** The page the artifact makes of a preview: its assets in the head, the scheme on the root. */
function harness(name: string, scheme: 'light' | 'dark'): string {
    const html = readFileSync(join(COMPONENTS, name, 'preview.html'), 'utf8')
    const head = [
        `<link rel="stylesheet" href="${url('tokens.css')}">`,
        `<link rel="stylesheet" href="${url('components/bundle.css')}">`,
        ...libraries.map((lib) => `<script src="${url(lib.file)}"></script>`),
        `<script src="${url('components/bundle.js')}"></script>`,
        '<style>html, body { margin: 0; background: var(--background); color: var(--foreground); font-family: var(--font-sans); }</style>',
    ].join('\n')
    const page = html.replace('<html lang="en">', `<html lang="en" data-theme="${scheme}">`).replace('</head>', `${head}\n</head>`)
    const file = join(HARNESS, `${name}-${scheme}.html`)
    writeFileSync(file, page)
    return pathToFileURL(file).href
}

const height = (name: string) =>
    Number(/@dsCard[^>]*height=(\d+)/.exec(readFileSync(join(COMPONENTS, name, 'preview.html'), 'utf8'))?.[1] ?? 400)

interface Outcome {
    name: string
    scheme: string
    errors: string[]
    warnings: string[]
}

async function checkOne(page: Page, name: string, scheme: 'light' | 'dark'): Promise<Outcome> {
    const errors: string[] = []
    const warnings: string[] = []
    const card = height(name)
    await page.setViewportSize({ width: WIDTH, height: card })
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' })
    const onError = (error: Error) => errors.push(`throws: ${error.message.split('\n')[0]}`)
    const onConsole = (message: { type(): string; text(): string }) => {
        if (message.type() === 'error') errors.push(`logs: ${message.text().split('\n')[0].slice(0, 240)}`)
        if (message.type() === 'warning') warnings.push(`warns: ${message.text().split('\n')[0].slice(0, 240)}`)
    }
    const onRequest = (request: { url(): string }) => {
        if (!/^(file|data|blob|about):/.test(request.url())) errors.push(`reaches the network: ${request.url().slice(0, 120)}`)
    }
    page.on('pageerror', onError)
    page.on('console', onConsole)
    page.on('request', onRequest)
    try {
        await page.goto(harness(name, scheme), { waitUntil: 'load' })
        await page.waitForTimeout(SETTLE)
        const shape = await page.evaluate(() => {
            const root = document.getElementById('root')
            const drawn = [...document.body.querySelectorAll('*')].filter((element) => {
                if (element.tagName === 'SCRIPT' || element.id === 'root') return false
                const box = element.getBoundingClientRect()
                return box.width > 0 && box.height > 0
            }).length
            return {
                drawn,
                empty: !root || (root.childElementCount === 0 && document.body.childElementCount <= 2),
                wide: document.documentElement.scrollWidth - window.innerWidth,
                tall: Math.max(document.documentElement.scrollHeight, root?.scrollHeight ?? 0),
            }
        })
        if (shape.empty || shape.drawn === 0) errors.push('draws nothing')
        if (shape.wide > 1) warnings.push(`scrolls sideways by ${String(shape.wide)}px`)
        if (shape.tall > card + 1) warnings.push(`runs to ${String(shape.tall)}px, past its card's ${String(card)}px`)
        if (SHOTS) await page.screenshot({ path: join(SHOTS, `${name}-${scheme}.png`) })
    } catch (error) {
        errors.push(`fails to load: ${String(error).split('\n')[0]}`)
    } finally {
        page.off('pageerror', onError)
        page.off('console', onConsole)
        page.off('request', onRequest)
    }
    return { name, scheme, errors, warnings }
}

const names = readdirSync(COMPONENTS, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name !== 'Cover' && entry.name !== 'lib')
    .map((entry) => entry.name)
    .filter((name) => !ONLY || ONLY.includes(name))
    .sort()
const missing = ONLY?.filter((name) => !names.includes(name)) ?? []
if (missing.length > 0) throw new Error(`no preview for ${missing.join(', ')}`)

const browser = await chromium.launch()
const jobs = names.flatMap((name) => (['light', 'dark'] as const).map((scheme) => ({ name, scheme })))
const outcomes: Outcome[] = []
const workers = Math.min(6, jobs.length)
await Promise.all(
    Array.from({ length: workers }, async () => {
        const context = await browser.newContext({ deviceScaleFactor: 1 })
        const page = await context.newPage()
        for (let job = jobs.shift(); job; job = jobs.shift()) outcomes.push(await checkOne(page, job.name, job.scheme))
        await context.close()
    }),
)
await browser.close()

outcomes.sort((a, b) => a.name.localeCompare(b.name) || a.scheme.localeCompare(b.scheme))
let failed = 0
for (const outcome of outcomes) {
    if (outcome.errors.length === 0 && outcome.warnings.length === 0) continue
    if (outcome.errors.length > 0) failed += 1
    console.log(`${outcome.errors.length > 0 ? 'FAIL' : 'warn'} ${outcome.name} (${outcome.scheme})`)
    for (const line of new Set([...outcome.errors, ...outcome.warnings])) console.log(`    ${line}`)
}
console.log(`design-system check: ${String(names.length)} previews, ${String(outcomes.length)} mounts, ${String(failed)} failed`)
if (failed > 0) process.exitCode = 1

/**
 * Writes `e2e/layout-durations.json`, the seconds each story's layout check took, from the timing
 * reports a CI run's layout shards uploaded: `bun scripts/layout-durations.ts <run id>`. The layout
 * check splits the stories across shards by these, so every shard takes about as long.
 */
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

interface Suite {
    suites?: Suite[]
    specs?: { title: string; tests: { results: { duration: number }[] }[] }[]
}

const OUT = 'e2e/layout-durations.json'

const run = process.argv[2]
if (run === undefined || !/^\d+$/.test(run)) {
    console.error('usage: bun scripts/layout-durations.ts <run id>')
    process.exit(1)
}

const dir = mkdtempSync(join(tmpdir(), 'layout-durations-'))
try {
    execFileSync('gh', ['run', 'download', run, '--pattern', 'layout-timings-*', '--dir', dir], { stdio: 'inherit' })
    const seconds: Record<string, number> = {}
    const walk = (suite: Suite) => {
        for (const spec of suite.specs ?? []) {
            const id = /^layout (\S+)$/.exec(spec.title)?.[1]
            const result = spec.tests.at(-1)?.results.at(-1)
            if (id !== undefined && result !== undefined) seconds[id] = Math.max(1, Math.round(result.duration / 1000))
        }
        for (const inner of suite.suites ?? []) walk(inner)
    }
    const files = readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter(
        (file) => file.endsWith('.json') && statSync(join(dir, file)).isFile(),
    )
    for (const file of files) walk(JSON.parse(readFileSync(join(dir, file), 'utf8')) as Suite)
    const sorted = Object.fromEntries(Object.entries(seconds).toSorted(([a], [b]) => (a < b ? -1 : 1)))
    writeFileSync(OUT, `${JSON.stringify(sorted, null, 4)}\n`)
    console.log(`${OUT}: ${String(Object.keys(sorted).length)} stories from ${String(files.length)} reports`)
} finally {
    rmSync(dir, { recursive: true, force: true })
}

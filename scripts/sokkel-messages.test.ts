import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterAll, beforeAll, describe, expect, it } from 'vitest'

/**
 * The published `sokkel-messages` bin over a small app of its own, in a folder of its own: it writes
 * the app's English catalog, checks it and the translations beside it, and stamps a locale.
 */

const BIN = join(import.meta.dirname, '../packages/core/bin/sokkel-messages.ts')

const RUN_SUMMARY = `
export const RUN_SUMMARY_WORDS = {
    title: 'Nightly export',
    retry: "Don't retry",
    failed: (count: number) => (count === 1 ? '1 step failed' : \`\${String(count)} steps failed\`),
    startedBy: (person: string) => \`Started by \${person}\`,
}
export const RUN_SUMMARY_PART = { id: 'runSummary', words: RUN_SUMMARY_WORDS, args: { failed: 'count', startedBy: 'person' } }
export const RUN_SUMMARY_MESSAGES = {
    failed: '{count, plural, one {# step failed} other {# steps failed}}',
    startedBy: 'Started by {person}',
}
`

const JOB_CARD = `
import { RUN_SUMMARY_PART, RUN_SUMMARY_WORDS } from '../run-summary.shared'

export const JOB_CARD_WORDS = { ...RUN_SUMMARY_WORDS, schedule: 'Every night at 02:00' }
export const JOB_CARD_PART = { id: 'jobCard', words: JOB_CARD_WORDS, from: [RUN_SUMMARY_PART] }
export const JobCard = () => <p>{JOB_CARD_WORDS.schedule}</p>
`

const ENGLISH = {
    'jobCard.schedule': 'Every night at 02:00',
    'runSummary.failed': '{count, plural, one {# step failed} other {# steps failed}}',
    'runSummary.retry': "Don't retry",
    'runSummary.startedBy': 'Started by {person}',
    'runSummary.title': 'Nightly export',
}

const NB = {
    'jobCard.schedule': 'Hver natt klokken 02:00',
    'runSummary.failed': '{count, plural, one {# steg feilet} other {# steg feilet}}',
    'runSummary.retry': 'Ikke prøv igjen',
    'runSummary.startedBy': 'Startet av {person}',
    'runSummary.title': 'Nattlig eksport',
}

let app: string

const run = (...args: string[]) => {
    const result = spawnSync('bun', [BIN, ...args], { cwd: app, encoding: 'utf8' })
    return { status: result.status, out: result.stdout, err: result.stderr }
}
const read = (path: string) => JSON.parse(readFileSync(join(app, path), 'utf8')) as Record<string, string>
const write = (path: string, value: unknown) => writeFileSync(join(app, path), typeof value === 'string' ? value : JSON.stringify(value))

beforeAll(() => {
    app = mkdtempSync(join(tmpdir(), 'tidevann-'))
    mkdirSync(join(app, 'src/jobs'), { recursive: true })
    write('src/run-summary.shared.ts', RUN_SUMMARY)
    write('src/jobs/JobCard.tsx', JOB_CARD)
    write('src/jobs/JobCard.test.ts', `export const STRAY_PART = { id: 'stray', words: { title: 'Stray' } }\n`)
})

afterAll(() => rmSync(app, { recursive: true, force: true }))

describe('sokkel-messages', () => {
    it('writes the English catalog from the parts, leaving out tests and the words a part takes from another', () => {
        const result = run('--parts', 'src/**/*.{ts,tsx}', '--out', 'messages')
        expect(result.status).toBe(0)
        expect(result.out).toContain('Wrote messages/en.json')
        expect(read('messages/en.json')).toEqual(ENGLISH)
    })

    it('looks in src and writes to messages by default, and passes a catalog with no translations', () => {
        rmSync(join(app, 'messages'), { recursive: true })
        expect(run().status).toBe(0)
        expect(read('messages/en.json')).toEqual(ENGLISH)
        expect(run('--check').status).toBe(0)
    })

    it('stamps the translations with no record, and then passes them', () => {
        write('messages/nb.json', NB)
        expect(run('--check').err).toContain('messages/nb.json: runSummary.title has no record of the English it was made from')
        const result = run('--stamp', 'nb')
        expect(result.status).toBe(0)
        expect(result.out).toContain('Stamped 5 in messages/nb.from.json')
        expect(read('messages/nb.from.json')).toEqual(ENGLISH)
        expect(run('--check').status).toBe(0)
    })

    it.each([
        ['an unknown id', { ...NB, 'runSummary.gone': 'Borte' }, 'runSummary.gone is not an English message id'],
        ['a missing id', { ...NB, 'jobCard.schedule': undefined }, 'jobCard.schedule is not translated'],
        ['an unparsable message', { ...NB, 'runSummary.failed': '{count, plural, one {# steg' }, 'runSummary.failed does not parse'],
        [
            'other arguments',
            { ...NB, 'runSummary.startedBy': 'Startet av {name}' },
            'runSummary.startedBy takes {name}, the English {person}',
        ],
    ])('fails %s', (_, catalog, problem) => {
        write('messages/nb.json', catalog)
        const result = run('--check')
        expect(result.status).toBe(1)
        expect(result.err).toContain(`messages/nb.json: ${problem}`)
        write('messages/nb.json', NB)
        expect(run('--check').status).toBe(0)
    })

    it('fails an English catalog the parts no longer make, and a translation whose English changed since', () => {
        write('src/run-summary.shared.ts', RUN_SUMMARY.replace("title: 'Nightly export'", "title: 'Nightly export of orders'"))
        expect(run('--check').err).toContain('messages/en.json is not what the parts make')
        expect(run().out).toContain('Wrote messages/en.json')
        const result = run('--check')
        expect(result.status).toBe(1)
        expect(result.err).toContain(
            'messages/nb.json: runSummary.title was translated from "Nightly export", and the English is now "Nightly export of orders"',
        )
        expect(run('--stamp', 'nb').out).not.toContain('Stamped')
        expect(run('--stamp', 'nb', 'runSummary.title').out).toContain('Stamped 1 in messages/nb.from.json')
        expect(read('messages/nb.from.json')['runSummary.title']).toBe('Nightly export of orders')
        expect(run('--check').status).toBe(0)
    })

    it('fails where it finds no part, and on a stamp with no locale', () => {
        expect(run('--parts', 'lib/**/*.ts').err).toContain('No module exports a <NAME>_PART in lib/**/*.ts')
        expect(run('--stamp').status).toBe(1)
        expect(run('--check', '--stamp', 'nb').status).toBe(1)
    })
})

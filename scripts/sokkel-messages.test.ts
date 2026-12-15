import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { unreachableBranches } from '../packages/core/bin/sokkel-messages'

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
        [
            'a plural branch Norwegian never chooses',
            { ...NB, 'runSummary.failed': '{count, plural, one {# steg feilet} few {# steg feilet} other {# steg feilet}}' },
            'runSummary.failed: {count, plural} has "few", which nb never chooses: its plural categories are one, other, beside =N',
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

    it('takes =N and other in any locale, and holds the English to English', () => {
        const source = readFileSync(join(app, 'src/run-summary.shared.ts'), 'utf8')
        const fil = { ...NB, 'runSummary.failed': '{count, plural, =0 {Walang hakbang} one {# hakbang} other {# na hakbang}}' }
        write('messages/fil.json', fil)
        write('messages/fil.from.json', read('messages/en.json'))
        expect(run('--check').status).toBe(0)
        rmSync(join(app, 'messages/fil.json'))
        rmSync(join(app, 'messages/fil.from.json'))
        write('src/run-summary.shared.ts', source.replace('one {# step failed}', 'one {# step failed} few {# steps failed}'))
        run()
        const result = run('--check')
        expect(result.status).toBe(1)
        expect(result.err).toContain('messages/en.json: runSummary.failed: {count, plural} has "few", which en never chooses')
        write('src/run-summary.shared.ts', source)
        run()
        expect(run('--check').status).toBe(0)
    })

    it("records a speaker's check, counts it, and warns of it once either side changes", () => {
        const source = readFileSync(join(app, 'src/run-summary.shared.ts'), 'utf8')
        expect(run('--status').out).toContain('messages/nb.json: 5 of 5 translated, 0 stale, 0 verified')
        expect(run('--verify', 'nb', 'runSummary.failed', 'runSummary.retry').out).toContain('Verified 2 in messages/nb.verified.json')
        expect(read('messages/nb.verified.json')).toEqual({
            'runSummary.failed': { from: ENGLISH['runSummary.failed'], text: NB['runSummary.failed'] },
            'runSummary.retry': { from: "Don't retry", text: 'Ikke prøv igjen' },
        })
        expect(run('--status').out).toContain('messages/nb.json: 5 of 5 translated, 0 stale, 2 verified')

        write('messages/nb.json', { ...NB, 'runSummary.retry': 'Ikke forsøk igjen' })
        const reworded = run('--check')
        expect(reworded.status).toBe(0)
        expect(reworded.err).toContain(
            'Stale verification: messages/nb.verified.json: runSummary.retry was verified as "Ikke prøv igjen", and the translation is now "Ikke forsøk igjen"',
        )
        expect(run('--status').out).toContain('5 of 5 translated, 0 stale, 1 verified')

        write('messages/nb.json', NB)
        write('src/run-summary.shared.ts', source.replace(`"Don't retry"`, `"Don't retry yet"`))
        run()
        const changed = run('--check')
        expect(changed.err).toContain(
            `Stale verification: messages/nb.verified.json: runSummary.retry was verified against "Don't retry", and the English is now "Don't retry yet"`,
        )
        expect(run('--status').out).toContain('5 of 5 translated, 1 stale, 1 verified')

        write('src/run-summary.shared.ts', source)
        run()
        expect(run('--verify', 'nb').out).toContain('Verified 5 in messages/nb.verified.json')
        const verified = run('--check')
        expect(verified.status).toBe(0)
        expect(verified.err).not.toContain('Stale verification')
        expect(run('--status').out).toContain('5 of 5 translated, 0 stale, 5 verified')
        rmSync(join(app, 'messages/nb.verified.json'))
    })

    it('fails where it finds no part, and on a stamp or verify with no locale or with another mode', () => {
        expect(run('--parts', 'lib/**/*.ts').err).toContain('No module exports a <NAME>_PART in lib/**/*.ts')
        expect(run('--stamp').status).toBe(1)
        expect(run('--verify').err).toContain('Name a locale to verify: sokkel-messages --verify nb [id...]')
        expect(run('--check', '--stamp', 'nb').status).toBe(1)
        expect(run('--status', '--verify', 'nb').err).toContain('Give one of --check, --status, --stamp and --verify')
    })
})

describe('unreachableBranches', () => {
    const ordinal = '{day, selectordinal, one {#st} two {#nd} few {#rd} other {#th}}'

    it('names the plural and ordinal branches a locale never chooses, nested ones too', () => {
        expect(unreachableBranches(ordinal, 'en')).toEqual([])
        expect(unreachableBranches(ordinal, 'nb')).toEqual([
            '{day, selectordinal} has "one", "two", "few", which nb never chooses: its ordinal categories are other, beside =N',
        ])
        expect(unreachableBranches(ordinal, 'fil')).toEqual([
            '{day, selectordinal} has "two", "few", which fil never chooses: its ordinal categories are one, other, beside =N',
        ])
        const nested =
            '{frequency, select, monthly {on the {day, selectordinal, few {#.} other {#.}}} other {{count, plural, many {#} other {#}}}}'
        expect(unreachableBranches(nested, 'nb')).toHaveLength(2)
    })

    it('takes other and =N in any locale, and checks nothing in a locale Intl does not know', () => {
        expect(unreachableBranches('{count, plural, =0 {none} =1 {one} other {#}}', 'nb')).toEqual([])
        expect(unreachableBranches('{count, plural, few {#} other {#}}', 'qq')).toEqual([])
    })
})

import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { LocaleProvider } from '../components/LocaleProvider'
import { partMessageIds, translateWords } from './catalog'
import { useLocale, useWords, type NestedPhrasePaths, type WordMessages, type WordsPart } from './words'

interface IssueWords {
    critical: string
}
interface TallyWords extends IssueWords {
    title: string
    count: (count: number) => string
    moved: (item: string, place: number) => string
    tones: readonly [string, string]
    groups: { recent: string; flags: string }
}

const ISSUE: WordsPart<IssueWords> = { id: 'issue', words: { critical: 'Error: ' } }
const TALLY_WORDS: TallyWords = {
    ...ISSUE.words,
    title: 'Tally',
    count: (count) => `${String(count)} ${count === 1 ? 'run' : 'runs'}`,
    moved: (item, place) => `${item} moved to ${String(place)}`,
    tones: ['Light', 'Dark'],
    groups: { recent: 'Recent', flags: 'Flags' },
}
const TALLY: WordsPart<TallyWords> = { id: 'tally', words: TALLY_WORDS, args: { count: 'count', moved: 'item place' }, from: [ISSUE] }

const NB = {
    'issue.critical': 'Feil: ',
    'tally.title': 'Opptelling',
    'tally.count': '{count, plural, one {# kjøring} other {# kjøringer}}',
    'tally.moved': '{item} flyttet til plass {place, number}',
    'tally.tones.1': 'Mørk',
    'tally.groups.flags': 'Flagg',
}

function Tally({ words }: { words?: Partial<TallyWords> }) {
    const said = useWords(TALLY, words)
    return (
        <p>
            {useLocale()}|{said.critical}|{said.title}|{said.count(1234)}|{said.moved('nightly-export', 2)}|{said.tones.join(',')}|
            {said.groups.recent},{said.groups.flags}
        </p>
    )
}

const plain = (html: string) => html.replace(/<\/?p>/g, '').replace(/[  ]/g, ' ')

describe('useWords', () => {
    it('gives the English words and en-US without a provider', () => {
        expect(plain(renderToStaticMarkup(<Tally />))).toBe(
            'en-US|Error: |Tally|1234 runs|nightly-export moved to 2|Light,Dark|Recent,Flags',
        )
    })

    it("translates what the provider's catalog holds, in its locale, and leaves the rest English", () => {
        expect(
            plain(
                renderToStaticMarkup(
                    <LocaleProvider locale="nb-NO" messages={NB}>
                        <Tally />
                    </LocaleProvider>,
                ),
            ),
        ).toBe('nb-NO|Feil: |Opptelling|1 234 kjøringer|nightly-export flyttet til plass 2|Light,Mørk|Recent,Flagg')
    })

    it("lets a part's own words win over the catalog, word by word", () => {
        expect(
            plain(
                renderToStaticMarkup(
                    <LocaleProvider locale="nb-NO" messages={NB}>
                        <Tally words={{ title: 'Telling', count: (count) => `n=${String(count)}` }} />
                    </LocaleProvider>,
                ),
            ),
        ).toBe('nb-NO|Feil: |Telling|n=1234|nightly-export flyttet til plass 2|Light,Mørk|Recent,Flagg')
    })

    it("takes the outer provider's catalog and locale where an inner one gives none", () => {
        expect(
            plain(
                renderToStaticMarkup(
                    <LocaleProvider locale="nb-NO" messages={NB}>
                        <LocaleProvider locale="de-DE">
                            <Tally />
                        </LocaleProvider>
                    </LocaleProvider>,
                ),
            ),
        ).toBe('de-DE|Feil: |Opptelling|1.234 kjøringer|nightly-export flyttet til plass 2|Light,Mørk|Recent,Flagg')
    })

    it('keeps the English word for a message that cannot be read', () => {
        const errors: unknown[] = []
        const error = console.error
        console.error = (...args: unknown[]) => errors.push(args)
        try {
            expect(translateWords(TALLY, { 'tally.title': '{broken' }, 'nb-NO').title).toBe('Tally')
        } finally {
            console.error = error
        }
        expect(errors).toHaveLength(1)
    })
})

describe('a phrase given a node', () => {
    interface PromptWords {
        prompt: (code: ReactNode) => ReactNode
    }
    const PROMPT: WordsPart<PromptWords> = {
        id: 'prompt',
        words: { prompt: (code) => <>Type {code} to confirm.</> },
        args: { prompt: 'code' },
    }

    it('puts the node in its place in the translated message', () => {
        const words = translateWords(PROMPT, { 'prompt.prompt': 'Skriv {code} for å stadfeste.' }, 'nn-NO')
        expect(renderToStaticMarkup(<p>{words.prompt(<code>nightly-export</code>)}</p>)).toBe(
            '<p>Skriv <code>nightly-export</code> for å stadfeste.</p>',
        )
    })

    it('says text alone where no value is a node', () => {
        const words = translateWords(PROMPT, { 'prompt.prompt': 'Skriv {code} for å stadfeste.' }, 'nn-NO')
        expect(words.prompt('harbor')).toBe('Skriv harbor for å stadfeste.')
    })
})

describe('partMessageIds', () => {
    it("lists a part's words by id, nested and listed words by their path, and leaves out what it takes from another part", () => {
        expect(partMessageIds(TALLY).map(([id, , args]) => [id, args])).toEqual([
            ['tally.title', undefined],
            ['tally.count', 'count'],
            ['tally.moved', 'item place'],
            ['tally.tones.0', undefined],
            ['tally.tones.1', undefined],
            ['tally.groups.recent', undefined],
            ['tally.groups.flags', undefined],
        ])
    })
})

describe('a phrase below the top', () => {
    interface DigestWords {
        title: string
        count: (count: number) => string
        alerts: { failed: (count: number) => string; by: (name: string, step: string) => string; heading: string }
        steps: readonly [(job: string) => string, string]
        nested?: Partial<{ more: (count: number) => string }>
    }
    const DIGEST: WordsPart<DigestWords> = {
        id: 'digest',
        words: {
            title: 'Digest',
            count: (count) => `${String(count)} runs`,
            alerts: {
                failed: (count) => `${String(count)} failed`,
                by: (name, step) => `${name} stopped at ${step}`,
                heading: 'Alerts',
            },
            steps: [(job) => `Fetch for ${job}`, 'Upload'],
        },
        args: { count: 'count', 'alerts.failed': 'count', 'alerts.by': 'name step', 'steps.0': 'job' },
    }
    const NN = {
        'digest.alerts.failed': '{count, plural, one {# feila} other {# feila}}',
        'digest.alerts.by': '{name} stoppa ved {step}',
        'digest.alerts.heading': 'Varsel',
        'digest.steps.0': 'Hent for {job}',
    }

    it('translates a phrase in a group and in a list by the argument names its path is given', () => {
        const words = translateWords(DIGEST, NN, 'nn-NO')
        expect(words.alerts.failed(12)).toBe('12 feila')
        expect(words.alerts.by('grace', 'validate')).toBe('grace stoppa ved validate')
        expect(words.alerts.heading).toBe('Varsel')
        expect(words.steps[0]('nightly-export')).toBe('Hent for nightly-export')
        expect(words.steps[1]).toBe('Upload')
        expect(words.count(2)).toBe('2 runs')
    })

    it('lists a phrase below the top under its path, with its argument names', () => {
        expect(partMessageIds(DIGEST).map(([id, , args]) => [id, args])).toEqual([
            ['digest.title', undefined],
            ['digest.count', 'count'],
            ['digest.alerts.failed', 'count'],
            ['digest.alerts.by', 'name step'],
            ['digest.alerts.heading', undefined],
            ['digest.steps.0', 'job'],
            ['digest.steps.1', undefined],
        ])
    })

    it('needs the argument names and message of a phrase below the top, and of no phrase under an optional word', () => {
        // @ts-expect-error -- 'alerts.by' and 'steps.0' are missing.
        const missing: WordsPart<DigestWords> = { id: 'digest', words: DIGEST.words, args: { 'alerts.failed': 'count' } }
        // @ts-expect-error -- a part with phrases below the top names their arguments.
        const none: WordsPart<DigestWords> = { id: 'digest', words: DIGEST.words }
        const messages: WordMessages<DigestWords> = {
            count: '{count} runs',
            'alerts.failed': '{count} failed',
            'alerts.by': '{name} stopped at {step}',
            'steps.0': 'Fetch for {job}',
        }
        // @ts-expect-error -- 'steps.0' has no message.
        const short: WordMessages<DigestWords> = { count: null, 'alerts.failed': null, 'alerts.by': null }
        const paths: NestedPhrasePaths<DigestWords>[] = ['alerts.failed', 'alerts.by', 'steps.0', 'nested.more']
        expect([missing.id, none.id, Object.keys(messages).length, short.count, paths.length]).toEqual(['digest', 'digest', 4, null, 4])
    })

    it('leaves a part with no phrase below the top as it was: its arguments optional, nodes and optional groups not words', () => {
        interface NoticeWords {
            title: string
            icon: ReactNode
            count: (count: number) => string
            more?: Partial<{ show: (count: number) => string }>
        }
        const plain: WordsPart<NoticeWords> = { id: 'notice', words: { title: 'Notice', icon: null, count: (count) => String(count) } }
        const messages: WordMessages<NoticeWords> = { count: '{count}' }
        const paths: [NestedPhrasePaths<NoticeWords>] extends ['more.show'] ? true : false = true
        expect([plain.id, messages.count, paths]).toEqual(['notice', '{count}', true])
    })
})

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { LogView, levelCounts, shownLines, type LogLine } from './LogView'

const LINES: LogLine[] = [
    { level: 'info', source: 'fetch', text: 'read 2,184 rows' },
    { level: 'error', source: 'validate', text: 'field amount must be a number' },
]

describe('LogView', () => {
    it('draws each source as plain words without onSource', () => {
        const html = renderToStaticMarkup(<LogView lines={LINES} />)
        expect(html).not.toContain('<button')
        expect(html).toContain('>fetch</td>')
    })

    it('makes each source a button with onSource', () => {
        const html = renderToStaticMarkup(<LogView lines={LINES} onSource={() => undefined} />)
        expect(html.match(/<button type="button"[^>]*>(fetch|validate)<\/button>/g)).toHaveLength(2)
    })

    it('says its empty words with no lines, and the app can replace or translate them', () => {
        expect(renderToStaticMarkup(<LogView lines={[]} />)).toContain('Nothing logged yet.')
        expect(renderToStaticMarkup(<LogView lines={[]} words={{ empty: 'Ingen linjer' }} />)).toContain('Ingen linjer')
        const html = renderToStaticMarkup(<LogView lines={[]} empty={<b>Waiting for a worker</b>} />)
        expect(html).toContain('<b>Waiting for a worker</b>')
        expect(html).not.toContain('Nothing logged yet.')
    })

    it('says nothing of being empty once it has lines', () => {
        expect(renderToStaticMarkup(<LogView lines={LINES} />)).not.toContain('Nothing logged yet.')
    })

    it('marks its rows and cells by slot, for an app and its tests', () => {
        const html = renderToStaticMarkup(<LogView lines={LINES} />)
        expect(html.match(/data-slot="log-line"/g)).toHaveLength(2)
        expect(html).toContain('data-slot="log-source"')
        expect(html).toContain('data-slot="log-text"')
        expect(html).toContain('data-level="error"')
    })

    it("draws a line's item before its text and its fields after it", () => {
        const html = renderToStaticMarkup(
            <LogView lines={[{ item: 'harbor', text: 'read 812 rows', fields: { rows: 812, took: '0.3s' } }]} />,
        )
        expect(html).toMatch(/data-slot="log-item"[^>]*>\[harbor\]/)
        expect(html).toMatch(/data-slot="log-fields"[^>]*>rows=812 took=0.3s/)
    })

    it('keeps the columns any line has, and a line can keep its source plain', () => {
        const lines: LogLine[] = [
            { source: 'run', sourceLink: false, text: 'started' },
            { source: 'fetch', text: 'read 812 rows' },
            { text: 'no source at all' },
        ]
        const html = renderToStaticMarkup(<LogView lines={lines} onSource={() => undefined} />)
        expect(html.match(/data-slot="log-source"/g)).toHaveLength(3)
        expect(html.match(/<button type="button"[^>]*>(run|fetch)<\/button>/g)).toEqual([expect.stringContaining('>fetch<')])
    })
})

const CONSOLE: LogLine[] = [
    { at: '19:30:00', level: 'info', text: 'Scene "Pier scene" loaded in 412 ms' },
    { at: '19:30:02', level: 'warning', text: 'Buoy green: mesh has no collider' },
    { at: '19:30:04', level: 'info', text: 'Audio: foghorn queued' },
    { at: '19:30:04', level: 'info', text: 'Audio: foghorn queued' },
    { at: '19:30:05', level: 'warning', text: 'buoy_bob.lua:14 amplitude above 2.0 is clamped' },
    { at: '19:30:06', level: 'error', text: 'Trawler: missing material "Rust 2"' },
    { at: '19:30:08', level: 'info', text: 'Audio: foghorn queued' },
]

describe('shownLines', () => {
    it('shows every line, each counted once, with nothing to pick them', () => {
        expect(shownLines(CONSOLE).map((each) => [each.index, each.count])).toEqual(CONSOLE.map((_, index) => [index, 1]))
    })

    it('folds every repeat into its first with collapse, wherever it comes', () => {
        const shown = shownLines(CONSOLE, { collapse: true })
        expect(shown.map((each) => each.index)).toEqual([0, 1, 2, 4, 5])
        expect(shown.find((each) => each.index === 2)?.count).toBe(3)
    })

    it('hides the levels turned off, but never a line with no level', () => {
        const shown = shownLines([...CONSOLE, { text: 'plain' }], { levels: ['error'] })
        expect(shown.map((each) => each.line.text)).toEqual(['Trawler: missing material "Rust 2"', 'plain'])
    })

    it('hides the lines that miss the query only with filter, case aside', () => {
        expect(shownLines(CONSOLE, { query: 'BUOY' })).toHaveLength(CONSOLE.length)
        expect(shownLines(CONSOLE, { query: 'BUOY', filter: true }).map((each) => each.index)).toEqual([1, 4])
    })

    it('counts the lines at each level', () => {
        expect(levelCounts(CONSOLE)).toEqual({ debug: 0, info: 4, warning: 2, error: 1 })
    })
})

describe('LogView bar', () => {
    it('draws no bar without anything for it to change', () => {
        expect(renderToStaticMarkup(<LogView lines={CONSOLE} />)).not.toContain('data-slot="log-bar"')
    })

    it('draws Clear, Collapse, the filter and the level toggles with their counts', () => {
        const html = renderToStaticMarkup(
            <LogView
                lines={CONSOLE}
                onClear={() => undefined}
                defaultCollapse
                defaultQuery=""
                filter
                defaultLevels={['info', 'warning', 'error']}
            />,
        )
        expect(html).toContain('data-slot="log-bar"')
        expect(html).toContain('>Clear</button>')
        expect(html).toContain('Collapse')
        expect(html).toContain('placeholder="Filter"')
        expect(html).toMatch(/data-level="error"[^>]*>.*Errors<\/span>1</)
        // No debug lines, but debug hidden: its toggle stays, to show it again.
        expect(html).toContain('data-level="debug" aria-pressed="false"')
        // No debug lines and debug shown: its toggle stays out of the bar.
        expect(renderToStaticMarkup(<LogView lines={CONSOLE} onLevelsChange={() => undefined} />)).not.toContain('data-level="debug"')
        // Folded, the foghorn line is drawn once with its count.
        expect(html.match(/Audio: foghorn queued/g)).toHaveLength(1)
        expect(html).toContain('aria-label="3 times"')
    })

    it('says that no line matches once the levels leave none', () => {
        expect(renderToStaticMarkup(<LogView lines={CONSOLE} levels={['debug']} />)).toContain('No lines match.')
    })
})

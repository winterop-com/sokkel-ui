import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { DataTable, type DataColumn } from './DataTable'
import { LocaleProvider } from './LocaleProvider'

interface Run {
    id: string
}

const columns: DataColumn<Run>[] = [{ id: 'id', header: 'Run', width: '1fr', cell: (run) => run.id }]
const runs: Run[] = Array.from({ length: 1234 }, (_, index) => ({ id: `run-${String(index)}` }))

const drawn = (locale?: string, messages?: Record<string, string>) =>
    renderToStaticMarkup(
        <LocaleProvider locale={locale} messages={messages}>
            <DataTable columns={columns} rows={runs} rowKey={(run) => run.id} paging="client" pageSize={50} />
        </LocaleProvider>,
    )

describe('counts in a data table’s English words', () => {
    it('are written in en-US figures without a locale', () => {
        expect(drawn()).toContain('1,234 rows')
        expect(drawn()).toContain('1–50 of 1,234')
    })

    it('are written in the app’s locale where no catalog says the word', () => {
        expect(drawn('de-DE')).toContain('1.234 rows')
        expect(drawn('de-DE')).toContain('1–50 of 1.234')
        expect(drawn('de-DE', {})).toContain('1.234 rows')
    })

    it('give way to the catalog’s word, formatted in the same locale', () => {
        const html = drawn('de-DE', { 'dataTable.rows': '{count, plural, one {# Zeile} other {# Zeilen}}' })
        expect(html).toContain('1.234 Zeilen')
        expect(html).toContain('1–50 of 1.234')
    })
})

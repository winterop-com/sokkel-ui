import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { KpiRow } from './DashboardGrid'

const ITEMS = [
    { id: 'runs', label: 'Runs today', value: '3,526', change: '+6%' },
    { id: 'queue', label: 'Queued', value: '30', note: 'on 4 workers' },
]

describe('KpiRow', () => {
    it('wraps to two columns on a phone by default', () => {
        const html = renderToStaticMarkup(<KpiRow items={ITEMS} />)
        expect(html).toMatch(/^<div class="grid grid-cols-2/)
        expect(html).not.toContain('scroll-fade-x')
    })

    it('keeps the figures on one scrolling line on a phone with phone="scroll", smaller and without notes', () => {
        const html = renderToStaticMarkup(<KpiRow items={ITEMS} phone="scroll" />)
        expect(html).toContain('flex scroll-fade-x scrollbar-none overflow-x-auto')
        expect(html).toContain('md:grid md:grid-cols-(--kpi-columns)')
        expect(html).toContain('max-md:**:data-[slot=stat-note]:hidden')
        expect(html).toContain('max-md:**:data-[slot=stat-value]:text-base')
        expect(html).toContain('data-slot="stat-note"')
    })
})

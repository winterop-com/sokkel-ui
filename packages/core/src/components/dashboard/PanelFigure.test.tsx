import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { DashboardPanel } from './DashboardGrid'
import { PanelFigure } from './PanelFigure'

describe('PanelFigure', () => {
    it('points the change down for either minus, and as direction says when given', () => {
        const arrow = (props: { change: string; direction?: 'up' | 'down' | 'flat' }) =>
            /lucide-(arrow-[a-z-]+)/.exec(renderToStaticMarkup(<PanelFigure value="81" {...props} />))?.[1]
        expect([arrow({ change: '−3' }), arrow({ change: '+40%' }), arrow({ change: '0', direction: 'flat' })]).toEqual([
            'arrow-down-right',
            'arrow-up-right',
            'arrow-right',
        ])
    })

    it('inks the change by good, and writes what it is against', () => {
        const html = renderToStaticMarkup(<PanelFigure value="81" change="+40%" good compared="vs. yesterday" />)
        expect(html).toContain('text-good-ink')
        expect(html).toContain('vs. yesterday')
        expect(renderToStaticMarkup(<PanelFigure value="81" change="+3" good={false} />)).toContain('text-critical-ink')
    })

    it('stands in a dashboard panel head after the title, the head wrapping to drop it under', () => {
        const html = renderToStaticMarkup(
            <DashboardPanel title="Runs" figure={{ value: 81, change: '+40%', compared: 'vs. yesterday' }}>
                body
            </DashboardPanel>,
        )
        const head = /<header class="([^"]+)"[\s\S]*?<\/header>/.exec(html)
        expect(head?.[1]).toContain('flex-wrap')
        expect(head?.[0].indexOf('Runs')).toBeLessThan(head?.[0].indexOf('81') ?? -1)
    })

    it('stands 16 after a subtitle in a dashboard panel head, and 8 after a title', () => {
        const start = (subtitle?: string) =>
            /<header[^>]*><div class="([^"]+)"/.exec(
                renderToStaticMarkup(
                    <DashboardPanel title="Runs" subtitle={subtitle} figure={{ value: 81 }}>
                        body
                    </DashboardPanel>,
                ),
            )?.[1]
        expect(start('today')).toContain('mr-2')
        expect(start()).not.toContain('mr-2')
    })
})

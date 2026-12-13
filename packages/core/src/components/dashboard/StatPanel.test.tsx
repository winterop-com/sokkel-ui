import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { DashboardPanel } from './DashboardGrid'
import { deltaDirection, StatPanel } from './StatPanel'
import { TooltipProvider } from '../ui/tooltip'

const classesOf = (html: string, pattern: RegExp) => pattern.exec(html)?.[1].split(' ') ?? []

describe('StatPanel', () => {
    it("wears the dashboard panel's edge, and its tools the panel tools' focus outline", () => {
        const tile = renderToStaticMarkup(
            <TooltipProvider>
                <StatPanel title="Runs" value={3526} info="Runs today." />
            </TooltipProvider>,
        )
        const panel = renderToStaticMarkup(
            <DashboardPanel title="Runs" menu={<span />}>
                <p>3526</p>
            </DashboardPanel>,
        )
        const tileEdge = classesOf(tile, /<section[^>]*class="([^"]*)"/)
        const panelEdge = classesOf(panel, /<section[^>]*class="([^"]*)"/).concat(
            classesOf(panel, /<div[^>]*class="([^"]*rounded-surface[^"]*)"/),
        )
        expect([tileEdge.includes('border-border-strong'), panelEdge.includes('border-border-strong')]).toEqual([true, true])
        const focus = (html: string) =>
            [...html.matchAll(/<button[^>]*class="([^"]*)"/g)]
                .map((match) => match[1].split(' '))
                .filter((classes) => classes.includes('focus-visible:outline-focus'))
                .map((classes) => classes.includes('focus-visible:outline-offset-focus'))
        expect(focus(tile).length).toBeGreaterThan(0)
        expect(focus(tile).every(Boolean)).toBe(true)
        expect(focus(panel).every(Boolean)).toBe(true)
    })

    it("draws the target meter on a muted track, an on-fill one when filled, not the reading's own tone", () => {
        const plain = renderToStaticMarkup(<StatPanel title="Success rate" value={97} target={99} />)
        const filled = renderToStaticMarkup(
            <StatPanel title="Success rate" value={97} target={99} color="chart-2" colorMode="background" />,
        )
        expect(plain).toContain('relative h-1.5 rounded-mini bg-muted')
        expect(filled).toContain('relative h-1.5 rounded-mini bg-on-fill/25')
        expect(plain + filled).not.toContain('bg-current/15')
    })

    it('points the change down for either minus, and as direction says when given', () => {
        expect(['+12%', '-0.4s', '\u221212 %', ' \u22123', '0%', undefined].map(deltaDirection)).toEqual([
            'up',
            'down',
            'down',
            'down',
            'up',
            'up',
        ])
        const arrow = (props: { delta: string; direction?: 'up' | 'down' | 'flat' }) =>
            /lucide-(arrow-[a-z-]+)/.exec(renderToStaticMarkup(<StatPanel title="Runs" value={3526} {...props} />))?.[1]
        expect([
            arrow({ delta: '\u221212 %' }),
            arrow({ delta: '+4%' }),
            arrow({ delta: '(3)', direction: 'down' }),
            arrow({ delta: '0%', direction: 'flat' }),
        ]).toEqual(['arrow-down-right', 'arrow-up-right', 'arrow-down-right', 'arrow-right'])
    })

    it('sets the title and the change in one wrapping line, the tools beside it', () => {
        const html = renderToStaticMarkup(
            <TooltipProvider>
                <StatPanel title="Runs" value={3526} delta="+4%" compared="vs yesterday" info="Runs today." />
            </TooltipProvider>,
        )
        const group = /<header[^>]*><div class="([^"]*)"><h3/.exec(html)?.[1].split(' ') ?? []
        expect(['flex-wrap', 'flex-1', 'min-w-0'].every((name) => group.includes(name))).toBe(true)
        expect(html.indexOf('vs yesterday')).toBeLessThan(html.indexOf('About this panel'))
    })
})

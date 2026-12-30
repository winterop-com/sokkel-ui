import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { ShellPalette, ShellTrail } from './shell-context'
import { TopBar } from './TopBar'

const links = (html: string) => html.match(/<a /g)?.length ?? 0

describe('TopBar trail', () => {
    it('ends at the current screen by default: plain words marked as the page, shown alone on a phone', () => {
        const html = renderToStaticMarkup(
            <TopBar
                trail={[
                    { label: 'harbor', href: '/harbor' },
                    { label: 'Runs', href: '/harbor/runs' },
                ]}
            />,
        )
        expect(links(html)).toBe(1)
        expect(html).toContain('aria-current="page"')
        expect(html).toMatch(/<span aria-current="page"[^>]*>Runs<\/span>/)
        expect(html).not.toContain('lucide-chevron-left')
    })

    it('ends at an ancestor: every crumb a link, none the page, the last the way back on a phone', () => {
        const html = renderToStaticMarkup(
            <TopBar
                trailEnds="ancestor"
                trail={[
                    { label: 'harbor', href: '/harbor' },
                    { label: 'Runs', href: '/harbor/runs' },
                ]}
            />,
        )
        expect(links(html)).toBe(2)
        expect(html).not.toContain('aria-current')
        expect(html).toMatch(/href="\/harbor\/runs"[^>]*>Runs<\/a>/)
        const items = html.match(/<li[^>]*>/g) ?? []
        // harbor hidden on a phone, its chevron, Runs shown, the chevron after it.
        expect(items).toHaveLength(4)
        expect(items[0]).toContain('max-md:hidden')
        expect(items[2]).not.toContain('max-md:hidden')
        expect(html.match(/lucide-chevron-left/g)).toHaveLength(1)
        expect(html.match(/lucide-chevron-right/g)).toHaveLength(2)
    })
})

describe('TopBar palette button', () => {
    it('is a finger square below md and a control tall from md, as the search field beside it is', () => {
        const html = renderToStaticMarkup(<TopBar onSearch={() => undefined} />)
        expect(html).toContain('aria-label="Search"')
        expect(html).toMatch(/<button[^>]*class="[^"]*h-\(--density-control\)[^"]*max-md:size-finger/)
        expect(html).not.toContain('max-md:size-8')
    })

    it('is not named by its shortcut, which is only a hint for the eye', () => {
        const html = renderToStaticMarkup(
            <ShellPalette.Provider value={() => undefined}>
                <TopBar trail={[{ label: 'Runs' }]} />
            </ShellPalette.Provider>,
        )
        expect(html).toMatch(/<kbd[^>]*aria-hidden="true"/)
    })

    it('is left out with palette={false}, even in a shell that holds a palette', () => {
        const html = renderToStaticMarkup(
            <ShellPalette.Provider value={() => undefined}>
                <TopBar palette={false} trail={[{ label: 'Runs' }]} />
            </ShellPalette.Provider>,
        )
        expect(html).not.toContain('<button')
        expect(html).toContain('>Runs</span>')
        const shown = renderToStaticMarkup(
            <ShellPalette.Provider value={() => undefined}>
                <TopBar trail={[{ label: 'Runs' }]} />
            </ShellPalette.Provider>,
        )
        expect(shown).toContain('<button')
    })
})

describe('TopBar stated trail', () => {
    it('draws the trail a screen states in place of its own, keeping its actions', () => {
        const html = renderToStaticMarkup(
            <ShellTrail
                value={{
                    trail: [
                        { label: 'harbor', href: '/harbor' },
                        { label: 'nightly-export', code: true },
                    ],
                }}
            >
                <TopBar trail={[{ label: 'Jobs' }]} actions={<button type="button">New</button>} />
            </ShellTrail>,
        )
        expect(html).not.toContain('>Jobs<')
        expect(html).toMatch(/<span aria-current="page"[^>]*font-mono[^>]*>nightly-export<\/span>/)
        expect(links(html)).toBe(1)
        expect(html).toContain('>New</button>')
    })

    it('takes the end the screen states, not its own', () => {
        const html = renderToStaticMarkup(
            <ShellTrail value={{ trail: [{ label: 'harbor', href: '/harbor' }], ends: 'ancestor' }}>
                <TopBar trail={[{ label: 'Jobs' }]} />
            </ShellTrail>,
        )
        expect(html).not.toContain('aria-current')
        expect(html).toContain('lucide-chevron-left')
    })
})

describe('TopBar center', () => {
    it('stands the center between the start and the end, in three columns from md, wrapping under them below', () => {
        const html = renderToStaticMarkup(
            <TopBar trail={[{ label: 'Pier scene' }]} center={<button type="button">Play</button>} palette={false} />,
        )
        expect(html).toContain('md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]')
        expect(html).toMatch(/data-slot="top-bar-center"[^>]*max-md:basis-full[^>]*><button[^>]*>Play</)
        expect(html.indexOf('Pier scene')).toBeLessThan(html.indexOf('Play'))
    })

    it('draws the bar as before without a center', () => {
        const html = renderToStaticMarkup(<TopBar trail={[{ label: 'Pier scene' }]} palette={false} />)
        expect(html).not.toContain('top-bar-center')
        expect(html).not.toContain('md:grid')
    })
})

describe('TopBar trail in a narrow room', () => {
    const items = (labels: string[]) => {
        const html = renderToStaticMarkup(<TopBar trail={labels.map((label) => ({ label, href: '/' }))} />)
        return (html.match(/<li[^>]*>/g) ?? []).filter((item) => item.includes('flex items-center'))
    }

    it('cuts the screens above before the current page, and keeps a short one whole', () => {
        const [long, short, page] = items(['The schedules of the harbor', 'Runs', 'nightly-export'])
        expect(long).toContain('min-w-6 shrink-[99999]')
        expect(short).toContain('shrink-0')
        expect(page).toContain('min-w-0')
        expect(page).not.toContain('shrink-')
    })
})

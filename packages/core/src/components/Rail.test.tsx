import { Disc3, Folder, FolderOpen, Radio } from 'lucide-react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import type { DesktopWindow } from '../lib/desktop'
import { Rail, RAIL_SIZE, RailTabs, railShows, railViewAfter, type RailBody, type RailGroup, type RailProps, type RailState } from './Rail'
import { railTabs, samePlaces } from './Rail.shared'
import { ShellDesktop, ShellDrawer, ShellTopBar } from './shell-context'

const GROUPS: RailGroup[] = [
    {
        id: 'listen',
        entries: [
            { id: 'library', label: 'Library', icon: Disc3, href: '#library', active: true },
            { id: 'radio', label: 'Radio', icon: Radio, href: '#radio' },
        ],
    },
]

const BODY: RailBody = { title: 'Artists', search: <input aria-label="Search" />, content: <ul aria-label="The tree" /> }

const state = (body: boolean, collapsed: boolean): RailState => ({ body, collapsed })

describe('railShows', () => {
    it('draws the places without a body, whatever the view asks', () => {
        expect(railShows(state(false, false), 'body')).toBe('places')
        expect(railShows(state(false, false), 'places')).toBe('places')
    })

    it('draws the body or the places as the view asks, when there is a body', () => {
        expect(railShows(state(true, false), 'body')).toBe('body')
        expect(railShows(state(true, false), 'places')).toBe('places')
    })

    it("draws the places' icons while collapsed, since a body has no icon form", () => {
        expect(railShows(state(true, true), 'body')).toBe('icons')
        expect(railShows(state(true, true), 'places')).toBe('icons')
        expect(railShows(state(false, true), 'body')).toBe('icons')
    })
})

describe('railViewAfter', () => {
    it('goes back to the body when a body is given anew', () => {
        expect(railViewAfter('places', state(false, false), state(true, false))).toBe('body')
    })

    it('goes back to the body as the rail collapses, so expanding it shows the body', () => {
        const collapsedNow = railViewAfter('places', state(true, false), state(true, true))
        expect(collapsedNow).toBe('body')
        expect(railShows(state(true, false), railViewAfter(collapsedNow, state(true, true), state(true, false)))).toBe('body')
    })

    it('keeps the view otherwise', () => {
        expect(railViewAfter('places', state(true, false), state(true, false))).toBe('places')
        expect(railViewAfter('places', state(true, true), state(true, false))).toBe('places')
        expect(railViewAfter('places', state(true, false), state(false, false))).toBe('places')
        expect(railViewAfter('body', state(true, false), state(false, false))).toBe('body')
    })
})

/** Which of the rail's two parts between its head and its foot are drawn, and which are hidden. */
function parts(html: string): { body: 'shown' | 'hidden' | 'absent'; places: 'shown' | 'hidden' } {
    const body = html.includes('data-rail-body="" hidden=""') ? 'hidden' : html.includes('data-rail-body=""') ? 'shown' : 'absent'
    return { body, places: html.includes('data-rail-places="" hidden=""') ? 'hidden' : 'shown' }
}

describe('Rail with a body', () => {
    it('draws the body under the row back to the places, the places hidden', () => {
        const html = renderToStaticMarkup(<Rail name="Tidevann" groups={GROUPS} body={BODY} onCollapsedChange={() => undefined} />)
        expect(parts(html)).toEqual({ body: 'shown', places: 'hidden' })
        expect(html).toContain('All places')
        expect(html).toContain('Artists')
        expect(html).toContain('aria-label="The tree"')
        expect(html).toContain('aria-label="Search"')
    })

    it('says the back row in the words given', () => {
        const html = renderToStaticMarkup(<Rail name="Tidevann" groups={GROUPS} body={BODY} words={{ places: 'Alle steder' }} />)
        expect(html).toContain('Alle steder')
        expect(html).not.toContain('All places')
    })

    it('draws the places when the view held from outside asks, the body kept hidden', () => {
        const html = renderToStaticMarkup(<Rail name="Tidevann" groups={GROUPS} body={BODY} view="places" onViewChange={() => undefined} />)
        expect(parts(html)).toEqual({ body: 'hidden', places: 'shown' })
        expect(html).toContain('href="#radio"')
    })

    it("draws the places' icons while collapsed, the body kept hidden", () => {
        const html = renderToStaticMarkup(
            <Rail name="Tidevann" groups={GROUPS} body={BODY} collapsed onCollapsedChange={() => undefined} />,
        )
        expect(html).toContain('data-collapsed="true"')
        expect(parts(html)).toEqual({ body: 'hidden', places: 'shown' })
        expect(html).toContain('href="#radio"')
    })

    it('draws the body in the drawer, expanded even where the app holds the rail collapsed', () => {
        const html = renderToStaticMarkup(
            <ShellDrawer value={{ close: () => undefined, label: 'Close the navigation' }}>
                <Rail name="Tidevann" groups={GROUPS} body={BODY} collapsed onCollapsedChange={() => undefined} />
            </ShellDrawer>,
        )
        expect(html).not.toContain('data-collapsed')
        expect(parts(html)).toEqual({ body: 'shown', places: 'hidden' })
    })

    it('draws only the places without a body', () => {
        const html = renderToStaticMarkup(<Rail name="Tidevann" groups={GROUPS} onCollapsedChange={() => undefined} />)
        expect(parts(html)).toEqual({ body: 'absent', places: 'shown' })
        expect(html).not.toContain('All places')
    })

    it('draws the places above the body with `places: above`, both shown and no row back', () => {
        const html = renderToStaticMarkup(
            <Rail name="Tidevann" groups={GROUPS} body={{ ...BODY, places: 'above' }} onCollapsedChange={() => undefined} />,
        )
        expect(parts(html)).toEqual({ body: 'shown', places: 'shown' })
        expect(html).not.toContain('All places')
        expect(html.indexOf('data-rail-places')).toBeLessThan(html.indexOf('data-rail-body'))
        expect(html).toContain('href="#radio"')
        expect(html).toContain('aria-label="The tree"')
    })

    it("draws only the places' icons with `places: above` while collapsed", () => {
        const html = renderToStaticMarkup(
            <Rail name="Tidevann" groups={GROUPS} body={{ ...BODY, places: 'above' }} collapsed onCollapsedChange={() => undefined} />,
        )
        expect(parts(html)).toEqual({ body: 'hidden', places: 'shown' })
    })

    it('is left out of a strip', () => {
        const html = renderToStaticMarkup(<Rail variant="strip" name="Tidevann" groups={GROUPS} body={BODY} />)
        expect(html).toContain('href="#radio"')
        expect(html).not.toContain('aria-label="The tree"')
    })
})

describe('Rail collapsed', () => {
    const anchors = (html: string) => html.match(/<a [^>]*>/g) ?? []

    it('names each link by its entry, its icon being all it draws', () => {
        const html = renderToStaticMarkup(<Rail name="Tidevann" groups={GROUPS} collapsed onCollapsedChange={() => undefined} />)
        const links = anchors(html)
        expect(links.find((link) => link.includes('href="#library"'))).toContain('aria-label="Library"')
        expect(links.find((link) => link.includes('href="#radio"'))).toContain('aria-label="Radio"')
        expect(links.find((link) => link.includes('href="#library"'))).toContain('aria-current="page"')
    })

    it('draws the expanded links by their words, with no label over them', () => {
        const html = renderToStaticMarkup(<Rail name="Tidevann" groups={GROUPS} onCollapsedChange={() => undefined} />)
        expect(anchors(html).find((link) => link.includes('href="#radio"'))).not.toContain('aria-label')
        expect(html).toContain('>Radio<')
    })

    it("makes an expanded row a finger tall below md and keeps the desktop's row height", () => {
        const html = renderToStaticMarkup(<Rail name="Tidevann" groups={GROUPS} onCollapsedChange={() => undefined} />)
        const radio = anchors(html).find((link) => link.includes('href="#radio"')) ?? ''
        expect(radio).toContain('h-(--density-row)')
        expect(radio).toContain('max-md:h-finger')
    })
})

describe('RAIL_SIZE', () => {
    it('holds the widths the rail starts at and drags between, which its props default to', () => {
        expect(RAIL_SIZE).toEqual({ default: 240, desktop: 264, min: 200, max: 360 })
        const html = renderToStaticMarkup(<Rail name="Tidevann" groups={GROUPS} />)
        expect(html).toContain(`${RAIL_SIZE.default}px`)
    })

    it("is wider in a desktop window with the system's buttons, also in full screen", () => {
        const width = (desktop: DesktopWindow, more: Partial<RailProps> = {}) => {
            const html = renderToStaticMarkup(
                <ShellDesktop value={desktop}>
                    <Rail name="Tidevann" groups={GROUPS} {...more} />
                </ShellDesktop>,
            )
            return /width:(\d+)px/.exec(html)?.[1]
        }
        expect(width({})).toBe('240')
        expect(width({ trafficLights: true })).toBe('264')
        expect(width({ trafficLights: true, fullscreen: true })).toBe('264')
        expect(width({ trafficLights: true }, { defaultSize: 220 })).toBe('220')
        expect(width({ trafficLights: true }, { maxSize: 250 })).toBe('250')
    })
})

describe("Rail's head", () => {
    const head = (html: string) => /<div[^>]*h-shell-top[^>]*>([\s\S]*?)<\/div>/.exec(html)?.[1] ?? ''
    const headClass = (html: string) => /<div[^>]*class="([^"]*h-shell-top[^"]*)"/.exec(html)?.[1] ?? ''
    const toggle = (html: string) => /<button[^>]*the navigation"[^>]*>/.exec(html)?.[0] ?? ''
    const rail = (more: Partial<RailProps> = {}) => (
        <Rail name="Tidevann" mark="T" markHref="#/" groups={GROUPS} onCollapsedChange={() => undefined} {...more} />
    )
    const inWindow = (more: Partial<RailProps>, topped = true) =>
        renderToStaticMarkup(
            <ShellDesktop value={{ trafficLights: true }}>
                <ShellTopBar value={topped}>{rail(more)}</ShellTopBar>
            </ShellDesktop>,
        )
    /** The classes that place the button. */
    const place = (html: string) => (/class="([^"]*)"/.exec(toggle(html))?.[1] ?? '').split(' ').filter((one) => /^(start|top)-/.test(one))

    it('has one button, before the name, which alone leads home, and no mark', () => {
        const html = renderToStaticMarkup(rail())
        expect(html.match(/<button[^>]*the navigation"/g)).toHaveLength(1)
        expect(toggle(html)).toContain('aria-label="Collapse the navigation"')
        expect(toggle(html)).toContain('aria-expanded="true"')
        expect(html.indexOf('<button')).toBeLessThan(html.indexOf('<a '))
        expect(head(html)).toMatch(/^<span[^>]*size-8[^>]*><\/span><a[^>]*href="#\/"[^>]*><span[^>]*>Tidevann<\/span><\/a>$/)
        expect(html).not.toContain('>T<')
    })

    it('has only the button while collapsed, with the same icon', () => {
        const html = renderToStaticMarkup(rail({ collapsed: true }))
        expect(toggle(html)).toContain('aria-label="Expand the navigation"')
        expect(toggle(html)).toContain('aria-expanded="false"')
        expect(head(html)).toBe('')
        for (const drawn of [html, renderToStaticMarkup(rail())]) expect(drawn).toMatch(/lucide-panel-left[ "]/)
    })

    it('keeps the button in its place in both states', () => {
        for (const drawn of [
            (collapsed: boolean) => renderToStaticMarkup(rail({ collapsed })),
            (collapsed: boolean) => inWindow({ collapsed }),
            (collapsed: boolean) => inWindow({ collapsed }, false),
        ]) {
            expect(place(drawn(false))).toHaveLength(2)
            expect(place(drawn(true))).toEqual(place(drawn(false)))
        }
        expect(place(renderToStaticMarkup(rail()))).toContain('start-3')
        expect(place(inWindow({}))).toContain('start-(--spacing-traffic-lights)')
    })

    it("puts the name after the button and the window's buttons, in the head itself", () => {
        const html = inWindow({})
        expect(headClass(html)).toContain('ps-(--spacing-traffic-lights)')
        expect(head(html)).toMatch(/^<span[^>]*size-8/)
        expect(head(html)).toContain('>Tidevann</span>')
        expect(inWindow({ collapsed: true })).toContain('w-[calc(3.5rem+1.5rem+1px)]')
    })

    it('has a row of its own for the button in a window without a top bar', () => {
        const html = inWindow({}, false)
        expect(head(html)).toBe('')
        expect(html).toMatch(/<div class="flex h-10[^"]*"><span[^>]*size-8[^>]*><\/span><a[^>]*href="#\/"/)
        expect(inWindow({ collapsed: true }, false)).toMatch(/<div class="flex h-10[^"]*"><\/div>/)
    })

    it('has only the name where the rail never collapses', () => {
        const html = renderToStaticMarkup(rail({ onCollapsedChange: undefined }))
        expect(toggle(html)).toBe('')
        expect(head(html)).toMatch(/^<a[^>]*href="#\/"[^>]*class="[^"]*ps-2/)
    })

    it('has the name and the button that closes the drawer in the drawer', () => {
        const html = renderToStaticMarkup(
            <ShellDrawer value={{ close: () => undefined, label: 'Close the navigation' }}>{rail()}</ShellDrawer>,
        )
        expect(html.match(/<button[^>]*the navigation"/g)).toHaveLength(1)
        expect(head(html)).toMatch(/^<a[^>]*><span[^>]*>Tidevann<\/span><\/a><button[^>]*aria-label="Close the navigation"/)
    })
})

describe('Rail presses', () => {
    const MIXED: RailGroup[] = [
        {
            id: 'mixed',
            entries: [
                { id: 'library', label: 'Library', icon: Disc3, href: '#library', active: true },
                { id: 'radio', label: 'Radio', icon: Radio, onSelect: () => undefined, active: true },
            ],
        },
    ]

    /** The entry holding `marker` in its attributes, from its tag to its end. */
    const entryOf = (html: string, marker: RegExp, end: string): string =>
        new RegExp(`<[^>]*${marker.source}[^>]*>[\\s\\S]*?${end}`).exec(html)?.[0] ?? ''

    it('marks a pressed entry apart from the current place, in every form of the rail', () => {
        const forms = [
            renderToStaticMarkup(<Rail name="Tidevann" groups={MIXED} />),
            renderToStaticMarkup(<Rail name="Tidevann" groups={MIXED} collapsed />),
            renderToStaticMarkup(<Rail variant="strip" name="Tidevann" groups={MIXED} />),
            renderToStaticMarkup(<Rail variant="strip" labels={false} name="Tidevann" groups={MIXED} />),
        ]
        for (const html of forms) {
            const place = entryOf(html, /aria-current="page"/, '</a>')
            const press = entryOf(html, /aria-pressed="true"/, '</button>')
            expect(place).toContain('bg-sidebar-accent')
            expect(press).not.toContain('bg-sidebar-accent')
            expect(press).toContain('text-sidebar-primary')
        }
    })

    it('marks the active press and no place in a ribbon, the place keeping aria-current, in every form of the rail', () => {
        const forms = [
            renderToStaticMarkup(<Rail name="Tidevann" groups={MIXED} ribbon />),
            renderToStaticMarkup(<Rail name="Tidevann" groups={MIXED} collapsed ribbon />),
            renderToStaticMarkup(<Rail variant="strip" name="Tidevann" groups={MIXED} ribbon />),
            renderToStaticMarkup(<Rail variant="strip" labels={false} name="Tidevann" groups={MIXED} ribbon />),
        ]
        for (const html of forms) {
            const place = entryOf(html, /aria-current="page"/, '</a>')
            const press = entryOf(html, /aria-pressed="true"/, '</button>')
            expect(place).not.toBe('')
            expect(place).not.toContain('bg-sidebar-accent')
            expect(place).not.toContain('text-sidebar-primary')
            expect(press).toContain('bg-sidebar-accent')
            expect(press).not.toContain('text-sidebar-primary')
        }
    })

    it('marks nothing in a ribbon while no press is on', () => {
        const folded: RailGroup[] = [
            { ...MIXED[0], entries: MIXED[0].entries.map((entry) => (entry.onSelect ? { ...entry, active: false } : entry)) },
        ]
        const html = renderToStaticMarkup(<Rail variant="strip" labels={false} name="Tidevann" groups={folded} ribbon />)
        expect(html).not.toContain('bg-sidebar-accent')
        expect(html).toContain('aria-current="page"')
        expect(html).toContain('aria-pressed="false"')
    })

    it('leaves a parent holding the place shown unmarked in a ribbon', () => {
        const nested: RailGroup[] = [
            {
                id: 'files',
                entries: [
                    {
                        id: 'harbor',
                        label: 'harbor',
                        icon: Folder,
                        entries: [{ id: 'export', label: 'nightly-export', href: '#/export', active: true }],
                    },
                ],
            },
        ]
        for (const html of [
            renderToStaticMarkup(<Rail name="Tidevann" groups={nested} collapsed ribbon />),
            renderToStaticMarkup(<Rail variant="strip" labels={false} name="Tidevann" groups={nested} ribbon />),
        ])
            expect(html).not.toContain('bg-sidebar-accent')
    })
})

describe('Rail strip without labels', () => {
    const TWO: RailGroup[] = [...GROUPS, { id: 'more', entries: [{ id: 'saved', label: 'Saved', icon: Radio, href: '#saved', count: 3 }] }]
    const strip = (props: Partial<Parameters<typeof Rail>[0]> = {}) =>
        renderToStaticMarkup(
            <Rail
                variant="strip"
                labels={false}
                name="Tidevann"
                mark="T"
                markHref="#home"
                groups={TWO}
                foot={<button type="button">ada</button>}
                {...props}
            />,
        )

    it("is the collapsed rail's width, where the labeled strip is wider", () => {
        expect(strip()).toContain('w-[calc(3.5rem+1px)]')
        expect(strip({ labels: true })).toContain('w-18')
    })

    it("draws each entry as the collapsed rail's icon tile, named by its label and drawing no label", () => {
        const html = strip()
        expect(html).toMatch(/<a [^>]*aria-label="Library"[^>]*class="[^"]*h-\(--density-row\) w-9/)
        expect(html).toMatch(/<a [^>]*aria-label="Radio"/)
        expect(html).not.toContain('>Library</span>')
        expect(html).toMatch(/<svg[^>]*class="[^"]*size-4/)
        expect(html).not.toMatch(/<svg[^>]*class="[^"]*size-5/)
    })

    it("keeps its tile as a link home, the head's size", () => {
        expect(strip()).toMatch(/<a [^>]*href="#home"[^>]*><span title="Tidevann" class="[^"]*size-8/)
    })

    it('keeps its foot, and draws no collapse control or edge', () => {
        const html = strip()
        expect(html).toContain('>ada</button>')
        expect(html).not.toContain('Collapse the navigation')
        expect(html).not.toContain('Expand the navigation')
        expect(html).not.toContain('role="separator"')
    })

    it("divides its groups with the collapsed rail's rule", () => {
        expect(strip().match(/h-\(--text-xs--line-height\)/g)).toHaveLength(1)
    })

    it('puts a count over the icon, as the collapsed rail does', () => {
        expect(strip()).toMatch(/aria-label="Saved 3"[\s\S]*?ring-sidebar[^>]*>3</)
    })

    it('has a gray count, and the critical color only for an entry that asks for it', () => {
        const counted = (countTone?: 'quiet' | 'critical') =>
            strip({
                groups: [{ id: 'more', entries: [{ id: 'saved', label: 'Saved', icon: Radio, href: '#saved', count: 3, countTone }] }],
            })
        for (const html of [counted(), counted('quiet')]) {
            expect(html).toContain('bg-muted-foreground')
            expect(html).not.toContain('bg-critical')
        }
        expect(counted('critical')).toContain('bg-critical')
        expect(counted('critical')).not.toContain('bg-muted-foreground')
    })
})

describe('the value of an entry', () => {
    const drawn = (entry: Partial<RailGroup['entries'][number]>, collapsed = false) =>
        renderToStaticMarkup(
            <Rail
                name="Main"
                collapsed={collapsed}
                groups={[{ id: 'load', entries: [{ id: 'runners', label: 'Runners', icon: Radio, href: '#runners', ...entry }] }]}
            />,
        )

    it('is quiet at the end of the row, and the label is cut before it is', () => {
        expect(drawn({ value: '75%' })).toMatch(/ml-auto shrink-0[^"]*text-muted-foreground tabular-nums[^>]*>75%</)
    })

    it('gives way to a count, and comes before the unread dot', () => {
        expect(drawn({ value: '75%', count: 3 })).not.toContain('75%')
        expect(drawn({ value: '75%', unread: true })).not.toContain('Unread')
        expect(drawn({ value: '', unread: true })).toContain('Unread')
    })

    it('is left out of a collapsed rail', () => {
        expect(drawn({ value: '75%' }, true)).not.toContain('75%')
    })
})

describe('RailTabs', () => {
    const places: RailGroup[] = [
        {
            id: 'listen',
            entries: [
                { id: 'library', label: 'Library', icon: Disc3, href: '#library', active: true },
                { id: 'radio', label: 'Radio', icon: Radio, href: '#radio', count: 3 },
                { id: 'plain', label: 'Plain', href: '#plain' },
            ],
        },
        {
            id: 'more',
            entries: [
                { id: 'more', label: 'More', icon: Radio, entries: [{ id: 'saved', label: 'Saved', href: '#saved', active: false }] },
            ],
        },
    ]

    it('holds the first places with an icon that lead somewhere, as many as it is told', () => {
        expect(railTabs(places, 4).map((entry) => entry.id)).toEqual(['library', 'radio'])
        expect(railTabs(places, 1).map((entry) => entry.id)).toEqual(['library'])
    })

    it('marks the place shown and names the bar', () => {
        const page = renderToStaticMarkup(<RailTabs groups={places} label="Places" />)
        expect(page).toContain('aria-label="Places"')
        expect(page).toMatch(/<a [^>]*href="#library"[^>]*aria-current="page"|<a [^>]*aria-current="page"[^>]*href="#library"/)
        expect(page).not.toMatch(/href="#radio"[^>]*aria-current/)
        expect(page).toContain('>3<')
        expect(page).not.toContain('Plain')
    })

    it('tells the same places from changed ones', () => {
        const again = places.map((group) => ({ ...group, entries: group.entries.map((entry) => ({ ...entry })) }))
        expect(samePlaces(places, again)).toBe(true)
        const moved = places.map((group) => ({
            ...group,
            entries: group.entries.map((entry) => ({ ...entry, active: entry.id === 'radio' })),
        }))
        expect(samePlaces(places, moved)).toBe(false)
    })
})

describe("a rail of the app's own things", () => {
    const things: RailGroup[] = [
        {
            id: 'projects',
            title: 'Projects',
            titleStyle: 'sentence',
            entries: [
                {
                    id: 'harbor',
                    label: 'harbor',
                    icon: Folder,
                    openIcon: FolderOpen,
                    entries: [{ id: 'export', label: 'nightly-export', href: '#export', active: true }],
                },
                {
                    id: 'juniper',
                    label: 'juniper',
                    icon: Folder,
                    openIcon: FolderOpen,
                    href: '#juniper',
                    entries: [{ id: 'digest', label: 'send-digest', href: '#digest' }],
                },
            ],
        },
    ]
    const page = (props: Partial<Parameters<typeof Rail>[0]> = {}) =>
        renderToStaticMarkup(<Rail name="Tidevann" groups={things} {...props} />)

    it("draws a sentence title as written at the label's size, and a caps title small and upper case", () => {
        expect(page()).toMatch(/<p class="[^"]*text-label[^"]*">Projects<\/p>/)
        const caps = renderToStaticMarkup(<Rail name="Tidevann" groups={[{ ...things[0], titleStyle: undefined }]} />)
        expect(caps).toMatch(/<p class="[^"]*uppercase[^"]*">Projects<\/p>/)
    })

    it("draws an unfolded parent's open icon in place of its chevron", () => {
        const drawn = page()
        expect(drawn).toContain('lucide-folder-open')
        expect(drawn).not.toContain('lucide-chevron-right')
    })

    it('makes the icon the fold button of a parent with a page of its own', () => {
        expect(page()).toMatch(/<button[^>]*aria-label="juniper"[^>]*aria-expanded="false"/)
    })

    it('marks the place shown with the bar by default, and with the wash alone when asked', () => {
        expect(page()).toContain('border-sidebar-primary')
        const wash = page({ activeStyle: 'wash' })
        expect(wash).not.toContain('border-sidebar-primary')
        expect(wash).toMatch(/aria-current="page"[^>]*class="[^"]*rounded-md|class="[^"]*rounded-md[^"]*"[^>]*aria-current="page"/)
    })

    it('gives an entry with a menu a more button named for it, and none to the others', () => {
        const drawn = page({
            actions: (entry) => (entry.id === 'export' ? [{ id: 'delete', label: 'Delete', onSelect: () => undefined }] : undefined),
        })
        expect(drawn).toContain('aria-label="Actions for nightly-export"')
        expect(drawn).not.toContain('Actions for harbor')
        expect(page({ actions: () => [{ id: 'gap', separator: true }] })).not.toContain('Actions for')
    })
})

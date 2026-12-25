import { Disc3, Folder, FolderOpen, Radio } from 'lucide-react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { Rail, RAIL_SIZE, RailTabs, railShows, railViewAfter, type RailBody, type RailGroup, type RailState } from './Rail'
import { railTabs, samePlaces } from './Rail.shared'
import { ShellDesktop, ShellDrawer } from './shell-context'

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
        expect(RAIL_SIZE).toEqual({ default: 240, min: 200, max: 360 })
        const html = renderToStaticMarkup(<Rail name="Tidevann" groups={GROUPS} />)
        expect(html).toContain(`${RAIL_SIZE.default}px`)
    })
})

describe("Rail's head", () => {
    const head = (html: string) => /<div[^>]*h-shell-top[^>]*>([\s\S]*?)<\/div>/.exec(html)?.[1] ?? ''
    const marked = (more: Record<string, unknown> = {}) => (
        <Rail name="Tidevann" mark="T" markHref="#/" groups={GROUPS} onCollapsedChange={() => undefined} collapseWith="mark" {...more} />
    )

    it('makes the mark the toggle that collapses an expanded rail, the name alone leading home', () => {
        const html = head(renderToStaticMarkup(marked()))
        expect(html.match(/<button/g)).toHaveLength(1)
        expect(html).toMatch(/<button[^>]*aria-label="Collapse the navigation"[^>]*>\s*<span[^>]*>T<\/span>/)
        expect(html).toMatch(/<a[^>]*href="#\/"[^>]*><span[^>]*>Tidevann<\/span><\/a>/)
    })

    it('makes the mark the toggle that expands a collapsed rail', () => {
        const html = head(renderToStaticMarkup(marked({ collapsed: true })))
        expect(html).toMatch(/<button[^>]*aria-label="Expand the navigation"/)
        expect(html).not.toContain('href="#/"')
    })

    it("collapses from a control at the head's end by default, the mark and the name one link home", () => {
        const html = head(renderToStaticMarkup(marked({ collapseWith: undefined })))
        expect(html).toMatch(
            /<a[^>]*href="#\/"[^>]*><span[^>]*>T<\/span><span[^>]*>Tidevann<\/span><\/a><button[^>]*aria-label="Collapse the navigation"/,
        )
    })

    it("folds and unfolds from one control beside a window's buttons, the mark leading home in both states", () => {
        const drawn = (collapsed: boolean) =>
            renderToStaticMarkup(
                <ShellDesktop value={{ trafficLights: true }}>{marked({ collapseWith: undefined, collapsed })}</ShellDesktop>,
            )
        const control = (html: string, name: string) => new RegExp(`<button[^>]*aria-label="${name}"[^>]*class="([^"]*)"`).exec(html)?.[1]
        const open = drawn(false)
        const shut = drawn(true)
        expect(control(open, 'Collapse the navigation')).toContain('left-(--spacing-traffic-lights)')
        expect(control(shut, 'Expand the navigation')).toBe(control(open, 'Collapse the navigation'))
        for (const html of [open, shut]) {
            expect(html.match(/<button[^>]*the navigation"/g)).toHaveLength(1)
            expect(html).toMatch(/<a[^>]*href="#\/"[^>]*><span[^>]*>T<\/span>/)
        }
    })

    it('keeps the collapse control at the end of a head with no mark', () => {
        const html = head(renderToStaticMarkup(<Rail name="Tidevann" groups={GROUPS} onCollapsedChange={() => undefined} />))
        expect(html).toMatch(/<span[^>]*>Tidevann<\/span><button[^>]*aria-label="Collapse the navigation"/)
    })

    it('links the mark with the name home where the rail never collapses, and in the drawer', () => {
        const fixed = head(renderToStaticMarkup(<Rail name="Tidevann" mark="T" markHref="#/" groups={GROUPS} />))
        expect(fixed).toMatch(/<a[^>]*href="#\/"[^>]*><span[^>]*>T<\/span><span[^>]*>Tidevann<\/span><\/a>/)
        expect(fixed).not.toContain('<button')
        const drawn = head(
            renderToStaticMarkup(<ShellDrawer value={{ close: () => undefined, label: 'Close the navigation' }}>{marked()}</ShellDrawer>),
        )
        expect(drawn).toMatch(/<a[^>]*href="#\/"[^>]*><span[^>]*>T<\/span>/)
        expect(drawn).toMatch(/<button[^>]*aria-label="Close the navigation"/)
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
        expect(strip()).toMatch(/aria-label="Saved"[\s\S]*?ring-sidebar[^>]*>3</)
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

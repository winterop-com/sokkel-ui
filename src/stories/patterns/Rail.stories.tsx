import { IconButton } from '@winterop-com/sokkel-ui/IconButton'
import { LinkProvider } from '@winterop-com/sokkel-ui/Link'
import type { Meta, StoryObj } from '@storybook/react-vite'
import {
    Bell,
    BookOpen,
    Bookmark,
    CalendarClock,
    Ellipsis,
    Files,
    FlaskConical,
    Folder,
    FolderOpen,
    House,
    Library,
    Link2,
    LayoutDashboard,
    MessagesSquare,
    PencilLine,
    Pin,
    PinOff,
    Play,
    Plus,
    Search,
    Server,
    Settings,
    SquarePen,
    Star,
    Tag,
    Trash2,
    Webhook,
    Workflow,
} from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { AccountMenu } from '@winterop-com/sokkel-ui/AccountMenu'
import { Rail, RailTabs, type RailEntry, type RailGroup } from '@winterop-com/sokkel-ui/Rail'
import { RailDrops } from '@winterop-com/sokkel-ui/RailDrops'
import { moveItem } from '@winterop-com/sokkel-ui/lib/reorder'
import { SearchField } from '@winterop-com/sokkel-ui/SearchField'
import { Shell } from '@winterop-com/sokkel-ui/Shell'
import { SubNav } from '@winterop-com/sokkel-ui/SubNav'
import { TopBar } from '@winterop-com/sokkel-ui/TopBar'
import { Tree, type TreeNode } from '@winterop-com/sokkel-ui/Tree'
import type { DataAction } from '@winterop-com/sokkel-ui/DataTable'
import { PromptDialog } from '@winterop-com/sokkel-ui/PromptDialog'
import { TooltipProvider } from '@winterop-com/sokkel-ui/primitives/tooltip'
import { routerLink } from '../fixtures/router'
import { pictureOf } from '../fixtures/portraits'
import { TidevannMark } from '../fixtures/TidevannMark'
import { Row, Stack } from '@winterop-com/sokkel-ui/Layout'

/**
 * The app's navigation down the left of the window. As a strip it is the narrow column a team chat
 * keeps on its far left, each entry an icon over its short label; expanded and collapsed it is the
 * navigation every other app uses. An entry carries a count of what waits there, or a dot for
 * something new without a number.
 */
const meta: Meta = { title: 'Patterns/Frame/Rail' }
export default meta

/** The rail at the full height of the window, as an app's shell holds it. */
function Frame({ children }: { children: ReactNode }) {
    return (
        <TooltipProvider>
            <Row gap="none" align="stretch" className="h-svh bg-background">
                {children}
            </Row>
        </TooltipProvider>
    )
}

function strip(waiting: boolean, nested = false): RailGroup[] {
    const entries: RailEntry[] = [
        { id: 'home', label: 'Home', icon: House, href: '#', active: true },
        { id: 'dms', label: 'DMs', icon: MessagesSquare, href: '#', count: waiting ? 3 : undefined },
        { id: 'activity', label: 'Activity', icon: Bell, href: '#', count: waiting ? 128 : undefined },
        { id: 'files', label: 'Files', icon: Files, href: '#', unread: waiting },
        {
            id: 'more',
            label: 'More',
            icon: Ellipsis,
            entries: nested
                ? [
                      { id: 'saved', label: 'Saved', icon: Bookmark, href: '#' },
                      { id: 'schedules', label: 'Schedules', icon: CalendarClock, href: '#' },
                      { id: 'docs', label: 'Docs', icon: BookOpen, href: '#' },
                  ]
                : undefined,
            href: nested ? undefined : '#',
        },
    ]
    return [{ id: 'places', entries }]
}

/** The foot of a strip: a button that makes something new, and the account, its avatar alone on a tile with its menu. */
const STRIP_FOOT = (
    <>
        <IconButton label="Create" variant="secondary" size="lg">
            <Plus aria-hidden />
        </IconButton>
        <AccountMenu
            name="ada"
            image={pictureOf('ada')}
            where="tidevann.example.org"
            onSettings={() => undefined}
            onSignOut={() => undefined}
        />
    </>
)

const NAV: RailGroup[] = [
    {
        id: 'operate',
        title: 'Operate',
        entries: [
            { id: 'runs', label: 'Runs', icon: Play, href: '#', active: true, count: 3 },
            { id: 'schedules', label: 'Schedules', icon: CalendarClock, href: '#' },
        ],
    },
    {
        id: 'build',
        title: 'Build',
        entries: [
            { id: 'jobs', label: 'Jobs', icon: Workflow, href: '#', unread: true },
            { id: 'services', label: 'Services', icon: Server, href: '#', count: 12 },
            { id: 'webhooks', label: 'Webhooks', icon: Webhook, href: '#' },
        ],
    },
    { id: 'learn', title: 'Learn', entries: [{ id: 'docs', label: 'Docs', icon: BookOpen, href: '#' }] },
]

/** Eighteen places in four groups, more than a collapsed rail holds at a laptop's height. */
const MANY: RailGroup[] = [
    {
        id: 'operate',
        title: 'Operate',
        entries: [
            { id: 'runs', label: 'Runs', icon: Play, href: '#', active: true, count: 3 },
            { id: 'schedules', label: 'Schedules', icon: CalendarClock, href: '#' },
            { id: 'activity', label: 'Activity', icon: Bell, href: '#', count: 12 },
            { id: 'dashboards', label: 'Dashboards', icon: LayoutDashboard, href: '#' },
        ],
    },
    {
        id: 'build',
        title: 'Build',
        entries: [
            { id: 'jobs', label: 'Jobs', icon: Workflow, href: '#', unread: true },
            { id: 'services', label: 'Services', icon: Server, href: '#' },
            { id: 'webhooks', label: 'Webhooks', icon: Webhook, href: '#' },
            { id: 'experiments', label: 'Experiments', icon: FlaskConical, href: '#' },
            { id: 'tags', label: 'Tags', icon: Tag, href: '#' },
        ],
    },
    {
        id: 'projects',
        title: 'Projects',
        entries: [
            { id: 'harbor', label: 'harbor', icon: Folder, href: '#' },
            { id: 'juniper', label: 'juniper', icon: Folder, href: '#' },
            { id: 'larkspur', label: 'larkspur', icon: Folder, href: '#' },
        ],
    },
    {
        id: 'library',
        title: 'Library',
        entries: [
            { id: 'docs', label: 'Docs', icon: BookOpen, href: '#' },
            { id: 'library', label: 'Library', icon: Library, href: '#' },
            { id: 'saved', label: 'Saved', icon: Bookmark, href: '#' },
            { id: 'pinned', label: 'Pinned', icon: Pin, href: '#' },
            { id: 'messages', label: 'Messages', icon: MessagesSquare, href: '#', count: 5 },
            { id: 'trash', label: 'Trash', icon: Trash2, href: '#' },
        ],
    },
]

/** The navigation with a line under each place saying what it holds. */
const DESCRIBED: RailGroup[] = [
    {
        id: 'places',
        entries: [
            { id: 'overview', label: 'Overview', description: 'What needs a look today', icon: LayoutDashboard, href: '#' },
            { id: 'runs', label: 'Runs', description: 'Every run, newest first', icon: Play, href: '#', active: true, count: 3 },
            { id: 'schedules', label: 'Schedules', description: 'When each job starts', icon: CalendarClock, href: '#' },
            { id: 'jobs', label: 'Jobs', description: 'Steps and their settings', icon: Workflow, href: '#', unread: true },
            {
                id: 'services',
                label: 'Services',
                description: 'The api, the worker and the scheduler, and how each one answers',
                icon: Server,
                href: '#',
            },
            { id: 'docs', label: 'Docs', description: 'How Tidevann works', icon: BookOpen, href: '#' },
        ],
    },
]

/** The navigation with parents: Evaluate folds its pages with Compare active, and Services leads to its own page beside its fold. */
const NESTED: RailGroup[] = [
    {
        id: 'operate',
        title: 'Operate',
        entries: [
            { id: 'overview', label: 'Overview', icon: LayoutDashboard, href: '#' },
            { id: 'runs', label: 'Runs', icon: Play, href: '#', count: 3 },
            {
                id: 'evaluate',
                label: 'Evaluate',
                icon: FlaskConical,
                entries: [
                    { id: 'summary', label: 'Summary', href: '#' },
                    { id: 'compare', label: 'Compare', href: '#', active: true },
                    { id: 'benchmarks', label: 'Benchmarks', href: '#', count: 2 },
                ],
            },
            { id: 'schedules', label: 'Schedules', icon: CalendarClock, href: '#' },
        ],
    },
    {
        id: 'build',
        title: 'Build',
        entries: [
            { id: 'jobs', label: 'Jobs', icon: Workflow, href: '#', unread: true },
            {
                id: 'services',
                label: 'Services',
                icon: Server,
                href: '#',
                entries: [
                    { id: 'api', label: 'api', href: '#' },
                    { id: 'worker', label: 'worker', href: '#' },
                    { id: 'scheduler', label: 'scheduler', href: '#' },
                ],
            },
            { id: 'webhooks', label: 'Webhooks', icon: Webhook, href: '#' },
        ],
    },
]

/** A rail of text alone: no icons, Evaluate unfolded with its pages indented under its label, and Jobs active. */
const TEXT: RailGroup[] = [
    {
        id: 'work',
        entries: [
            { id: 'overview', label: 'Overview', href: '#' },
            { id: 'runs', label: 'Runs', href: '#' },
            {
                id: 'evaluate',
                label: 'Evaluate',
                entries: [
                    { id: 'summary', label: 'Summary', href: '#' },
                    { id: 'compare', label: 'Compare', href: '#' },
                    { id: 'benchmarks', label: 'Benchmarks', href: '#' },
                ],
            },
            { id: 'schedules', label: 'Schedules', href: '#' },
            { id: 'models', label: 'Models', href: '#' },
            { id: 'jobs', label: 'Jobs', href: '#', active: true },
        ],
    },
]

/** Each project with its jobs under it, as the rail's body draws them on Jobs. */
const PROJECT_JOBS: TreeNode[] = [
    { id: 'harbor', label: 'harbor', jobs: ['nightly-export', 'sync-inventory', 'rebuild-index'] },
    { id: 'juniper', label: 'juniper', jobs: ['send-digest', 'import-orders', 'nightly-export'] },
    { id: 'larkspur', label: 'larkspur', jobs: ['rebuild-index', 'send-digest'] },
].map((project) => ({
    id: project.id,
    label: project.label,
    meta: project.jobs.length,
    children: project.jobs.map((job) => ({ id: `${project.id}/${job}`, label: job })),
}))

/** The navigation with its places marked by the one shown. */
const navAt = (place: string): RailGroup[] =>
    NAV.map((group) => ({
        ...group,
        entries: group.entries.map((entry) => ({ ...entry, href: `#${entry.id}`, active: entry.id === place })),
    }))

/**
 * The rail holding content of the app's own on Jobs: a tree of the projects and their jobs with its
 * search, in place of the places, under All places, which shows the places again. A place chosen
 * there leaves Jobs, and Jobs brings the tree back.
 */
function BodyRail({ above = false }: { above?: boolean }) {
    const [place, setPlace] = useState('jobs')
    const [query, setQuery] = useState('')
    const [job, setJob] = useState('harbor/rebuild-index')
    return (
        <Frame>
            <LinkProvider render={routerLink((href) => setPlace(href.slice(1)))}>
                <Rail
                    mark={<TidevannMark />}
                    name="Tidevann"
                    groups={navAt(place)}
                    onCollapsedChange={() => undefined}
                    body={
                        place === 'jobs'
                            ? {
                                  title: 'Jobs',
                                  places: above ? 'above' : 'behind',
                                  search: <SearchField value={query} onValueChange={setQuery} />,
                                  content: (
                                      <Tree
                                          label="Jobs"
                                          nodes={PROJECT_JOBS}
                                          query={query}
                                          selected={[job]}
                                          onSelectedChange={([id]) => {
                                              if (id !== undefined) setJob(id)
                                          }}
                                          defaultExpanded={['harbor', 'juniper']}
                                      />
                                  ),
                              }
                            : undefined
                    }
                    foot={<AccountMenu name="ada" where="tidevann.example.org" onSettings={() => undefined} />}
                />
            </LinkProvider>
        </Frame>
    )
}

/** The labeled strip: the workspace's tile at the top, each place an icon over its label with Home on a soft wash, and the foot's create button and account. */
export const Strip: StoryObj = {
    render: () => (
        <Frame>
            <Rail variant="strip" mark={<TidevannMark className="size-5" />} name="Tidevann" groups={strip(false)} foot={STRIP_FOOT} />
        </Frame>
    ),
}

/** The strip with what waits: a small count at an icon's upper corner, clear of the icon and the column's edge, from one digit to 99+, and a dot for Files, new without a number. */
export const Counts: StoryObj = {
    render: () => (
        <Frame>
            <Rail variant="strip" mark={<TidevannMark className="size-5" />} name="Tidevann" groups={strip(true)} foot={STRIP_FOOT} />
        </Frame>
    ),
}

/**
 * The rail's places as a phone's tab bar along the foot of the window, each its icon over its label,
 * Home shown on the accent's wash, with the counts and the dot at the icons' corners. `Shell` draws it
 * from the rail's own groups with `phoneNav="tabs"`.
 */
export const Tabs: StoryObj = {
    globals: { viewport: { value: 'w390', isRotated: false } },
    render: () => (
        <Stack gap="none" justify="end" className="h-svh bg-background">
            <RailTabs groups={strip(true)} count={5} label="Places" />
        </Stack>
    ),
}

/** The strip with a parent: More opens its places in a flyout beside the column. */
export const StripFlyout: StoryObj = {
    name: 'Strip flyout',
    render: () => (
        <Frame>
            <Rail
                variant="strip"
                mark={<TidevannMark className="size-5" />}
                name="Tidevann"
                groups={strip(false, true)}
                foot={STRIP_FOOT}
                defaultFlyout="more"
            />
        </Frame>
    ),
}

/** The columns a ribbon switches between, each listing a few of the project's documents. */
const RIBBON = [
    { id: 'files', label: 'Files', icon: Files, items: ['harbor', 'juniper', 'larkspur'] },
    { id: 'search', label: 'Search', icon: Search, items: ['nightly-export', 'sync-inventory'] },
    { id: 'starred', label: 'Starred', icon: Star, items: ['rebuild-index'] },
    { id: 'links', label: 'Links', icon: Link2, items: ['send-digest', 'import-orders'] },
] as const

function RibbonRail() {
    const [shown, setShown] = useState<string | null>('files')
    const column = RIBBON.find((one) => one.id === shown)
    const groups: RailGroup[] = [
        { id: 'home', entries: [{ id: 'home', label: 'Home', icon: House, href: '#', active: true }] },
        {
            id: 'columns',
            entries: RIBBON.map(({ id, label, icon }) => ({
                id,
                label,
                icon,
                active: id === shown,
                onSelect: () => setShown(id === shown ? null : id),
            })),
        },
        { id: 'settings', entries: [{ id: 'settings', label: 'Settings', icon: Settings, href: '#' }] },
    ]
    return (
        <Frame>
            <Rail variant="strip" mark={<TidevannMark className="size-5" />} name="Tidevann" groups={groups} />
            {column !== undefined && (
                <SubNav title={column.label}>
                    <Tree label={column.label} nodes={column.items.map((item) => ({ id: item, label: item }))} />
                </SubNav>
            )}
        </Frame>
    )
}

/**
 * The strip with presses among its places: Home and Settings are places, and the entries between
 * them are presses that show their column beside the strip without changing the address. Home, the
 * place shown, wears the accent wash; the pressed entry wears the accent on its icon alone, so the
 * two never read as two current places. Pressing the shown one again folds the column away. An
 * editor whose presses fold a sidebar marks the presses alone, as Editor ribbon shows.
 */
export const Ribbon: StoryObj = { render: () => <RibbonRail /> }

/** The foot of an icon strip: a button that makes something new, and the account at the collapsed rail's size. */
const ICON_FOOT = (
    <>
        <IconButton label="Create">
            <Plus aria-hidden />
        </IconButton>
        <AccountMenu
            name="ada"
            image={pictureOf('ada')}
            where="tidevann.example.org"
            onSettings={() => undefined}
            onSignOut={() => undefined}
        />
    </>
)

function IconStripRail() {
    const [shown, setShown] = useState<string | null>('files')
    const column = RIBBON.find((one) => one.id === shown)
    const groups: RailGroup[] = [
        { id: 'home', entries: [{ id: 'home', label: 'Home', icon: House, href: '#', active: true }] },
        {
            id: 'columns',
            entries: RIBBON.map(({ id, label, icon }) => ({
                id,
                label,
                icon,
                active: id === shown,
                count: id === 'starred' ? 3 : undefined,
                onSelect: () => setShown(id === shown ? null : id),
            })),
        },
        { id: 'settings', entries: [{ id: 'settings', label: 'Settings', icon: Settings, href: '#' }] },
    ]
    return (
        <TooltipProvider>
            <Shell
                rail={
                    <Rail
                        variant="strip"
                        labels={false}
                        mark={<TidevannMark />}
                        name="Tidevann"
                        markHref="#"
                        groups={groups}
                        foot={ICON_FOOT}
                    />
                }
                top={<TopBar trail={[{ label: 'harbor', href: '#' }, { label: column?.label ?? 'Home' }]} onSearch={() => undefined} />}
            >
                <Row gap="none" align="stretch" className="h-full min-h-0">
                    {column !== undefined && (
                        <SubNav title={column.label}>
                            <Tree label={column.label} nodes={column.items.map((item) => ({ id: item, label: item }))} />
                        </SubNav>
                    )}
                </Row>
            </Shell>
        </TooltipProvider>
    )
}

/**
 * The strip without its labels (`labels={false}`), beside the top bar and a column of the app's
 * own: the collapsed rail's size, each entry its icon alone with its label in the tooltip, the
 * groups divided by the collapsed rail's rule. The tile leads home and the foot keeps its create
 * button and the account; the strip never collapses or resizes.
 */
export const IconStrip: StoryObj = { name: 'Icon strip', render: () => <IconStripRail /> }

/**
 * The icon strip with more places than its height holds: the column scrolls by wheel, touch and
 * keyboard without a scroll bar and never sideways, its edges fading where more waits above or below.
 */
export const IconStripOverflow: StoryObj = {
    name: 'Icon strip overflow',
    render: () => (
        <Frame>
            <Rail variant="strip" labels={false} mark={<TidevannMark />} name="Tidevann" markHref="#" groups={MANY} foot={ICON_FOOT} />
        </Frame>
    ),
}

/** The sidebars an editor's ribbon switches between. */
const EDITOR: { id: string; label: string; icon: typeof Files; nodes: TreeNode[] }[] = [
    {
        id: 'pages',
        label: 'Pages',
        icon: Files,
        nodes: [
            {
                id: 'runbooks',
                label: 'Runbooks',
                children: [
                    { id: 'nightly-export', label: 'Nightly export' },
                    { id: 'sync-inventory', label: 'Sync inventory' },
                    { id: 'rebuild-index', label: 'Rebuild index' },
                ],
            },
            {
                id: 'services',
                label: 'Services',
                children: [
                    { id: 'api', label: 'api' },
                    { id: 'worker', label: 'worker' },
                ],
            },
            { id: 'send-digest', label: 'Send digest' },
        ],
    },
    {
        id: 'search',
        label: 'Search',
        icon: Search,
        nodes: [
            { id: 'nightly-export', label: 'Nightly export', meta: '4' },
            { id: 'import-orders', label: 'Import orders', meta: '1' },
        ],
    },
    {
        id: 'tags',
        label: 'Tags',
        icon: Tag,
        nodes: [
            { id: 'harbor', label: 'harbor', meta: '12' },
            { id: 'juniper', label: 'juniper', meta: '7' },
            { id: 'larkspur', label: 'larkspur', meta: '3' },
        ],
    },
]

function EditorRibbonRail() {
    const [shown, setShown] = useState('pages')
    const [open, setOpen] = useState(true)
    const [query, setQuery] = useState('export')
    const column = EDITOR.find((one) => one.id === shown) ?? EDITOR[0]
    const groups: RailGroup[] = [
        { id: 'home', entries: [{ id: 'home', label: 'Home', icon: House, href: '#', active: true }] },
        {
            id: 'sidebars',
            entries: EDITOR.map(({ id, label, icon }) => ({
                id,
                label,
                icon,
                active: open && id === shown,
                // The pressed one folds the sidebar; another shows its own, opening it at its last width.
                onSelect: () => {
                    setOpen(!(open && id === shown))
                    setShown(id)
                },
            })),
        },
    ]
    return (
        <TooltipProvider>
            <Shell
                rail={
                    <Rail
                        variant="strip"
                        labels={false}
                        ribbon
                        mark={<TidevannMark />}
                        name="Tidevann"
                        markHref="#"
                        groups={groups}
                        foot={ICON_FOOT}
                    />
                }
                top={<TopBar trail={[{ label: 'harbor', href: '#' }, { label: 'Nightly export' }]} onSearch={() => undefined} />}
            >
                <Row gap="none" align="stretch" className="h-full min-h-0">
                    <SubNav
                        title={column.id === 'search' ? undefined : column.label}
                        label={column.label}
                        search={
                            column.id === 'search' ? <SearchField value={query} onValueChange={setQuery} placeholder="Search" /> : undefined
                        }
                        from="md"
                        open={open}
                        onOpenChange={setOpen}
                    >
                        <Tree label={column.label} nodes={column.nodes} selected={['nightly-export']} defaultExpanded={['runbooks']} />
                    </SubNav>
                </Row>
            </Shell>
        </TooltipProvider>
    )
}

/**
 * An editor's ribbon (`ribbon`): the icon strip whose presses, Pages, Search and Tags, switch the
 * sidebar beside it, with Home, a place, among them. The presses carry the selection: Pages, pressed,
 * wears the wash, and Home, the place shown, is not marked, though it still says it is the current
 * page to a screen reader. Pressing Pages again folds the sidebar and leaves nothing marked. The
 * sidebar folds by its edge too: dragged well past its narrowest it fades, and released there it
 * folds, the left arrow on its edge at the narrowest doing the same; its press brings it back at
 * the width it had.
 */
export const EditorRibbon: StoryObj = { name: 'Editor ribbon', render: () => <EditorRibbonRail /> }

/** The navigation, collapsing and expanding as it is asked to, its mark and name a link home. */
function Navigation({ collapsed: start, collapseWith }: { collapsed: boolean; collapseWith?: 'button' | 'mark' }) {
    const [collapsed, setCollapsed] = useState(start)
    return (
        <Frame>
            <Rail
                mark={<TidevannMark />}
                name="Tidevann"
                markHref="#"
                groups={NAV}
                collapsed={collapsed}
                onCollapsedChange={setCollapsed}
                collapseWith={collapseWith}
                foot={<AccountMenu name="ada" where="tidevann.example.org" collapsed={collapsed} onSettings={() => undefined} />}
            />
        </Frame>
    )
}

/**
 * The navigation collapsed to icons, for comparison: counts over the icons and a dot on Jobs, each
 * entry named in a tooltip. The mark expands it; so does pulling its right edge outward, the rail
 * following the pointer and keeping the width it is let go at, and Enter or the right arrow on the
 * edge.
 */
export const Collapsed: StoryObj = { render: () => <Navigation collapsed /> }

/**
 * The collapsed rail with more places than its height holds, eighteen in four groups: the column
 * scrolls by wheel, touch and keyboard without a scroll bar and never sideways, each entry keeping
 * its width, and its edges fade where more waits above or below.
 */
export const CollapsedOverflow: StoryObj = {
    name: 'Collapsed overflow',
    render: () => (
        <Frame>
            <Rail
                mark={<TidevannMark />}
                name="Tidevann"
                markHref="#"
                groups={MANY}
                collapsed
                onCollapsedChange={() => undefined}
                foot={<AccountMenu name="ada" where="tidevann.example.org" collapsed onSettings={() => undefined} />}
            />
        </Frame>
    ),
}

/**
 * The navigation expanded, for comparison: titled groups, the active entry's accent bar, counts at
 * the rows' ends and a dot on Jobs. The mark and the name are a link to the app's home.
 */
export const Expanded: StoryObj = { render: () => <Navigation collapsed={false} /> }

/**
 * The mark as the one toggle (`collapseWith="mark"`): expanded, the mark collapses the rail and shows
 * the collapse icon under the pointer, the name alone leads home, and no button stands at the head's
 * end; collapsed, the mark expands it again.
 */
export const MarkToggle: StoryObj = { name: 'Mark toggle', render: () => <Navigation collapsed={false} collapseWith="mark" /> }

/** Each place with a second line saying what it holds, Runs active with its count level with the label, and Services' line wrapping in a narrow rail. */
export const Described: StoryObj = {
    render: () => (
        <Frame>
            <Rail
                mark={<TidevannMark />}
                name="Tidevann"
                groups={DESCRIBED}
                onCollapsedChange={() => undefined}
                foot={<AccountMenu name="ada" where="tidevann.example.org" onSettings={() => undefined} />}
            />
        </Frame>
    ),
}

/** Parents in the expanded rail: Evaluate holds the active Compare and starts unfolded, its pages lined up under its label; Services has a page of its own, so only its chevron folds it. */
export const Nested: StoryObj = {
    render: () => (
        <Frame>
            <Rail
                mark={<TidevannMark />}
                name="Tidevann"
                groups={NESTED}
                onCollapsedChange={() => undefined}
                foot={<AccountMenu name="ada" where="tidevann.example.org" onSettings={() => undefined} />}
            />
        </Frame>
    ),
}

/** A rail without icons, its labels lined up as text: Evaluate unfolded with its pages indented under it, and Jobs active. */
export const TextOnly: StoryObj = {
    name: 'Text only',
    render: () => (
        <Frame>
            <Rail
                mark={<TidevannMark />}
                name="Tidevann"
                groups={TEXT}
                defaultExpanded={['evaluate']}
                onCollapsedChange={() => undefined}
                foot={<AccountMenu name="ada" where="tidevann.example.org" onSettings={() => undefined} />}
            />
        </Frame>
    ),
}

/** Parents in the collapsed rail: Evaluate wears the accent for the active Compare, and its flyout lists its pages. */
export const NestedCollapsed: StoryObj = {
    name: 'Nested collapsed',
    render: () => (
        <Frame>
            <Rail
                mark={<TidevannMark />}
                name="Tidevann"
                groups={NESTED}
                collapsed
                onCollapsedChange={() => undefined}
                defaultFlyout="evaluate"
                foot={<AccountMenu name="ada" where="tidevann.example.org" collapsed onSettings={() => undefined} />}
            />
        </Frame>
    ),
}

/** The navigation's groups with their titles as written, at the size of an entry's label. */
const SENTENCE: RailGroup[] = NAV.map((group) => ({ ...group, titleStyle: 'sentence' }))

/**
 * Group titles in sentence case at the label's size (`titleStyle: 'sentence'`), for a rail that lists
 * the app's own things rather than its sections; collapsed, each is the same rule as a small title.
 */
export const SentenceTitles: StoryObj = {
    name: 'Sentence titles',
    render: () => (
        <Frame>
            <Rail
                mark={<TidevannMark />}
                name="Tidevann"
                groups={SENTENCE}
                onCollapsedChange={() => undefined}
                foot={<AccountMenu name="ada" where="tidevann.example.org" onSettings={() => undefined} />}
            />
        </Frame>
    ),
}

/** Projects as folders that open: harbor folds on a press on its row, juniper has a page of its own and folds by its icon. */
const FOLDERS: RailGroup[] = [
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
                entries: [
                    { id: 'harbor/nightly-export', label: 'nightly-export', href: '#' },
                    { id: 'harbor/sync-inventory', label: 'sync-inventory', href: '#', active: true },
                ],
            },
            {
                id: 'juniper',
                label: 'juniper',
                icon: Folder,
                openIcon: FolderOpen,
                href: '#',
                entries: [
                    { id: 'juniper/send-digest', label: 'send-digest', href: '#' },
                    { id: 'juniper/import-orders', label: 'import-orders', href: '#' },
                ],
            },
            {
                id: 'larkspur',
                label: 'larkspur',
                icon: Folder,
                openIcon: FolderOpen,
                entries: [{ id: 'larkspur/rebuild-index', label: 'rebuild-index', href: '#' }],
            },
        ],
    },
]

/**
 * Parents with an open icon (`openIcon`): a folder that opens in place of the chevron. harbor holds
 * the active entry and starts open; juniper, with a page of its own, folds by a press on its icon,
 * which is a button of its own, and larkspur by a press anywhere on its row.
 */
export const OpenIcons: StoryObj = {
    name: 'Open icons',
    render: () => (
        <Frame>
            <Rail
                mark={<TidevannMark />}
                name="Tidevann"
                groups={FOLDERS}
                defaultExpanded={['juniper']}
                onCollapsedChange={() => undefined}
                foot={<AccountMenu name="ada" where="tidevann.example.org" onSettings={() => undefined} />}
            />
        </Frame>
    ),
}

/** A place's menu: rename and delete, the app's own work. */
const placeMenu = (): DataAction[] => [
    { id: 'rename', label: 'Rename', icon: <PencilLine />, onSelect: () => undefined },
    { id: 'gap', separator: true },
    { id: 'delete', label: 'Delete', icon: <Trash2 />, destructive: true, onSelect: () => undefined },
]

/**
 * A menu on each entry (`actions`): a more button at the row's end while the row is pointed at or
 * has keyboard focus, standing over its count, and the same menu on a right-click. Tab reaches the
 * button after its entry, and it is named for the entry ("Actions for Runs").
 */
export const EntryMenus: StoryObj = {
    name: 'Entry menus',
    render: () => (
        <Frame>
            <Rail
                mark={<TidevannMark />}
                name="Tidevann"
                groups={NAV}
                actions={placeMenu}
                onCollapsedChange={() => undefined}
                foot={<AccountMenu name="ada" where="tidevann.example.org" onSettings={() => undefined} />}
            />
        </Frame>
    ),
}

/** The place shown on its wash alone, without the bar at its start (`activeStyle="wash"`), the corners rounded all round. */
export const ActiveWash: StoryObj = {
    name: 'Active wash',
    render: () => (
        <Frame>
            <Rail
                mark={<TidevannMark />}
                name="Tidevann"
                groups={NAV}
                activeStyle="wash"
                onCollapsedChange={() => undefined}
                foot={<AccountMenu name="ada" where="tidevann.example.org" onSettings={() => undefined} />}
            />
        </Frame>
    ),
}

const BOARDS: RailEntry[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard, href: '#/d/overview', active: true },
    { id: 'harbor', label: 'harbor exports', icon: LayoutDashboard, href: '#/d/harbor' },
    { id: 'juniper', label: 'juniper sync', icon: LayoutDashboard, href: '#/d/juniper' },
    { id: 'larkspur', label: 'larkspur index', icon: LayoutDashboard, href: '#/d/larkspur' },
]

/**
 * Dashboards the reader puts in order in the rail: inside a `RailDrops`, a dashboard's row drags to
 * another place in its group, the others moving aside, and Alt (Option) with the up and down arrows
 * moves the focused one a place. A press that does not move still opens the dashboard.
 */
export const Reordered: StoryObj = {
    render: function Render() {
        const [boards, setBoards] = useState(BOARDS)
        const groups: RailGroup[] = [
            { id: 'home', entries: [{ id: 'home', label: 'Home', icon: House, href: '#/' }] },
            { id: 'boards', title: 'Dashboards', entries: boards, onReorder: (from, to) => setBoards(moveItem(boards, from, to)) },
        ]
        return (
            <RailDrops>
                <Frame>
                    <Rail
                        mark={<TidevannMark />}
                        name="Tidevann"
                        markHref="#"
                        groups={groups}
                        foot={<AccountMenu name="ada" where="tidevann.example.org" onSettings={() => undefined} />}
                    />
                </Frame>
            </RailDrops>
        )
    },
}

/**
 * Content of the app's own in the rail's body: on Jobs the rail holds a tree of the projects and
 * their jobs, its search standing still over it, under All places, the row that shows every place
 * again. The head, the width, the edge and the foot stay; collapsed, the rail draws the places'
 * icons, since a tree has no icon form.
 */
export const Body: StoryObj = { render: () => <BodyRail /> }

/**
 * The same tree under the places rather than in their place: every place stays in view over the
 * tree, with no row between them, as an app with a few places and one tree keeps them.
 */
export const PlacesAbove: StoryObj = { name: 'Places above', render: () => <BodyRail above /> }

/** One conversation in a sidebar of the app's own things. */
interface Talk {
    id: string
    label: string
    project?: string
    pinned?: boolean
}

const TALKS: Talk[] = [
    { id: 'export-failures', label: 'Why nightly-export failed', pinned: true },
    { id: 'release-steps', label: 'Release steps for the worker', pinned: true },
    { id: 'harbor-sync', label: 'sync-inventory over the weekend', project: 'harbor' },
    { id: 'harbor-index', label: 'rebuild-index timings', project: 'harbor' },
    { id: 'juniper-digest', label: 'send-digest wording', project: 'juniper' },
    { id: 'larkspur-orders', label: 'import-orders field mapping', project: 'larkspur' },
    { id: 'scheduler-drift', label: 'Scheduler clock drift' },
    { id: 'api-limits', label: 'Rate limits on the api' },
    { id: 'queued-runs', label: 'Runs stuck in queued' },
]

const PROJECTS = ['harbor', 'juniper', 'larkspur']

/**
 * A chat app's sidebar as the rail: a few places at the top, then the app's own things under
 * sentence-case titles, pinned conversations, projects as folders that open with their conversations
 * under them, and the recent ones. The conversation shown wears the wash alone, with no bar, and each
 * conversation and project has a menu from its more button or a right-click: pin, rename and delete,
 * each doing what it says.
 */
export const ChatSidebar: StoryObj = {
    name: 'Chat sidebar',
    render: function Render() {
        const [talks, setTalks] = useState(TALKS)
        const [projects, setProjects] = useState(PROJECTS)
        const [shown, setShown] = useState('harbor-sync')
        const [renaming, setRenaming] = useState<{ id: string; label: string } | null>(null)
        const talk = (one: Talk): RailEntry => ({ id: one.id, label: one.label, href: `#${one.id}`, active: one.id === shown })
        const groups: RailGroup[] = [
            {
                id: 'places',
                entries: [
                    { id: 'new', label: 'New conversation', icon: SquarePen, href: '#new', active: shown === 'new' },
                    { id: 'search', label: 'Search', icon: Search, href: '#search', active: shown === 'search' },
                    { id: 'library', label: 'Library', icon: Library, href: '#library', active: shown === 'library' },
                ],
            },
            { id: 'pinned', title: 'Pinned', titleStyle: 'sentence', entries: talks.filter((one) => one.pinned).map(talk) },
            {
                id: 'projects',
                title: 'Projects',
                titleStyle: 'sentence',
                entries: projects.map((project) => ({
                    id: `project:${project}`,
                    label: project,
                    icon: Folder,
                    openIcon: FolderOpen,
                    entries: talks.filter((one) => one.project === project && one.pinned !== true).map(talk),
                })),
            },
            {
                id: 'recent',
                title: 'Recent',
                titleStyle: 'sentence',
                entries: talks.filter((one) => one.project === undefined && one.pinned !== true).map(talk),
            },
        ]
        const remove = (id: string) => setTalks((all) => all.filter((one) => one.id !== id))
        const actions = (entry: RailEntry): DataAction[] | undefined => {
            if (entry.id.startsWith('project:')) {
                const project = entry.id.slice('project:'.length)
                return [
                    {
                        id: 'rename',
                        label: 'Rename',
                        icon: <PencilLine />,
                        onSelect: () => setRenaming({ id: entry.id, label: entry.label }),
                    },
                    { id: 'gap', separator: true },
                    {
                        id: 'delete',
                        label: 'Delete',
                        icon: <Trash2 />,
                        destructive: true,
                        onSelect: () => {
                            setProjects((all) => all.filter((one) => one !== project))
                            setTalks((all) => all.filter((one) => one.project !== project))
                        },
                    },
                ]
            }
            const one = talks.find((each) => each.id === entry.id)
            if (one === undefined) return undefined
            return [
                {
                    id: 'pin',
                    label: one.pinned === true ? 'Unpin' : 'Pin',
                    icon: one.pinned === true ? <PinOff /> : <Pin />,
                    onSelect: () =>
                        setTalks((all) => all.map((each) => (each.id === one.id ? { ...each, pinned: one.pinned !== true } : each))),
                },
                { id: 'rename', label: 'Rename', icon: <PencilLine />, onSelect: () => setRenaming({ id: one.id, label: one.label }) },
                { id: 'gap', separator: true },
                { id: 'delete', label: 'Delete', icon: <Trash2 />, destructive: true, onSelect: () => remove(one.id) },
            ]
        }
        const rename = (label: string) => {
            if (renaming === null) return
            if (renaming.id.startsWith('project:')) {
                const before = renaming.id.slice('project:'.length)
                setProjects((all) => all.map((one) => (one === before ? label : one)))
                setTalks((all) => all.map((one) => (one.project === before ? { ...one, project: label } : one)))
            } else setTalks((all) => all.map((one) => (one.id === renaming.id ? { ...one, label } : one)))
            setRenaming(null)
        }
        return (
            <Frame>
                <LinkProvider render={routerLink((href) => setShown(href.slice(1)))}>
                    <Rail
                        mark={<TidevannMark />}
                        name="Tidevann"
                        markHref="#new"
                        groups={groups}
                        activeStyle="wash"
                        actions={actions}
                        onCollapsedChange={() => undefined}
                        foot={<AccountMenu name="ada" where="tidevann.example.org" onSettings={() => undefined} />}
                    />
                </LinkProvider>
                <PromptDialog
                    open={renaming !== null}
                    onOpenChange={(open) => {
                        if (!open) setRenaming(null)
                    }}
                    title="Rename"
                    label="Name"
                    defaultValue={renaming?.label}
                    onSubmit={rename}
                />
            </Frame>
        )
    },
}

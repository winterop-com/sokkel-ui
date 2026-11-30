import { AccountMenu } from '@winterop-com/sokkel-ui/AccountMenu'
import type { PaletteGroup } from '@winterop-com/sokkel-ui/CommandPalette'
import { NotFound } from '@winterop-com/sokkel-ui/NotFound'
import { PageState } from '@winterop-com/sokkel-ui/PageState'
import { Rail, type RailEntry, type RailGroup } from '@winterop-com/sokkel-ui/Rail'
import { Page, Shell } from '@winterop-com/sokkel-ui/Shell'
import { StatusItem, StatusLine } from '@winterop-com/sokkel-ui/StatusLine'
import { TopBar } from '@winterop-com/sokkel-ui/TopBar'
import { useOverlayRoute } from '@winterop-com/sokkel-ui/hooks/use-overlay-route'
import { useStore } from '@winterop-com/sokkel-ui/hooks/use-store'
import { placeCommands } from '@winterop-com/sokkel-ui/lib/commands'
import { Toaster, toast } from '@winterop-com/sokkel-ui/primitives/toast'
import { TooltipProvider } from '@winterop-com/sokkel-ui/primitives/tooltip'
import {
    BookOpenText,
    Boxes,
    BriefcaseBusiness,
    FileSearch,
    FolderOpen,
    History,
    LayoutDashboard,
    Map as MapIcon,
    Network,
    Pause,
    Play,
    Plus,
    Radar,
    Scale,
    Search as SearchIcon,
    Settings as SettingsIcon,
} from 'lucide-react'
import { useEffect, useState } from 'react'

import { savingNote, useSaving } from 'tidevann-shared/backend'
import { APPEARANCE, settingsSection, useFrame } from 'tidevann-shared/frame'
import { TidevannMark } from 'tidevann-shared/mark'
import { go } from 'tidevann-shared/router'
import { caseView, DeskProvider, seen, useDesk } from './desk'
import { formatAgo } from './format'
import { ME } from './model'
import { NewCaseDialog } from './parts/dialogs'
import { Cases } from './pages/Cases'
import { Entities, EntityPanel } from './pages/Entities'
import { CapturePanel, Evidence } from './pages/Evidence'
import { Graph } from './pages/Graph'
import { MapPage } from './pages/MapPage'
import { Notes } from './pages/Notes'
import { Overview } from './pages/Overview'
import { Report } from './pages/Report'
import { Search } from './pages/Search'
import { Settings } from './pages/Settings'
import { Sources } from './pages/Sources'
import { TimelinePage } from './pages/TimelinePage'
import { routeOf, searchDesk } from './search'
import { setSettings } from './settings'
import { CARRIED } from './themes'

/** The sections of a case, in the order the rail lists them; the overview is the case's own address. */
const SECTIONS = [
    { id: '', label: 'Overview', icon: LayoutDashboard },
    { id: 'entities', label: 'Entities', icon: Boxes },
    { id: 'evidence', label: 'Evidence', icon: FileSearch },
    { id: 'graph', label: 'Graph', icon: Network },
    { id: 'timeline', label: 'Timeline', icon: History },
    { id: 'map', label: 'Map', icon: MapIcon },
    { id: 'notes', label: 'Notes', icon: BookOpenText },
    { id: 'sources', label: 'Sources', icon: Radar },
    { id: 'report', label: 'Report', icon: Scale },
] as const

type Section = (typeof SECTIONS)[number]['id']

const SECTION_IDS: readonly string[] = SECTIONS.map((section) => section.id)

/** Tells in the corner what a collector saw happen, with a way to it. */
function Notices() {
    const desk = useDesk()
    const event = useStore(seen)
    useEffect(() => {
        if (event === null) return
        seen.set(null)
        if (!desk.options.notify) return
        const caseName = desk.cases.find((row) => row.id === event.case)?.name ?? event.case
        toast.add({
            title: event.title,
            description: `${caseName}: ${event.detail}`,
            timeout: 6000,
            ...(event.capture === undefined
                ? {}
                : { actionProps: { children: 'Open', onClick: () => go(`/cases/${event.case}/evidence/${event.capture ?? ''}`) } }),
        })
    }, [event, desk.options.notify, desk.cases])
    return null
}

/** The workbench inside the shell: the cases in the rail, the palette, the foot strip, and the page the route names. */
function Workbench({ frame }: { frame: ReturnType<typeof useFrame> }) {
    const desk = useDesk()
    const saving = savingNote(useSaving())
    const overlay = useOverlayRoute(frame.route, 'settings')
    const [creating, setCreating] = useState(false)
    const [first, second, third, fourth] = overlay.route
    const place = first === undefined || first === '' ? 'cases' : first
    const view = place === 'cases' && second !== undefined ? caseView(desk, second) : undefined
    const section = (third ?? '') as Section
    const item = fourth === undefined ? undefined : decodeURIComponent(fourth)
    // The case open now unfolds its sections in the rail, however it was reached; the others stay as the reader left them.
    const [unfolded, setUnfolded] = useState<string[]>([])
    const current = view === undefined ? undefined : `case-${view.row.id}`
    useEffect(() => {
        if (current !== undefined) setUnfolded((list) => (list.includes(current) ? list : [...list, current]))
    }, [current])
    const missing =
        !['cases', 'search'].includes(place) ||
        (place === 'cases' && second !== undefined && desk.ready && view === undefined) ||
        (view !== undefined && !SECTION_IDS.includes(section)) ||
        (item !== undefined && !['entities', 'evidence', 'map', 'notes', 'report'].includes(section))

    const caseEntries: RailEntry[] = [...desk.cases]
        .sort((a, b) => Number(a.status === 'closed') - Number(b.status === 'closed') || b.updated - a.updated)
        .map((row) => {
            const unreviewed = desk.captures.filter((capture) => capture.case === row.id && !capture.reviewed).length
            return {
                id: `case-${row.id}`,
                label: row.name,
                icon: row.status === 'closed' ? FolderOpen : BriefcaseBusiness,
                href: `#/cases/${row.id}`,
                description: row.status === 'closed' ? 'Closed' : row.status === 'review' ? 'In review' : `Lead ${row.lead}`,
                count: unreviewed > 0 ? unreviewed : undefined,
                keywords: row.tags,
                active: view?.row.id === row.id && section === '',
                entries: SECTIONS.filter((one) => one.id !== '').map((one) => ({
                    id: `case-${row.id}-${one.id}`,
                    label: one.label,
                    icon: one.icon,
                    href: `#/cases/${row.id}/${one.id}`,
                    keywords: [row.name],
                    active: view?.row.id === row.id && section === one.id,
                    ...(one.id === 'evidence' && unreviewed > 0 ? { count: unreviewed } : {}),
                })),
            }
        })
    const groups: RailGroup[] = [
        {
            id: 'desk',
            entries: [
                {
                    id: 'cases',
                    label: 'Cases',
                    icon: BriefcaseBusiness,
                    href: '#/cases',
                    description: 'Every case',
                    active: place === 'cases' && second === undefined,
                },
                {
                    id: 'search',
                    label: 'Search',
                    icon: SearchIcon,
                    href: '#/search',
                    description: 'Across every case',
                    active: place === 'search',
                },
            ],
        },
        { id: 'cases', title: 'Cases', entries: caseEntries },
        {
            id: 'system',
            entries: [
                { id: 'settings', label: 'Settings', icon: SettingsIcon, href: '#/settings', description: 'Collectors, report, look' },
            ],
        },
    ]

    const palette: PaletteGroup[] = [
        {
            title: 'Casework',
            commands: [
                { id: 'new-case', label: 'New case', icon: Plus, onSelect: () => setCreating(true) },
                desk.options.collecting
                    ? { id: 'pause', label: 'Pause the collectors', icon: Pause, onSelect: () => setSettings({ collecting: false }) }
                    : { id: 'resume', label: 'Resume the collectors', icon: Play, onSelect: () => setSettings({ collecting: true }) },
            ],
        },
        ...placeCommands(groups, (href) => go(href.slice(1)), { title: 'Go to' }),
        ...frame.palette,
    ]

    let page
    let panel
    let fill = false
    let label = 'Cases'
    if (missing) {
        page = <NotFound />
        label = 'Not found'
    } else if (place === 'search') {
        page = <Search key={second ?? ''} query={second === undefined ? '' : decodeURIComponent(second)} />
        label = 'Search'
    } else if (second !== undefined && view === undefined) {
        page = <PageState loading>{null}</PageState>
        label = ''
    } else if (view === undefined) {
        page = <Cases />
    } else {
        label = SECTIONS.find((one) => one.id === section)?.label ?? ''
        if (section === 'entities') {
            page = <Entities view={view} selected={item} />
            if (item !== undefined) panel = <EntityPanel view={view} desk={desk} id={item} />
        } else if (section === 'evidence') {
            page = <Evidence view={view} selected={item} />
            if (item !== undefined) panel = <CapturePanel view={view} id={item} />
        } else if (section === 'graph') {
            page = <Graph view={view} />
            fill = true
        } else if (section === 'timeline') page = <TimelinePage view={view} />
        else if (section === 'map') {
            page = <MapPage view={view} selected={item} />
            if (item !== undefined) panel = <EntityPanel view={view} desk={desk} id={item} />
            fill = true
        } else if (section === 'notes') {
            page = <Notes view={view} desk={desk} id={item} />
            fill = item !== undefined
        } else if (section === 'sources') page = <Sources view={view} desk={desk} />
        else if (section === 'report') page = <Report view={view} desk={desk} />
        else page = <Overview view={view} desk={desk} />
    }
    const trail = [
        { label: 'Casework', href: '#/cases' },
        ...(view === undefined
            ? [{ label }]
            : section === ''
              ? [{ label: view.row.name }]
              : section === 'notes' && item !== undefined
                ? [
                      { label: view.row.name, href: `#/cases/${view.row.id}` },
                      { label, href: `#/cases/${view.row.id}/notes` },
                      { label: view.notes.find((note) => note.id === item)?.title ?? 'Not found' },
                  ]
                : [{ label: view.row.name, href: `#/cases/${view.row.id}` }, { label }]),
    ]
    const collecting = desk.sources.filter(
        (source) => source.active && desk.cases.some((row) => row.id === source.case && row.status !== 'closed'),
    ).length
    const lastRun = Math.max(0, ...desk.sources.map((source) => source.lastRun ?? 0))
    const unreviewed = desk.captures.filter((capture) => !capture.reviewed).length

    return (
        <>
            <Shell
                palette={palette}
                paletteFilter="terms"
                paletteSearch={{
                    search: (query) => searchDesk(desk, query),
                    onOpen: (result) => go(routeOf(result)),
                    onSeeAll: (query) => go(`/search/${encodeURIComponent(query)}`),
                    minQuery: 2,
                }}
                desktop={frame.desktop}
                route={overlay.route.join('/')}
                panel={panel}
                rail={
                    <Rail
                        mark={<TidevannMark />}
                        markHref="#/cases"
                        name="Casework"
                        groups={groups}
                        expanded={unfolded}
                        onExpandedChange={setUnfolded}
                        foot={
                            <AccountMenu
                                name={ME}
                                where="tidevann.example.org"
                                onSettings={() => go('/settings')}
                                onAppearance={() => go(APPEARANCE)}
                            />
                        }
                    />
                }
                top={<TopBar trail={trail} />}
                foot={
                    <StatusLine
                        live={desk.options.collecting}
                        tone={desk.options.collecting ? 'live' : 'quiet'}
                        note={desk.options.collecting ? `Collecting, last run ${formatAgo(lastRun, desk.now)}` : 'Collectors paused'}
                    >
                        <StatusItem label="sources collecting">{collecting}</StatusItem>
                        <StatusItem label="not reviewed">{unreviewed}</StatusItem>
                        <StatusItem label="saving">{saving.note}</StatusItem>
                    </StatusLine>
                }
            >
                <Page className={fill ? 'h-full' : undefined}>{page}</Page>
            </Shell>
            <NewCaseDialog
                key={String(creating)}
                open={creating}
                onOpenChange={setCreating}
                tags={[...new Set(desk.cases.flatMap((row) => row.tags))].sort()}
            />
            {overlay.open && (
                <Settings
                    options={desk.options}
                    appearance={frame.appearance}
                    themes={frame.themes}
                    section={settingsSection(frame.route)}
                    onReset={frame.askReset}
                    onClose={overlay.close}
                />
            )}
        </>
    )
}

/** Casework: an analyst's workbench for public information, its cases in the rail. */
export function App() {
    const frame = useFrame(CARRIED)
    return (
        <TooltipProvider>
            <DeskProvider>
                <Toaster>
                    <Notices />
                    <Workbench frame={frame} />
                </Toaster>
            </DeskProvider>
            {frame.dialogs}
        </TooltipProvider>
    )
}

import type { Meta, StoryObj } from '@storybook/react-vite'
import { FileSearch, FolderOpen, Network, Radio, Settings } from 'lucide-react'
import { useState } from 'react'

import { AccountMenu } from '@winterop-com/sokkel-ui/AccountMenu'
import { Chip } from '@winterop-com/sokkel-ui/Chip'
import { type DataColumn, DataTable } from '@winterop-com/sokkel-ui/DataTable'
import { DescriptionList } from '@winterop-com/sokkel-ui/DescriptionList'
import { Columns, Stack } from '@winterop-com/sokkel-ui/Layout'
import { PageHeader } from '@winterop-com/sokkel-ui/PageHeader'
import { Rail, type RailGroup } from '@winterop-com/sokkel-ui/Rail'
import { Rating } from '@winterop-com/sokkel-ui/Rating'
import { SearchField } from '@winterop-com/sokkel-ui/SearchField'
import { Page, Shell } from '@winterop-com/sokkel-ui/Shell'
import { PanelSection, SidePanel } from '@winterop-com/sokkel-ui/SidePanel'
import { TagsField } from '@winterop-com/sokkel-ui/TagsField'
import { TopBar } from '@winterop-com/sokkel-ui/TopBar'
import { Card, CardContent } from '@winterop-com/sokkel-ui/primitives/card'
import { TooltipProvider } from '@winterop-com/sokkel-ui/primitives/tooltip'
import { NetworkGraph, type NetworkLink, type NetworkNode } from '@winterop-com/sokkel-ui-graph/NetworkGraph'
import { TidevannMark } from '../fixtures/TidevannMark'

/**
 * An investigation from open sources, as Tidevann's watch keeps one: what was found and where, each
 * source rated for how far it is trusted, the things the items name linked on a graph, and the
 * case's tags and facts beside them.
 */
const meta: Meta = {
    title: 'Apps/Investigation',
    decorators: [
        (Story) => (
            <TooltipProvider>
                <Story />
            </TooltipProvider>
        ),
    ],
}
export default meta

type SourceKind = 'sensor' | 'feed' | 'notice' | 'camera' | 'news'

interface Source {
    id: string
    name: string
    kind: SourceKind
    /** How far it is trusted, from 1 to 5. */
    trust: number
    items: number
    seen: string
}

const SOURCES: Source[] = [
    { id: 'radar', name: 'Harbor radar', kind: 'sensor', trust: 5, items: 41, seen: '14:02' },
    { id: 'ais', name: 'AIS feed', kind: 'feed', trust: 4, items: 128, seen: '14:01' },
    { id: 'notices', name: 'Port notices', kind: 'notice', trust: 4, items: 6, seen: '11:30' },
    { id: 'quay-cam', name: 'Harbor quay camera', kind: 'camera', trust: 3, items: 12, seen: '13:58' },
    { id: 'news', name: 'example.org news', kind: 'news', trust: 2, items: 3, seen: '09:12' },
]

const KIND_WORDS: Record<SourceKind, string> = { sensor: 'Sensor', feed: 'Feed', notice: 'Notice', camera: 'Camera', news: 'News' }

interface Item {
    id: string
    at: string
    source: string
    said: string
    names: string[]
}

const ITEMS: Item[] = [
    {
        id: 'i1',
        at: '14:02',
        source: 'radar',
        said: 'A contact 2.1 nmi west of harbor, 11 kn, heading 095.',
        names: ['tide-runner', 'harbor'],
    },
    {
        id: 'i2',
        at: '14:01',
        source: 'ais',
        said: 'TIDE RUNNER silent since 13:20; last position off juniper.',
        names: ['tide-runner', 'juniper'],
    },
    {
        id: 'i3',
        at: '13:58',
        source: 'quay-cam',
        said: 'A vessel with no name on its hull passes the harbor mouth.',
        names: ['tide-runner', 'harbor'],
    },
    { id: 'i4', at: '11:30', source: 'notices', said: 'Juniper dock closed to visiting vessels until 18:00.', names: ['juniper'] },
    {
        id: 'i5',
        at: '09:12',
        source: 'news',
        said: 'A vessel matching TIDE RUNNER seen at larkspur on Monday.',
        names: ['tide-runner', 'larkspur'],
    },
    { id: 'i6', at: '08:40', source: 'ais', said: 'PILOT 2 out from harbor to meet an arrival.', names: ['pilot-2', 'harbor'] },
]

const ENTITIES: NetworkNode[] = [
    { id: 'tide-runner', label: 'TIDE RUNNER', group: 'Vessels' },
    { id: 'pilot-2', label: 'PILOT 2', group: 'Vessels' },
    { id: 'harbor', label: 'harbor', group: 'Places' },
    { id: 'juniper', label: 'juniper', group: 'Places' },
    { id: 'larkspur', label: 'larkspur', group: 'Places' },
    { id: 'radar', label: 'Harbor radar', group: 'Sources' },
    { id: 'ais', label: 'AIS feed', group: 'Sources' },
    { id: 'quay-cam', label: 'Harbor quay camera', group: 'Sources' },
    { id: 'notices', label: 'Port notices', group: 'Sources' },
    { id: 'news', label: 'example.org news', group: 'Sources', faint: true },
]

/** Each item links its source to every name it says, so the graph shows who said what of whom. */
const LINKS: NetworkLink[] = ITEMS.flatMap((item) => item.names.map((name) => ({ source: item.source, target: name })))

const sourceOf = (id: string) => SOURCES.find((source) => source.id === id)

/** The rail and the top bar every screen of the workbench stands in. */
function Frame({ place, children, panel }: { place: 'case' | 'sources'; children: React.ReactNode; panel?: React.ReactNode }) {
    const groups: RailGroup[] = [
        {
            id: 'work',
            entries: [
                { id: 'case', label: 'Case', icon: FolderOpen, href: '#', description: 'A vessel off harbor', active: place === 'case' },
                {
                    id: 'sources',
                    label: 'Sources',
                    icon: Radio,
                    href: '#',
                    description: 'Where items come from',
                    active: place === 'sources',
                },
                { id: 'search', label: 'Search', icon: FileSearch, href: '#', description: 'Every item, every source' },
                { id: 'graph', label: 'Graph', icon: Network, href: '#', description: 'Everything linked' },
            ],
        },
        { id: 'system', entries: [{ id: 'settings', label: 'Settings', icon: Settings, href: '#', description: 'Sources, look' }] },
    ]
    return (
        <Shell
            rail={
                <Rail
                    mark={<TidevannMark />}
                    markHref="#"
                    name="Investigation"
                    groups={groups}
                    foot={<AccountMenu name="grace" where="tidevann.example.org" />}
                />
            }
            top={
                <TopBar trail={[{ label: 'Investigation', href: '#' }, { label: place === 'case' ? 'A vessel off harbor' : 'Sources' }]} />
            }
            panel={panel}
        >
            <Page>{children}</Page>
        </Shell>
    )
}

const ITEM_COLUMNS: DataColumn<Item>[] = [
    { id: 'at', header: 'Time', width: '5rem', cell: (item) => item.at, sortValue: (item) => item.at },
    {
        id: 'source',
        header: 'Source',
        width: 'minmax(9rem,0.8fr)',
        cell: (item) => sourceOf(item.source)?.name ?? item.source,
        sortValue: (item) => item.source,
    },
    {
        id: 'trust',
        header: 'Trust',
        width: '6.5rem',
        cell: (item) => <Rating label="Trust" value={sourceOf(item.source)?.trust ?? 0} size="sm" />,
        sortValue: (item) => sourceOf(item.source)?.trust ?? 0,
    },
    { id: 'said', header: 'Item', width: 'minmax(14rem,2fr)', cell: (item) => item.said, stack: 'secondary' },
]

/** The case's facts and tags beside it. */
function CasePanel() {
    const [tags, setTags] = useState(['dark vessel', 'harbor mouth', 'follow up'])
    return (
        <SidePanel
            tabs={[
                {
                    id: 'case',
                    label: 'Case',
                    icon: FolderOpen,
                    content: (
                        <>
                            <PanelSection title="Case">
                                <DescriptionList
                                    size="sm"
                                    items={[
                                        { term: 'Opened', value: 'Today, 13:25, by grace' },
                                        { term: 'About', value: 'TIDE RUNNER' },
                                        { term: 'Items', value: String(ITEMS.length), numeric: true },
                                        { term: 'Sources', value: String(SOURCES.length), numeric: true },
                                    ]}
                                />
                            </PanelSection>
                            <PanelSection title="Tags">
                                <TagsField
                                    id="case-tags"
                                    label="Tags"
                                    value={tags}
                                    onValueChange={setTags}
                                    suggestions={['dark vessel', 'harbor mouth', 'follow up', 'checked', 'false alarm', 'night']}
                                />
                            </PanelSection>
                        </>
                    ),
                },
            ]}
        />
    )
}

function CasePage() {
    const [current, setCurrent] = useState<string | null>('tide-runner')
    const [search, setSearch] = useState('')
    const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean)
    const listed = ITEMS.filter((item) =>
        words.every((word) => `${item.said} ${sourceOf(item.source)?.name ?? ''}`.toLowerCase().includes(word)),
    ).filter((item) => current === null || item.names.includes(current) || item.source === current)
    return (
        <Frame place="case" panel={<CasePanel />}>
            <Stack gap="section">
                <PageHeader title="A vessel off harbor" count={`${String(listed.length)} items`} />
                <Columns count={2} min="md" gap="md">
                    <DataTable
                        columns={ITEM_COLUMNS}
                        rows={listed}
                        rowKey={(item) => item.id}
                        search={<SearchField value={search} onValueChange={setSearch} placeholder="Search" />}
                    />
                    <Card size="sm" className="self-start">
                        <CardContent className="h-96 p-0">
                            <NetworkGraph
                                nodes={ENTITIES}
                                links={LINKS}
                                current={current}
                                onSelect={(id) => setCurrent(id)}
                                words={{ label: 'What the items name' }}
                            />
                        </CardContent>
                    </Card>
                </Columns>
            </Stack>
        </Frame>
    )
}

function SourcesPage() {
    const [trust, setTrust] = useState<Record<string, number>>(Object.fromEntries(SOURCES.map((source) => [source.id, source.trust])))
    const columns: DataColumn<Source>[] = [
        { id: 'name', header: 'Source', width: 'minmax(10rem,1fr)', cell: (source) => source.name, sortValue: (source) => source.name },
        {
            id: 'kind',
            header: 'Kind',
            width: '7rem',
            cell: (source) => <Chip>{KIND_WORDS[source.kind]}</Chip>,
            sortValue: (source) => source.kind,
        },
        {
            id: 'trust',
            header: 'Trust',
            width: '8rem',
            cell: (source) => (
                <Rating
                    label={`Trust in ${source.name}`}
                    value={trust[source.id]}
                    onValueChange={(value) => setTrust({ ...trust, [source.id]: value })}
                    size="sm"
                />
            ),
            sortValue: (source) => trust[source.id] ?? 0,
        },
        {
            id: 'items',
            header: 'Items',
            width: '5rem',
            align: 'end',
            cell: (source) => String(source.items),
            sortValue: (source) => source.items,
        },
        { id: 'seen', header: 'Last item', width: '6rem', cell: (source) => source.seen, stack: 'secondary' },
    ]
    return (
        <Frame place="sources">
            <Stack gap="section">
                <PageHeader title="Sources" count={`${String(SOURCES.length)} watched`} />
                <DataTable columns={columns} rows={SOURCES} rowKey={(source) => source.id} />
            </Stack>
        </Frame>
    )
}

/**
 * The case: every item found about the vessel, each with how far its source is trusted, beside a
 * graph of what the items name; press a dot to keep only the items about it. Its facts and tags
 * stand in the panel.
 */
export const Case: StoryObj = { render: () => <CasePage /> }

/** The sources the watch reads, each rated for how far it is trusted; press a star to rate one again. */
export const Sources: StoryObj = { render: () => <SourcesPage /> }

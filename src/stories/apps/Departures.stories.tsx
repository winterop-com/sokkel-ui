import type { Meta, StoryObj } from '@storybook/react-vite'
import { CalendarClock, Megaphone, Route, Settings, TrainFront } from 'lucide-react'
import { useState } from 'react'

import { AccountMenu } from '@winterop-com/sokkel-ui/AccountMenu'
import { AlertTicker } from '@winterop-com/sokkel-ui/AlertTicker'
import { DepartureBoard } from '@winterop-com/sokkel-ui/DepartureBoard'
import { Kiosk } from '@winterop-com/sokkel-ui/Kiosk'
import { Stack } from '@winterop-com/sokkel-ui/Layout'
import { PageHeader } from '@winterop-com/sokkel-ui/PageHeader'
import { Rail, type RailGroup } from '@winterop-com/sokkel-ui/Rail'
import { SearchField } from '@winterop-com/sokkel-ui/SearchField'
import { Segmented } from '@winterop-com/sokkel-ui/Segmented'
import { ServiceNotice, type ServiceNoticeKind, type ServiceNoticeLine } from '@winterop-com/sokkel-ui/ServiceNotice'
import { Page, Shell } from '@winterop-com/sokkel-ui/Shell'
import { Toolbar } from '@winterop-com/sokkel-ui/Toolbar'
import { TopBar } from '@winterop-com/sokkel-ui/TopBar'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@winterop-com/sokkel-ui/primitives/empty'
import { TooltipProvider } from '@winterop-com/sokkel-ui/primitives/tooltip'
import { DEPARTURES, LINES } from '../fixtures/departures'
import { TidevannMark } from '../fixtures/TidevannMark'

/**
 * Tidevann's trains between harbor, juniper and larkspur: a station's board as its screen shows it,
 * with the disruptions running along its foot, and the traffic page where every incident, the work
 * under way and the work planned are listed, searched by station or line.
 */
const meta: Meta = {
    title: 'Apps/Departures',
    decorators: [
        (Story) => (
            <TooltipProvider>
                <Story />
            </TooltipProvider>
        ),
    ],
}
export default meta

interface Notice {
    id: string
    title: string
    kind: ServiceNoticeKind
    from: string
    to?: string
    updated: string
    body: string
    lines: ServiceNoticeLine[]
    stations: string[]
}

const OPERATORS = [
    { label: 'Tidevann trains', href: 'https://example.org/trains' },
    { label: 'Tidevann buses', href: 'https://example.org/buses' },
]

const NOTICES: Notice[] = [
    {
        id: 'n1',
        title: 'Juniper – Airport',
        kind: 'incident',
        from: '30.11 11:40',
        updated: '30.11 11:52',
        body: 'A signal fault stops trains between juniper and the airport. We expect to know more at twelve.',
        lines: [LINES.h2, LINES.x1],
        stations: ['Juniper', 'Airport'],
    },
    {
        id: 'n2',
        title: 'Larkspur – Riverside',
        kind: 'work',
        from: '25.11 23:00',
        to: '13.12 05:00',
        updated: '24.11 09:15',
        body: 'Work on the bridge at night: the last trains of each evening are replaced by buses.',
        lines: [LINES.r10],
        stations: ['Larkspur', 'Mill bridge', 'Riverside'],
    },
    {
        id: 'n3',
        title: 'Harbor – Juniper',
        kind: 'planned',
        from: '06.12 00:30',
        to: '08.12 05:00',
        updated: '28.11 14:02',
        body: 'The line between harbor and juniper is closed while the tracks are renewed. Buses run in its place.',
        lines: [LINES.h1, LINES.j4],
        stations: ['Harbor', 'North quay', 'Old town', 'Juniper'],
    },
    {
        id: 'n4',
        title: 'Harbor station',
        kind: 'planned',
        from: '14.12 10:00',
        to: '14.12 16:00',
        updated: '30.11 08:00',
        body: 'Trains do not stop at harbor while its platforms are rebuilt.',
        lines: [LINES.h1, LINES.h2],
        stations: ['Harbor'],
    },
]

/** The station's board for a screen on its wall, the disruptions running along its foot. */
function WallPage() {
    return (
        <div className="h-screen">
            <Kiosk
                mark={<TidevannMark />}
                title="Juniper station"
                foot={
                    <AlertTicker
                        label="Disruptions"
                        paused
                        items={NOTICES.filter((notice) => notice.kind !== 'planned').map((notice) => ({
                            id: notice.id,
                            text: `${notice.title}: ${notice.body}`,
                            tone: notice.kind === 'incident' ? 'critical' : 'warning',
                        }))}
                    />
                }
            >
                <DepartureBoard departures={DEPARTURES} subtitle="Avganger" clock="11:55" size="lg" />
            </Kiosk>
        </div>
    )
}

type Shown = 'ongoing' | 'planned'

/** The traffic page in the app: what is happening now and what is planned, searched by station or line. */
function TrafficPage() {
    const [shown, setShown] = useState<Shown>('ongoing')
    const [search, setSearch] = useState('')
    const words = search.trim().toLowerCase().split(/\s+/).filter(Boolean)
    const of = (which: Shown) => NOTICES.filter((notice) => (which === 'planned' ? notice.kind === 'planned' : notice.kind !== 'planned'))
    const listed = of(shown).filter((notice) =>
        words.every((word) =>
            `${notice.title} ${notice.stations.join(' ')} ${notice.lines.map((line) => `${line.code} ${line.name ?? ''}`).join(' ')}`
                .toLowerCase()
                .includes(word),
        ),
    )
    const groups: RailGroup[] = [
        {
            id: 'travel',
            entries: [
                { id: 'board', label: 'Departures', icon: TrainFront, href: '#', description: 'From each station' },
                { id: 'traffic', label: 'Traffic', icon: Megaphone, href: '#', description: 'Incidents and work', active: true, count: 2 },
                { id: 'lines', label: 'Lines', icon: Route, href: '#', description: 'Where each runs' },
                { id: 'timetables', label: 'Timetables', icon: CalendarClock, href: '#', description: 'Every stop, every hour' },
            ],
        },
        { id: 'system', entries: [{ id: 'settings', label: 'Settings', icon: Settings, href: '#', description: 'Board, language, look' }] },
    ]
    return (
        <Shell
            rail={
                <Rail
                    mark={<TidevannMark />}
                    markHref="#"
                    name="Departures"
                    groups={groups}
                    foot={<AccountMenu name="ada" where="tidevann.example.org" />}
                />
            }
            top={<TopBar trail={[{ label: 'Departures', href: '#' }, { label: 'Traffic' }]} />}
        >
            <Page>
                <Stack gap="section">
                    <PageHeader title="Traffic" count={`${String(of('ongoing').length)} under way`} />
                    <Toolbar>
                        <Segmented
                            label="Notices shown"
                            value={shown}
                            onValueChange={setShown}
                            options={[
                                { value: 'ongoing', label: 'Ongoing', count: of('ongoing').length },
                                { value: 'planned', label: 'Planned', count: of('planned').length },
                            ]}
                        />
                        <SearchField value={search} onValueChange={setSearch} placeholder="Station or line" />
                    </Toolbar>
                    {listed.length === 0 ? (
                        <Empty>
                            <EmptyHeader>
                                <EmptyTitle>No notices</EmptyTitle>
                                <EmptyDescription>Nothing on the lines matches the search.</EmptyDescription>
                            </EmptyHeader>
                        </Empty>
                    ) : (
                        <Stack gap="md">
                            {listed.map((notice, index) => (
                                <ServiceNotice
                                    key={notice.id}
                                    title={notice.title}
                                    kind={notice.kind}
                                    from={notice.from}
                                    to={notice.to}
                                    updated={notice.updated}
                                    lines={notice.lines}
                                    stations={notice.stations}
                                    links={OPERATORS}
                                    defaultOpen={index === 0}
                                >
                                    {notice.body}
                                </ServiceNotice>
                            ))}
                        </Stack>
                    )}
                </Stack>
            </Page>
        </Shell>
    )
}

/** Juniper's board on the wall of its hall, large, with the disruptions running along its foot. */
export const Wall: StoryObj = { render: () => <WallPage /> }

/** The traffic page: the incident and the work under way, the first unfolded, and planned work a press away. Search by a station or a line's code. */
export const Traffic: StoryObj = { render: () => <TrafficPage /> }

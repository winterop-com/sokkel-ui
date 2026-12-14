import type { Meta, StoryObj } from '@storybook/react-vite'
import {
    Activity,
    Boxes,
    CalendarClock,
    FolderGit2,
    KeyRound,
    LayoutDashboard,
    ListChecks,
    Play,
    Plus,
    Settings,
    Users,
} from 'lucide-react'
import { useState } from 'react'

import { AccountMenu } from '@winterop-com/sokkel-ui/AccountMenu'
import { DataTable, type DataColumn } from '@winterop-com/sokkel-ui/DataTable'
import { DetailPane } from '@winterop-com/sokkel-ui/DetailPane'
import { Dock } from '@winterop-com/sokkel-ui/Dock'
import { FilterChip } from '@winterop-com/sokkel-ui/FilterChip'
import { AnsiText } from '@winterop-com/sokkel-ui/AnsiText'
import { LogView, type LogLine } from '@winterop-com/sokkel-ui/LogView'
import { PageHeader } from '@winterop-com/sokkel-ui/PageHeader'
import { RelativeTime } from '@winterop-com/sokkel-ui/RelativeTime'
import { RunTimeline } from '@winterop-com/sokkel-ui/RunTimeline'
import { Rail, type RailGroup } from '@winterop-com/sokkel-ui/Rail'
import { SearchField } from '@winterop-com/sokkel-ui/SearchField'
import { Page, Shell } from '@winterop-com/sokkel-ui/Shell'
import { PanelSection, SidePanel } from '@winterop-com/sokkel-ui/SidePanel'
import { StatusChip, type Status } from '@winterop-com/sokkel-ui/StatusChip'
import { StatusItem, StatusLine } from '@winterop-com/sokkel-ui/StatusLine'
import { Timeline } from '@winterop-com/sokkel-ui/Timeline'
import { TopBar } from '@winterop-com/sokkel-ui/TopBar'
import { useAppearance } from '@winterop-com/sokkel-ui/hooks/use-appearance'
import { appearanceCommands, placeCommands } from '@winterop-com/sokkel-ui/lib/commands'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { TooltipProvider } from '@winterop-com/sokkel-ui/primitives/tooltip'
import { JOB_OPTIONS, PEOPLE_OPTIONS, STATUS_OPTIONS } from '../fixtures/filters'
import { pictureOf } from '../fixtures/portraits'
import { TidevannMark } from '../fixtures/TidevannMark'
import { fromGlobals } from '../themes/themes'
import { Stack } from '@winterop-com/sokkel-ui/Layout'
import { Segmented } from '@winterop-com/sokkel-ui/Segmented'
import { moveItem } from '@winterop-com/sokkel-ui/lib/reorder'
import { WizardView } from '@winterop-com/sokkel-ui/StepIndicator'
import { useStored } from '@winterop-com/sokkel-ui/hooks/use-stored'
import { FIRST_RUN, FirstRun, NEW_JOB_STEPS, useNewJob } from '../dialogs/flows'
import { RunsListing } from '../RunsListing'
import { RUN_FIELDS, WEEK_RUNS } from '../fixtures/weekRuns'
import { DAY, lanesFrom, NOW } from '../fixtures/schedules'

/** Where the stories keep what they remember, apart from an app's own keys. */
const KEPT = { prefix: 'tidevann-stories.' }

/**
 * A whole app in the library's frame: the rail with Projects unfolded to its projects, the top bar with the trail and search, a list page
 * with filters, the side panel on the chosen row, the foot strip, and a log dock. The rail and the
 * side panel are resizable here; resizing is opt-in on every panel.
 */
const GROUPS: RailGroup[] = [
    {
        id: 'work',
        entries: [
            { id: 'overview', label: 'Overview', icon: LayoutDashboard, href: '#' },
            { id: 'runs', label: 'Runs', icon: Play, href: '#', active: true },
            { id: 'jobs', label: 'Jobs', icon: ListChecks, href: '#' },
            { id: 'schedules', label: 'Schedules', icon: CalendarClock, href: '#' },
        ],
    },
    {
        id: 'workspace',
        title: 'Workspace',
        entries: [
            {
                id: 'projects',
                label: 'Projects',
                icon: FolderGit2,
                href: '#',
                entries: [
                    { id: 'harbor', label: 'harbor', href: '#' },
                    { id: 'juniper', label: 'juniper', href: '#' },
                    { id: 'larkspur', label: 'larkspur', href: '#' },
                ],
            },
            { id: 'services', label: 'Services', icon: Boxes, href: '#' },
            { id: 'secrets', label: 'Secrets', icon: KeyRound, href: '#' },
            { id: 'people', label: 'People', icon: Users, href: '#' },
        ],
    },
    {
        id: 'system',
        title: 'System',
        entries: [
            { id: 'activity', label: 'Activity', icon: Activity, href: '#' },
            { id: 'settings', label: 'Settings', icon: Settings, href: '#' },
        ],
    },
]

interface Run {
    id: string
    job: string
    state: Status
    by: string
    started: string
    duration: string
    /** Minutes since it started and seconds it took, for sorting; a run not yet started has neither. */
    ago: number
    seconds: number
}

const RUNS: Run[] = [
    { id: 'r1', job: 'import-orders', state: 'running', by: 'schedule', started: '14:02', duration: '1m 12s', ago: 1, seconds: 72 },
    { id: 'r2', job: 'nightly-export', state: 'failed', by: 'schedule', started: '02:00', duration: '4.2s', ago: 723, seconds: 4.2 },
    { id: 'r3', job: 'rebuild-index', state: 'succeeded', by: 'ada', started: '01:40', duration: '6m 03s', ago: 743, seconds: 363 },
    { id: 'r4', job: 'send-digest', state: 'succeeded', by: 'schedule', started: '01:00', duration: '12.8s', ago: 783, seconds: 12.8 },
    { id: 'r5', job: 'sync-inventory', state: 'queued', by: 'grace', started: '-', duration: '-', ago: 0, seconds: 0 },
    { id: 'r6', job: 'sync-inventory', state: 'cancelled', by: 'linus', started: 'yesterday', duration: '38s', ago: 1_500, seconds: 38 },
    {
        id: 'r7',
        job: 'import-orders',
        state: 'succeeded',
        by: 'schedule',
        started: 'yesterday',
        duration: '1m 04s',
        ago: 1_560,
        seconds: 64,
    },
    {
        id: 'r8',
        job: 'nightly-export',
        state: 'succeeded',
        by: 'schedule',
        started: 'yesterday',
        duration: '3.9s',
        ago: 2_160,
        seconds: 3.9,
    },
]

/** The runs waiting for a worker, in the order the scheduler takes them. */
const QUEUE: Run[] = [
    { id: 'q1', job: 'sync-inventory', state: 'queued', by: 'grace', started: '-', duration: '-', ago: 0, seconds: 0 },
    { id: 'q2', job: 'nightly-export', state: 'queued', by: 'ada', started: '-', duration: '-', ago: 0, seconds: 0 },
    { id: 'q3', job: 'rebuild-index', state: 'queued', by: 'schedule', started: '-', duration: '-', ago: 0, seconds: 0 },
    { id: 'q4', job: 'send-digest', state: 'queued', by: 'margaret', started: '-', duration: '-', ago: 0, seconds: 0 },
    { id: 'q5', job: 'import-orders', state: 'queued', by: 'schedule', started: '-', duration: '-', ago: 0, seconds: 0 },
    { id: 'q6', job: 'sync-inventory', state: 'queued', by: 'linus', started: '-', duration: '-', ago: 0, seconds: 0 },
]

const COLUMNS: DataColumn<Run>[] = [
    {
        id: 'job',
        header: 'Job',
        width: 'minmax(10rem,1fr)',
        cell: (run) => <span className="font-mono">{run.job}</span>,
        sortValue: (run) => run.job,
    },
    { id: 'state', header: 'State', width: '7.5rem', cell: (run) => <StatusChip status={run.state} />, sortValue: (run) => run.state },
    {
        id: 'by',
        header: 'Started by',
        width: '7rem',
        cell: (run) => <span className="text-muted-foreground">{run.by}</span>,
        sortValue: (run) => run.by,
    },
    {
        id: 'started',
        header: 'Started',
        width: '6.5rem',
        cell: (run) => <span className="tabular-nums">{run.started}</span>,
        sortValue: (run) => -run.ago,
    },
    {
        id: 'duration',
        header: 'Duration',
        width: '6rem',
        align: 'end',
        cell: (run) => <span className="tabular-nums">{run.duration}</span>,
        sortValue: (run) => run.seconds,
    },
]

const LOG: LogLine[] = [
    { at: '02:00:04.112', level: 'info', source: 'fetch', text: 'GET https://api.example.org/orders?since=24h' },
    { at: '02:00:05.020', level: 'info', source: 'fetch', text: 'read 2,184 rows in 0.9s' },
    { at: '02:00:06.301', level: 'warning', source: 'transform', text: 'currency missing on 12 rows; assumed EUR' },
    { at: '02:00:08.244', level: 'error', source: 'validate', text: 'amount must be a number (37 rows), first at row 112' },
    { at: '02:00:08.245', level: 'info', source: 'run', text: 'failed after 4.2s' },
]

const E = '\u001b['

/** What the run's command printed, colored as the program wrote it. */
const OUTPUT = [
    `${E}2m$${E}0m ${E}1mtidevann run nightly-export --project harbor${E}0m`,
    `${E}32m✓${E}0m fetch      ${E}2m0.9s${E}0m  2,184 rows from ${E}4mapi.example.org${E}24m`,
    `${E}33m!${E}0m transform  ${E}2m1.3s${E}0m  ${E}33mcurrency missing on 12 rows${E}0m, assumed EUR`,
    `${E}31m✗${E}0m validate   ${E}2m1.9s${E}0m  ${E}1;31m37 rows rejected${E}0m: amount must be a number`,
    `${E}90m-${E}0m upload     ${E}2mskipped${E}0m`,
    `${E}90m-${E}0m notify     ${E}2mskipped${E}0m`,
    '',
    `${E}1;31mfailed${E}0m after 4.2s · retry with ${E}36mtidevann runs retry 4812 --from validate${E}0m`,
].join('\n')

/** The fields the week's runs filter on here: job, state, who started it, when and how long it took. */
const LISTED = RUN_FIELDS.filter((field) => ['job', 'state', 'by', 'started', 'duration'].includes(field.id))

/** What the side panel shows of a run, from the day's runs or the week's. */
type Shown = Pick<Run, 'id' | 'job' | 'state' | 'by' | 'started' | 'duration'>

function Details({ run }: { run: Shown }) {
    return (
        <DetailPane
            sections={[
                {
                    id: 'run',
                    title: 'Run',
                    facts: [
                        { term: 'Job', value: run.job, code: true },
                        { term: 'State', value: <StatusChip status={run.state} /> },
                        { term: 'Started by', value: run.by },
                        { term: 'Started', value: run.started },
                        { term: 'Duration', value: run.duration },
                    ],
                },
                {
                    id: 'steps',
                    title: 'Steps',
                    content: (
                        <Timeline
                            events={[
                                { id: 'fetch', title: <span className="font-mono">fetch</span>, at: '02:00:05', tone: 'succeeded' },
                                { id: 'transform', title: <span className="font-mono">transform</span>, at: '02:00:06', tone: 'succeeded' },
                                {
                                    id: 'validate',
                                    title: <span className="font-mono">validate</span>,
                                    at: '02:00:08',
                                    detail: '37 rows rejected',
                                    tone: 'failed',
                                },
                                { id: 'upload', title: <span className="font-mono">upload</span>, detail: 'skipped', tone: 'skipped' },
                            ]}
                        />
                    ),
                },
            ]}
        />
    )
}

function Workspace({
    globals,
    dock = false,
    palette = false,
    grouped = false,
    views = false,
    queue = false,
    tab = 'details',
}: {
    tab?: string
    globals: Record<string, unknown>
    dock?: boolean
    /** The week's runs with a filter bar and the saved views, in place of today's runs. */
    views?: boolean
    /** Runs grouped by job at first, from the Group choice the app remembers. */
    grouped?: boolean
    /** Starts with the command palette open and no one signed in. */
    palette?: boolean
    /** The runs waiting for a worker in place of today's runs, put in the order the scheduler takes them by drag. */
    queue?: boolean
}) {
    const defaults = fromGlobals(globals)
    const { settings, setSettings } = useAppearance(defaults)
    const [dockOpen, setDockOpen] = useStored('runs.dock', true, KEPT)
    const [logLevel, setLogLevel] = useState('all')
    const [group, setGroup] = useStored<'none' | 'job'>(
        grouped ? 'runs.group-job' : queue ? 'runs.group-queue' : 'runs.group',
        grouped ? 'job' : 'none',
        {
            ...KEPT,
            check: (value) => value === 'none' || value === 'job',
        },
    )
    const [collapsed, setCollapsed] = useState(false)
    const [query, setQuery] = useState('')
    const [chosen, setChosen] = useState<Shown>(views ? WEEK_RUNS[0] : queue ? QUEUE[0] : RUNS[1])
    const [panelOpen, setPanelOpen] = useState<boolean | undefined>(undefined)
    const [waiting, setWaiting] = useState(QUEUE)
    const rows = (queue ? waiting : RUNS).filter((run) => run.job.includes(query.trim()))
    return (
        <TooltipProvider>
            <Shell
                palette={[...placeCommands(GROUPS, () => undefined), ...appearanceCommands(settings, setSettings)]}
                defaultPaletteOpen={palette}
                rail={
                    <Rail
                        mark={<TidevannMark />}
                        name="Tidevann"
                        groups={GROUPS}
                        defaultExpanded={['projects']}
                        collapsed={collapsed}
                        onCollapsedChange={setCollapsed}
                        foot={
                            palette ? (
                                <AccountMenu
                                    name="Local"
                                    local
                                    collapsed={collapsed}
                                    onSettings={() => undefined}
                                    onAppearance={() => undefined}
                                />
                            ) : (
                                <AccountMenu
                                    name="ada"
                                    image={pictureOf('ada')}
                                    where="tidevann.example.org"
                                    collapsed={collapsed}
                                    onSettings={() => undefined}
                                    onSignOut={() => undefined}
                                />
                            )
                        }
                    />
                }
                top={<TopBar trail={[{ label: 'Tidevann', href: '#' }, { label: queue ? 'Queue' : 'Runs' }]} />}
                foot={
                    <StatusLine note="import-orders is running" tone="live" live>
                        <StatusItem label="runs today">248</StatusItem>
                        <StatusItem>1.4.0</StatusItem>
                    </StatusLine>
                }
                panelOpen={panelOpen}
                onPanelOpenChange={setPanelOpen}
                panel={
                    <SidePanel
                        tabs={[
                            { id: 'details', label: 'Details', content: <Details run={chosen} /> },
                            {
                                id: 'output',
                                label: 'Output',
                                content: (
                                    <PanelSection title="Command output">
                                        <AnsiText block wrap text={OUTPUT} />
                                    </PanelSection>
                                ),
                            },
                            { id: 'log', label: 'Log', content: <LogView lines={LOG} wrap numbered={false} className="m-3" /> },
                        ]}
                        defaultActive={tab}
                    />
                }
            >
                <Stack gap="none" className="h-full min-h-0">
                    <div className="min-h-0 flex-1 overflow-y-auto">
                        {views ? (
                            <Page className="h-full">
                                <RunsListing
                                    fields={LISTED}
                                    view="failed-week"
                                    page
                                    onOpen={(run) => {
                                        setChosen(run)
                                        setPanelOpen(true)
                                    }}
                                    opened={(run) => run.id === chosen.id}
                                />
                            </Page>
                        ) : (
                            <Page>
                                <PageHeader
                                    title={queue ? 'Queue' : 'Runs'}
                                    count={queue ? `${String(waiting.length)} waiting` : '248 today'}
                                    actions={
                                        <Button size="sm">
                                            <Plus aria-hidden />
                                            New
                                        </Button>
                                    }
                                />
                                <DataTable
                                    stackLayout="compact"
                                    search={<SearchField value={query} onValueChange={setQuery} placeholder="Search" />}
                                    toolbar={
                                        <>
                                            <FilterChip
                                                facet="State"
                                                options={STATUS_OPTIONS}
                                                multiple
                                                defaultSelected={['failed', 'running']}
                                            />
                                            <FilterChip facet="Job" options={JOB_OPTIONS} multiple />
                                            <FilterChip facet="Started by" options={PEOPLE_OPTIONS} multiple />
                                            <Segmented
                                                size="md"
                                                label="Group"
                                                value={group}
                                                options={
                                                    [
                                                        { value: 'none', label: 'No groups' },
                                                        { value: 'job', label: 'By job' },
                                                    ] as const
                                                }
                                                onValueChange={setGroup}
                                            />
                                        </>
                                    }
                                    columns={COLUMNS}
                                    rows={rows}
                                    rowKey={(run) => run.id}
                                    onOpen={(run) => {
                                        setChosen(run)
                                        setPanelOpen(true)
                                    }}
                                    opened={(run) => run.id === chosen.id}
                                    rowLabel={(run) => run.job}
                                    onReorder={
                                        queue
                                            ? (from, to) =>
                                                  setWaiting(moveItem(waiting, waiting.indexOf(rows[from]), waiting.indexOf(rows[to])))
                                            : undefined
                                    }
                                    total={queue ? undefined : 248}
                                    groupBy={group === 'job' ? 'job' : undefined}
                                    words={{ groupCount: (count) => `${String(count)} ${count === 1 ? 'run' : 'runs'}` }}
                                    minWidth="36rem"
                                />
                            </Page>
                        )}
                    </div>
                    {dock && (
                        <Dock
                            title="Log, nightly-export"
                            open={dockOpen}
                            onOpenChange={setDockOpen}
                            defaultSize={200}
                            bar={
                                <Segmented
                                    label="Level"
                                    size="sm"
                                    value={logLevel}
                                    options={[
                                        { value: 'all', label: 'All' },
                                        { value: 'warning', label: 'Warnings' },
                                        { value: 'error', label: 'Errors' },
                                    ]}
                                    onValueChange={setLogLevel}
                                />
                            }
                        >
                            <LogView
                                lines={
                                    logLevel === 'all'
                                        ? LOG
                                        : LOG.filter(
                                              (line) => line.level === logLevel || (logLevel === 'warning' && line.level === 'error'),
                                          )
                                }
                                framed={false}
                                follow
                            />
                        </Dock>
                    )}
                </Stack>
            </Shell>
        </TooltipProvider>
    )
}

/** The rail with one place marked as where the page is. */
function railAt(place: string): RailGroup[] {
    return GROUPS.map((group) => ({ ...group, entries: group.entries.map((entry) => ({ ...entry, active: entry.id === place })) }))
}

/**
 * A new job made on a page of its own rather than in a dialog: the same five steps as the wizard
 * dialog, down the side (or along the top), the step's body under the page's title, and Cancel,
 * Back and Next across the foot, Next shut with its reason while the step is not ready.
 */
function NewJobPage({ layout, width, after = false }: { layout?: 'side' | 'top'; width?: 'form' | 'wide' | 'full'; after?: boolean }) {
    const [collapsed, setCollapsed] = useState(false)
    const job = useNewJob(after ? NEW_JOB_STEPS.length : 1)
    return (
        <TooltipProvider>
            <Shell
                rail={
                    <Rail
                        mark={<TidevannMark />}
                        name="Tidevann"
                        groups={railAt('jobs')}
                        defaultExpanded={['projects']}
                        collapsed={collapsed}
                        onCollapsedChange={setCollapsed}
                        foot={
                            <AccountMenu
                                name="ada"
                                image={pictureOf('ada')}
                                where="tidevann.example.org"
                                collapsed={collapsed}
                                onSignOut={() => undefined}
                            />
                        }
                    />
                }
                top={<TopBar trail={[{ label: 'Jobs', href: '#' }, { label: 'New job' }]} />}
            >
                <WizardView
                    title="New job in harbor"
                    description="A job runs its steps on a schedule and keeps every run."
                    layout={layout}
                    width={width}
                    steps={NEW_JOB_STEPS}
                    current={job.step}
                    onCurrentChange={job.setStep}
                    why={job.why}
                    count={job.step < NEW_JOB_STEPS.length ? job.count : undefined}
                    finish={job.finish(() => job.setStep(after ? NEW_JOB_STEPS.length : 0))}
                    after={
                        after
                            ? {
                                  ...FIRST_RUN,
                                  actions: (
                                      <>
                                          <Button variant="outline" size="sm" onClick={() => job.setStep(0)}>
                                              New job
                                          </Button>
                                          <Button size="sm">Open job</Button>
                                      </>
                                  ),
                              }
                            : undefined
                    }
                    onCancel={() => job.setStep(0)}
                    footer={after && job.step >= NEW_JOB_STEPS.length ? undefined : 'Draft saved'}
                >
                    {after && job.step >= NEW_JOB_STEPS.length ? <FirstRun /> : job.body}
                </WizardView>
            </Shell>
        </TooltipProvider>
    )
}

/** One upcoming run of a schedule, as the Schedules page lists it. */
interface Fire {
    id: string
    job: string
    at: number
}

const SCHEDULE_SPANS = [
    { value: '24h', label: '24 hours' },
    { value: '3d', label: '3 days' },
    { value: 'week', label: 'Week' },
] as const
type ScheduleSpan = (typeof SCHEDULE_SPANS)[number]['value']
const SPAN_MS: Record<ScheduleSpan, number> = { '24h': DAY, '3d': 3 * DAY, week: 7 * DAY }

const FIRE_COLUMNS: DataColumn<Fire>[] = [
    { id: 'job', header: 'Job', width: 'minmax(10rem,1fr)', cell: (fire) => <span className="font-mono">{fire.job}</span> },
    {
        id: 'at',
        header: 'At',
        width: '9rem',
        cell: (fire) => <span className="tabular-nums">{new Date(fire.at).toISOString().slice(5, 16).replace('T', ' ')}</span>,
    },
    {
        id: 'in',
        header: 'Starts',
        width: '7rem',
        align: 'end',
        cell: (fire) => <RelativeTime date={fire.at} now={new Date(NOW)} length="short" className="text-muted-foreground" />,
    },
]

/**
 * The schedules: every job's runs along one axis, the last ones beside the next, and the upcoming
 * runs listed under it. A job is chosen by its name, and its upcoming runs drag sideways to move its
 * schedule, the list following.
 */
function SchedulesPage() {
    const [collapsed, setCollapsed] = useState(false)
    const [span, setSpan] = useState<ScheduleSpan>('3d')
    const [selected, setSelected] = useState<string | null>('nightly-export')
    const [moved, setMoved] = useState<Record<string, number>>({})
    const ahead = SPAN_MS[span]
    const from = NOW - ahead / 2
    const to = NOW + ahead
    const lanes = lanesFrom(from, to).map((lane) => ({
        ...lane,
        runs: lane.runs.map((run) => (Number(run.at) > NOW ? { ...run, at: Number(run.at) + (moved[lane.id] ?? 0) } : run)),
    }))
    const fires: Fire[] = lanes
        .flatMap((lane) =>
            lane.runs
                .filter((run) => Number(run.at) > NOW && Number(run.at) <= to)
                .map((run) => ({ id: run.id, job: lane.id, at: Number(run.at) })),
        )
        .sort((left, right) => left.at - right.at)
    return (
        <TooltipProvider>
            <Shell
                rail={
                    <Rail
                        mark={<TidevannMark />}
                        name="Tidevann"
                        groups={railAt('schedules')}
                        defaultExpanded={['projects']}
                        collapsed={collapsed}
                        onCollapsedChange={setCollapsed}
                        foot={
                            <AccountMenu
                                name="ada"
                                image={pictureOf('ada')}
                                where="tidevann.example.org"
                                collapsed={collapsed}
                                onSignOut={() => undefined}
                            />
                        }
                    />
                }
                top={<TopBar trail={[{ label: 'Tidevann', href: '#' }, { label: 'Schedules' }]} />}
            >
                <Page>
                    <PageHeader
                        title="Schedules"
                        count={`${String(fires.length)} runs ahead`}
                        description="What the schedules will start, on the UTC clock."
                        actions={<Segmented label="Ahead" value={span} options={SCHEDULE_SPANS} onValueChange={setSpan} />}
                    />
                    <Stack gap="lg">
                        <RunTimeline
                            lanes={lanes}
                            from={from}
                            to={to}
                            now={NOW}
                            timeZone="UTC"
                            selected={selected}
                            onSelect={(id) => setSelected((current) => (current === id ? null : id))}
                            snap={15 * 60_000}
                            onShift={({ lane, by }) => setMoved((current) => ({ ...current, [lane]: (current[lane] ?? 0) + by }))}
                        />
                        <DataTable
                            columns={FIRE_COLUMNS}
                            rows={fires}
                            rowKey={(fire) => fire.id}
                            rowLabel={(fire) => fire.job}
                            words={{ rows: (count) => `${String(count)} ${count === 1 ? 'run' : 'runs'}` }}
                            minWidth="24rem"
                        />
                    </Stack>
                </Page>
            </Shell>
        </TooltipProvider>
    )
}

const meta: Meta = { title: 'Apps/Workspace' }
export default meta

/** The runs in a table with the chosen one in the side panel. */
export const ListAndPanel: StoryObj = { name: 'List and panel', render: (_, { globals }) => <Workspace globals={globals} /> }
/** The chosen run's command output in the side panel, colored as the program printed it. */
export const Output: StoryObj = { name: 'Run output', render: (_, { globals }) => <Workspace globals={globals} tab="output" /> }

/**
 * The runs waiting for a worker, in the order the scheduler takes them: a row dragged by its grip
 * goes to a new place, a line showing where, and Alt (Option) with the up and down arrows moves the
 * active row. Sorting or grouping the table draws it in that order instead, without the grips.
 */
export const Queue: StoryObj = { render: (_, { globals }) => <Workspace globals={globals} queue /> }

/** The schedules: each job's runs along one time axis above the upcoming runs; dragging the chosen job's upcoming runs moves its schedule. */
export const Schedules: StoryObj = { render: () => <SchedulesPage /> }

/** The runs with a log dock at the page's foot, its lines filtered by level. */
export const WithDock: StoryObj = { name: 'Log dock', render: (_, { globals }) => <Workspace globals={globals} dock /> }

/** The runs grouped by job, each head counting its runs; the Group choice and the dock's fold are kept for the next visit. */
export const Grouped: StoryObj = { render: (_, { globals }) => <Workspace globals={globals} grouped dock /> }

/**
 * The week's runs filtered from the table's bar (job, state, started by, the days they started
 * between, how long they took at least) under the saved views Failed this week and Mine, kept by
 * the app: picking a view sets the filters, the sort and the columns, and changing any of them
 * marks the view changed until it is saved as it is now, saved as a new view, or reset.
 */
export const SavedViewsStory: StoryObj = { name: 'Saved views', render: (_, { globals }) => <Workspace globals={globals} views /> }

/**
 * A new job on a page of its own, on its second step: the five steps down the side with what each
 * asks, the done one pressable to go back to, the source to choose under the page's title, and
 * Cancel, Back and Next across the foot. Below the `lg` breakpoint the steps move along the top.
 */
export const NewJob: StoryObj = { name: 'New job', render: () => <NewJobPage /> }

/** The same page with its steps along the top, over the step's body. */
export const NewJobTop: StoryObj = { name: 'Steps on top', render: () => <NewJobPage layout="top" /> }

/** The same page given its whole width (`width="full"`), as a step that is a map or a board takes it. */
export const NewJobWide: StoryObj = { name: 'Full width step', render: () => <NewJobPage width="full" /> }

/** `after`: the new job made, its first run shown as a step past the finish with its own verbs. */
export const NewJobAfter: StoryObj = { name: 'After the finish', render: () => <NewJobPage after /> }

/**
 * The frame every app has, all at once: the rail of places, the command palette open on its
 * places, scheme, density and themes (⌘K or Ctrl+K, or the top bar's search, opens it), and the
 * account in the rail's foot before anyone has signed in.
 */
export const Palette: StoryObj = { name: 'Command palette', render: (_, { globals }) => <Workspace globals={globals} palette /> }

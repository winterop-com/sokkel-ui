import type { Meta, StoryObj } from '@storybook/react-vite'
import type { Feature } from 'geojson'
import { CircleAlert, CircleCheck, Pause, Plus, TriangleAlert } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { ActivityList, type ActivityItem } from '@winterop-com/sokkel-ui/ActivityList'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { BarGauge } from '@winterop-com/sokkel-ui-charts/dashboard/BarGauge'
import { BarPanel } from '@winterop-com/sokkel-ui-charts/dashboard/BarPanel'
import { ChartPanel } from '@winterop-com/sokkel-ui-charts/dashboard/ChartPanel'
import { DashboardGrid, DashboardPanel, KpiRow } from '@winterop-com/sokkel-ui/dashboard/DashboardGrid'
import { DashboardRow } from '@winterop-com/sokkel-ui/dashboard/DashboardRow'
import { GaugePanel } from '@winterop-com/sokkel-ui-charts/dashboard/GaugePanel'
import { HeatmapPanel } from '@winterop-com/sokkel-ui-charts/dashboard/HeatmapPanel'
import type { PanelSeries } from '@winterop-com/sokkel-ui-charts/dashboard/series'
import { StatPanel } from '@winterop-com/sokkel-ui/dashboard/StatPanel'
import { tokenVar, type Threshold } from '@winterop-com/sokkel-ui/dashboard/thresholds'
import {
    DEFAULT_PRESETS,
    RefreshControl,
    TimeRangePicker,
    type RangePreset,
    type TimeRangeValue,
} from '@winterop-com/sokkel-ui/dashboard/TimeRange'
import { useRefresh } from '@winterop-com/sokkel-ui/hooks/use-refresh'
import { TimeSeriesPanel } from '@winterop-com/sokkel-ui-charts/dashboard/TimeSeriesPanel'
import { VariablesBar } from '@winterop-com/sokkel-ui/dashboard/VariablesBar'
import { BoundaryLayer } from '@winterop-com/sokkel-ui-maps/BoundaryLayer'
import { MapLegend } from '@winterop-com/sokkel-ui-maps/MapLegend'
import { MapOverlay, MapView } from '@winterop-com/sokkel-ui-maps/MapView'
import { PointLayer } from '@winterop-com/sokkel-ui-maps/PointLayer'
import { classCounts, sequentialScale } from '@winterop-com/sokkel-ui-maps/scale'
import { DropdownMenuItem, DropdownMenuSeparator } from '@winterop-com/sokkel-ui/primitives/dropdown-menu'
import { TooltipProvider } from '@winterop-com/sokkel-ui/primitives/tooltip'
import {
    BUCKETS,
    BY_STATE,
    DURATIONS,
    FAILURES,
    HEATMAP,
    HISTOGRAM,
    HOURS,
    JOBS,
    QUEUE,
    RUNS,
    RUNS_BY_JOB,
    TIMES,
    WORKERS,
} from '../fixtures/runs'
import { RUN_ROWS, RUN_STATES, STATE_COLORS } from '../fixtures/runRows'
import { TidevannMark } from '../fixtures/TidevannMark'
import { places, regions, sites } from '../map/data'
import { TopBar } from '@winterop-com/sokkel-ui/TopBar'
import { Columns, Row, Stack } from '@winterop-com/sokkel-ui/Layout'
import { GroupLabel } from '@winterop-com/sokkel-ui/GroupLabel'

/**
 * The panels a monitoring dashboard is made of: stat tiles colored by thresholds, gauges, bar
 * gauges, time series, bars, a heatmap, the variables bar and collapsible rows, on Tidevann's job
 * runs over one day.
 */
const meta: Meta = { title: 'Patterns/Monitoring/Dashboard panels' }
export default meta

function Ground({ title, children }: { title: string; children: ReactNode }) {
    return (
        <TooltipProvider>
            <div className="min-h-svh bg-background p-3 text-foreground md:p-4">
                <Stack gap="sm">
                    <TopBar mark={<TidevannMark />} trail={[{ label: 'Tidevann', href: '#' }, { label: title }]} />
                    {children}
                </Stack>
            </div>
        </TooltipProvider>
    )
}

const HIGH_IS_GOOD: Threshold[] = [{ color: 'critical' }, { value: 95, color: 'warning' }, { value: 99, color: 'good' }]
const LOW_IS_GOOD: Threshold[] = [{ color: 'good' }, { value: 60, color: 'warning' }, { value: 85, color: 'critical' }]
const FAILED_IS_BAD: Threshold[] = [{ color: 'good' }, { value: 1, color: 'critical' }]
const QUEUE_STEPS: Threshold[] = [{ color: 'good' }, { value: 20, color: 'warning' }, { value: 40, color: 'critical' }]

const RUN_SERIES: PanelSeries[] = [
    { name: 'Runs', values: RUNS, color: 'chart-2' },
    { name: 'Failures', values: FAILURES, color: 'status-failed' },
]
const JOB_SERIES: PanelSeries[] = JOBS.map((job) => ({ name: job, values: RUNS_BY_JOB[job] }))
const DURATION_SERIES: PanelSeries[] = [
    { name: 'p50', values: DURATIONS.p50, color: 'chart-3' },
    { name: 'p90', values: DURATIONS.p90, color: 'warning' },
    { name: 'p99', values: DURATIONS.p99, color: 'status-failed' },
]
const QUEUE_SERIES: PanelSeries[] = WORKERS.map((worker) => ({ name: worker, values: QUEUE[worker] }))
const STATE_SERIES: PanelSeries[] = [
    { name: 'Succeeded', values: BY_STATE.succeeded, color: 'status-succeeded' },
    { name: 'Failed', values: BY_STATE.failed, color: 'status-failed' },
    { name: 'Cancelled', values: BY_STATE.cancelled, color: 'status-cancelled' },
    { name: 'Skipped', values: BY_STATE.skipped, color: 'status-skipped' },
]
const HISTOGRAM_SERIES: PanelSeries[] = [{ name: 'Runs', values: HISTOGRAM, color: 'chart-2' }]
const SECONDS = (value: number) => `${value.toFixed(1)}s`

/**
 * Five key figures across the top of a dashboard, each with its change or a note. A phone sets them
 * two to a line, the fifth across the whole of its own.
 */
export const KeyFigures: StoryObj = {
    name: 'Key figures',
    render: () => (
        <Ground title="Key figures">
            <KpiRow
                items={[
                    { id: 'runs', label: 'Runs today', value: '3,526', change: '+6%', good: true },
                    { id: 'success', label: 'Success rate', value: '99.3', unit: '%', change: '+0.4 pts', good: true },
                    { id: 'median', label: 'Median run', value: '4.2', unit: 's', change: '+0.3s', good: false },
                    { id: 'queue', label: 'Queued', value: '30', note: 'on 4 workers' },
                    { id: 'failed', label: 'Failed', value: '2', note: 'nightly-export, sync-inventory' },
                ]}
            />
        </Ground>
    ),
}

/**
 * The same five figures with `phone="scroll"`: across a wide screen as before, and below `md` on one
 * short line at a smaller size without their notes, scrolling sideways with faded edges, so what
 * stands under the row starts high on a phone.
 */
export const KeyFiguresScroll: StoryObj = {
    name: 'Key figures, scrolling',
    render: () => (
        <Ground title="Key figures">
            <KpiRow
                phone="scroll"
                items={[
                    { id: 'runs', label: 'Runs today', value: '3,526', change: '+6%', good: true },
                    { id: 'success', label: 'Success rate', value: '99.3', unit: '%', change: '+0.4 pts', good: true },
                    { id: 'median', label: 'Median run', value: '4.2', unit: 's', change: '+0.3s', good: false },
                    { id: 'queue', label: 'Queued', value: '30', note: 'on 4 workers' },
                    { id: 'failed', label: 'Failed', value: '2', note: 'nightly-export, sync-inventory' },
                ]}
            />
        </Ground>
    ),
}

/**
 * Stat tiles: values inked by thresholds, tiles filled by them, a trend behind the value, a change,
 * and one with no data. The median's title is cut short by its tile and given whole on hover.
 */
export const StatTiles: StoryObj = {
    name: 'Stat tiles',
    render: () => (
        <Ground title="Stat tiles">
            <DashboardGrid dense>
                <StatPanel title="Success rate" value={99.3} unit="%" decimals={1} thresholds={HIGH_IS_GOOD} sparkline={RUNS} />
                <StatPanel title="Runs" value={3526} color="chart-2" sparkline={RUNS} delta="+6%" compared="vs yesterday" good />
                <StatPanel
                    title="Queue depth"
                    value={30}
                    thresholds={QUEUE_STEPS}
                    sparkline={QUEUE['worker-3']}
                    info="Runs waiting for a slot, every worker."
                />
                <StatPanel title="Failed now" value={0} thresholds={FAILED_IS_BAD} colorMode="background" href="#failed-runs" />
                <StatPanel
                    title="Median run time across every job and worker"
                    value={4.2}
                    unit="s"
                    color="chart-4"
                    colorMode="background"
                    sparkline={DURATIONS.p50}
                />
                <StatPanel title="Paused jobs" value={null} />
            </DashboardGrid>
        </Ground>
    ),
}

/**
 * Readings toward a target (`target`): a meter under each value, the reading filled in and a tick
 * at the target, its value written out under it; one over its target, one with its own range
 * (`targetRange`), and one with no data, which draws no meter.
 */
export const Targets: StoryObj = {
    render: () => (
        <Ground title="Targets">
            <DashboardGrid dense>
                <StatPanel title="Success rate" value={97.4} unit="%" decimals={1} target={99} targetRange={[90, 100]} />
                <StatPanel title="Runs today" value={3526} target={3000} />
                <StatPanel title="Exports sent" value={412} target={600} color="chart-2" />
                <StatPanel title="Digests sent" value={null} target={120} />
            </DashboardGrid>
        </Ground>
    ),
}

/** Gauges and bar gauges colored by where their readings fall among thresholds. */
export const Gauges: StoryObj = {
    render: () => (
        <Ground title="Gauges">
            <DashboardGrid dense>
                <GaugePanel title="Success rate" value={99.3} unit="%" decimals={1} thresholds={HIGH_IS_GOOD} label="today" />
                <GaugePanel title="Worker load" value={72} unit="%" thresholds={LOW_IS_GOOD} label="worker-3" />
                <GaugePanel title="Disk used" value={91} unit="%" thresholds={LOW_IS_GOOD} label="scheduler" />
                <BarGauge
                    title="Worker load"
                    span="half"
                    unit="%"
                    thresholds={LOW_IS_GOOD}
                    bars={[
                        { name: 'worker-1', value: 34 },
                        { name: 'worker-2', value: 58 },
                        { name: 'worker-3', value: 72 },
                        { name: 'worker-4', value: 91 },
                    ]}
                />
            </DashboardGrid>
        </Ground>
    ),
}

/** Time series: lines over fading areas, the runs so far today written in the head beside the title against yesterday (`figure`), percentiles with a threshold line, stacked areas, a legend table, and steps under a limit (`marks`), the axis reaching it. */
export const TimeSeries: StoryObj = {
    name: 'Time series',
    render: () => (
        <Ground title="Time series">
            <DashboardGrid dense>
                <TimeSeriesPanel
                    title="Runs and failures"
                    subtitle="every 15 min"
                    figure={{ value: 81, change: '+40%', good: true, compared: 'vs. yesterday at this time' }}
                    x={TIMES}
                    series={RUN_SERIES}
                    labelEvery={16}
                />
                <TimeSeriesPanel
                    title="Run duration"
                    info="Run duration at the 50th, 90th and 99th percentile."
                    x={TIMES}
                    series={DURATION_SERIES}
                    unit="s"
                    format={SECONDS}
                    fill="none"
                    thresholds={[{ color: 'good' }, { value: 30, color: 'critical' }]}
                    legend="table"
                    labelEvery={16}
                />
                <TimeSeriesPanel
                    title="Runs by job"
                    subtitle="stacked"
                    x={TIMES}
                    series={JOB_SERIES}
                    stacked
                    legend="table"
                    labelEvery={16}
                />
                <TimeSeriesPanel
                    title="Queue depth"
                    x={TIMES}
                    series={QUEUE_SERIES}
                    step
                    marks={[{ value: 40, label: 'Limit', color: 'warning' }]}
                    labelEvery={16}
                />
            </DashboardGrid>
        </Ground>
    ),
}

/** Bars stacked by state per hour, with the failures so far today in the head, and a histogram of run durations with tall touching bars. */
export const Bars: StoryObj = {
    render: () => (
        <Ground title="Bars">
            <DashboardGrid dense>
                <BarPanel
                    title="Runs by state"
                    subtitle="per hour"
                    figure={{ value: 17, unit: 'failed', change: '\u22123', good: true, compared: 'vs. yesterday' }}
                    x={HOURS}
                    series={STATE_SERIES}
                    stacked
                    labelEvery={3}
                />
                <BarPanel title="Run duration" subtitle="distribution" x={BUCKETS} series={HISTOGRAM_SERIES} gap="tight" />
            </DashboardGrid>
        </Ground>
    ),
}

const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const FAILED_NIGHTS: PanelSeries[] = [{ name: 'Failed', values: [0, 1, 0, 0, 1, 1, 0], color: 'status-failed' }]
const RETRY_SERIES: PanelSeries[] = [
    { name: 'sync-inventory', values: [1, 0, 2, 1, 0, 0, 1] },
    { name: 'send-digest', values: [0, 0, 1, 0, 0, 1, 0] },
]

/**
 * Counts too small to need fractions: nightly-export's failures a night, none or one, and retries a
 * day. With `decimals={0}` the value axis ticks at whole figures only, 0 and 1, never at 0.2 or 0.5.
 */
export const Counts: StoryObj = {
    render: () => (
        <Ground title="Counts">
            <DashboardGrid dense>
                <BarPanel title="nightly-export failures" subtitle="per night" x={WEEK} series={FAILED_NIGHTS} decimals={0} />
                <TimeSeriesPanel title="Retries" subtitle="per day" x={WEEK} series={RETRY_SERIES} decimals={0} fill="none" step />
            </DashboardGrid>
        </Ground>
    ),
}

/**
 * A main figure in the head of a panel. It is 16 after a subtitle and 8 after a title, so that the
 * subtitle and the figure do not read as one phrase. In a narrow panel, it goes below the title.
 */
export const HeadFigures: StoryObj = {
    name: 'Head figures',
    render: () => (
        <Ground title="Head figures">
            <DashboardGrid dense>
                <DashboardPanel title="Runs" subtitle="today" figure={{ value: 81, unit: 'runs', change: '+40%', good: true }}>
                    <p className="text-sm text-muted-foreground">nightly-export ran the most.</p>
                </DashboardPanel>
                <DashboardPanel title="Failures" figure={{ value: 3, change: '-2', good: true }}>
                    <p className="text-sm text-muted-foreground">All in sync-inventory.</p>
                </DashboardPanel>
                <TimeSeriesPanel
                    title="Retries"
                    subtitle="per day"
                    figure={{ value: 7, unit: 'retries' }}
                    x={WEEK}
                    series={RETRY_SERIES}
                    decimals={0}
                    fill="none"
                />
            </DashboardGrid>
        </Ground>
    ),
}

const MONTHS = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const FIRST_MONTH: PanelSeries[] = [{ name: 'nightly-export', values: [null, null, null, null, 42, null] }]
const BROKEN_RUNS: PanelSeries[] = [
    { name: 'sync-inventory', values: [31, 34, null, 28, null, 36] },
    { name: 'send-digest', values: [12, 14, 13, 17, 16, 18] },
]

/**
 * A figure with none before or after it: a line has nothing to join it to, so it is a dot. A series
 * with one month of figures, and one whose gaps leave months alone beside a whole line.
 */
export const LonePoints: StoryObj = {
    name: 'Lone points',
    render: () => (
        <Ground title="Lone points">
            <DashboardGrid dense>
                <TimeSeriesPanel title="Runs, first month" subtitle="per month" x={MONTHS} series={FIRST_MONTH} />
                <TimeSeriesPanel title="Runs with gaps" subtitle="per month" x={MONTHS} series={BROKEN_RUNS} fill="none" />
            </DashboardGrid>
        </Ground>
    ),
}

/** Runs per hour and duration bucket, on one hue and on a scale through three; and runs by weekday and hour read as a table, Monday on top (`firstRow`). */
export const Heatmap: StoryObj = {
    render: () => (
        <Ground title="Heatmap">
            <DashboardGrid dense>
                <HeatmapPanel title="Run duration" subtitle="by hour" x={HOURS} y={BUCKETS} cells={HEATMAP} labelEvery={3} />
                <HeatmapPanel
                    title="Run duration"
                    subtitle="by hour"
                    x={HOURS}
                    y={BUCKETS}
                    cells={HEATMAP}
                    scale={['chart-2', 'chart-3', 'warning', 'critical']}
                    labelEvery={3}
                />
                <HeatmapPanel
                    title="Runs"
                    subtitle="by weekday and hour"
                    x={HOURS_OF_DAY}
                    y={WEEKDAYS}
                    firstRow="top"
                    cells={WEEK_CELLS}
                    labelEvery={3}
                    span="full"
                />
            </DashboardGrid>
        </Ground>
    ),
}

const STATE_ORDER = [...RUN_STATES]
const HOURS_OF_DAY = Array.from({ length: 24 }, (_, hour) => `${String(hour).padStart(2, '0')}:00`)
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
/** Runs by weekday and hour: busy on working days' mornings, quiet at night and at the weekend. */
const WEEK_CELLS = WEEKDAYS.flatMap((_, day) =>
    HOURS_OF_DAY.map((_, hour) => {
        const working = day < 5 ? 1 : 0.3
        const daytime = hour >= 7 && hour <= 18 ? 1 + ((hour * 7 + day * 3) % 5) / 4 : 0.2
        return [hour, day, Math.round(12 * working * daytime)] as const
    }),
)

/** Charts drawn from a month of runs where no other panel draws them: a ring of states, runs as points, and when they start. */
export const ChartPanels: StoryObj = {
    name: 'Chart panels',
    render: () => (
        <Ground title="Chart panels">
            <DashboardGrid dense>
                <ChartPanel
                    kind="donut"
                    title="Runs by state"
                    subtitle="October"
                    rows={RUN_ROWS}
                    x="state"
                    order={STATE_ORDER}
                    colors={STATE_COLORS}
                    span="third"
                    bodyClassName="h-56"
                />
                <ChartPanel
                    kind="scatter"
                    title="Duration against rows"
                    subtitle="each run"
                    rows={RUN_ROWS}
                    x="rows"
                    y="duration"
                    series="project"
                    unit=" s"
                    span="third"
                    bodyClassName="h-56"
                />
                <ChartPanel
                    kind="heatmap"
                    title="When runs start"
                    subtitle="hour by weekday"
                    rows={RUN_ROWS}
                    x="hour"
                    series="weekday"
                    order={HOURS_OF_DAY}
                    seriesOrder={WEEKDAYS}
                    legend="none"
                    span="third"
                    bodyClassName="h-[15.75rem]"
                />
            </DashboardGrid>
        </Ground>
    ),
}

/** A panel's menu: View opens the panel in its window from the menu, as its expand button does. */
function PanelMenu({ onView }: { onView?: () => void }) {
    return (
        <>
            {onView !== undefined && <DropdownMenuItem onClick={onView}>View</DropdownMenuItem>}
            <DropdownMenuItem>Inspect data</DropdownMenuItem>
            <DropdownMenuItem>Edit</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive">Delete</DropdownMenuItem>
        </>
    )
}

function PanelMenus() {
    const [viewing, setViewing] = useState<string | null>(null)
    const view = (id: string) => ({
        expanded: viewing === id,
        onExpandedChange: (open: boolean) => setViewing(open ? id : null),
    })
    return (
        <Ground title="Panel menus">
            <DashboardGrid dense>
                <StatPanel
                    title="Success rate"
                    value={99.3}
                    unit="%"
                    decimals={1}
                    thresholds={HIGH_IS_GOOD}
                    sparkline={RUNS}
                    menu={<PanelMenu />}
                />
                <StatPanel title="Failed now" value={0} thresholds={FAILED_IS_BAD} colorMode="background" menu={<PanelMenu />} />
                <GaugePanel
                    title="Worker load"
                    value={72}
                    unit="%"
                    thresholds={LOW_IS_GOOD}
                    label="worker-3"
                    menu={<PanelMenu onView={() => setViewing('load')} />}
                    {...view('load')}
                />
                <TimeSeriesPanel
                    title="Runs and failures"
                    subtitle="every 15 min"
                    x={TIMES}
                    series={RUN_SERIES}
                    labelEvery={16}
                    menu={<PanelMenu onView={() => setViewing('runs')} />}
                    {...view('runs')}
                />
            </DashboardGrid>
        </Ground>
    )
}

/**
 * Panels with a menu behind their more button, a stat tile's in its head and a chart panel's
 * after its export and expand tools. View opens a chart panel in its window from the menu, held
 * by the app through `expanded`.
 */
export const PanelMenusStory: StoryObj = { name: 'Panel menus', render: () => <PanelMenus /> }

function PanelStates() {
    return (
        <Ground title="Panel states">
            <DashboardGrid>
                <StatPanel title="Runs today" value={248} stale="Updated 12 min ago" />
                <StatPanel title="Failed now" value={null} error onRetry={() => undefined} />
                <DashboardPanel title="Queue" subtitle="last hour" span="third" empty />
                <DashboardPanel
                    title="Workers"
                    subtitle="now"
                    span="third"
                    error="The workers could not be read."
                    technical="GET https://api.example.org/v1/workers: 503 Service Unavailable"
                    onRetry={() => undefined}
                />
                <ChartPanel
                    kind="donut"
                    title="Runs by state"
                    subtitle="October"
                    rows={RUN_ROWS}
                    x="state"
                    order={STATE_ORDER}
                    colors={STATE_COLORS}
                    span="half"
                    stale="Updated 2 h ago"
                />
                <ChartPanel
                    kind="donut"
                    title="Runs by project"
                    subtitle="October"
                    rows={RUN_ROWS}
                    x="state"
                    span="half"
                    error
                    onRetry={() => undefined}
                />
                <TimeSeriesPanel
                    title="Runs and failures"
                    subtitle="every 15 min"
                    x={[]}
                    series={[]}
                    span="full"
                    error="The run history could not be read."
                    technical="GET https://api.example.org/v1/runs?every=15m: 504 Gateway Timeout"
                    onRetry={() => undefined}
                />
            </DashboardGrid>
        </Ground>
    )
}

/**
 * Each way a panel can stand apart from its data, on a stat tile, a panel, a chart panel and a time series panel: no
 * data, a failed query in its content's place with Retry and the raw message folded away, and
 * figures kept but stale, marked in the head with since when.
 */
export const PanelStatesStory: StoryObj = { name: 'Panel states', render: () => <PanelStates /> }

const CAPACITY: Threshold[] = [{ color: 'critical' }, { value: 100, color: 'warning' }, { value: 300, color: 'good' }]
const capacityScale = sequentialScale({
    breaks: [100, 300],
    colors: CAPACITY.map((step) => tokenVar(step.color)),
    format: (value) => value.toLocaleString('en-US'),
})
const capacityOf = (place: Feature) => sites[String(place.id)]?.capacity
const capacityTally = classCounts(
    capacityScale,
    places.features.map((place) => capacityOf(place)),
)

/** A map filling a panel: sites as points in the colors of a threshold scale, with the scale's key and the count in each band. */
export const MapPanel: StoryObj = {
    name: 'Map panel',
    render: () => (
        <Ground title="Map panel">
            <DashboardGrid>
                <DashboardPanel title="Sites" subtitle="by capacity" span="full" flush>
                    <MapView label="Sites by capacity" framed={false} className="h-96">
                        <BoundaryLayer id="regions" data={regions} interactive={false} />
                        <PointLayer id="sites" data={places} scale={capacityScale} value={capacityOf} radius={4} />
                        <MapOverlay corner="bottom-left">
                            <MapLegend
                                title="Capacity"
                                description="People each site holds"
                                scale={capacityScale}
                                layout="list"
                                shape="point"
                                counts={capacityTally.counts}
                                noData="Planned"
                                noDataCount={capacityTally.noData}
                            />
                        </MapOverlay>
                    </MapView>
                </DashboardPanel>
            </DashboardGrid>
        </Ground>
    ),
}

const ACTIVITY: ActivityItem[] = [
    { id: 'failed', icon: <CircleAlert />, tone: 'critical', text: 'nightly-export failed at validate', when: '2m ago', unread: true },
    { id: 'queue', icon: <TriangleAlert />, tone: 'warning', text: 'worker-3 queue passed 20', when: '14m ago', unread: true },
    { id: 'done', icon: <CircleCheck />, tone: 'good', text: 'rebuild-index succeeded in 6m 03s', when: '25m ago' },
    { id: 'paused', icon: <Pause />, tone: 'quiet', text: 'ada paused send-digest', when: '1h ago' },
    { id: 'added', icon: <Plus />, tone: 'info', text: 'grace added the job sync-inventory', when: '3h ago' },
]

function ActivityBeside() {
    const [items, setItems] = useState(ACTIVITY)
    const unread = items.filter((item) => item.unread === true).length
    return (
        <Ground title="Activity panel">
            <DashboardGrid>
                <TimeSeriesPanel
                    title="Runs and failures"
                    subtitle="today"
                    span="two-thirds"
                    x={TIMES}
                    series={RUN_SERIES}
                    bodyClassName="h-72"
                />
                <DashboardPanel
                    title="Activity"
                    subtitle={`${String(unread)} unread`}
                    span="third"
                    flush
                    actions={
                        <Button
                            variant="ghost"
                            size="xs"
                            disabled={unread === 0}
                            onClick={() => setItems((was) => was.map((item) => ({ ...item, unread: false })))}
                        >
                            Mark all read
                        </Button>
                    }
                >
                    <ActivityList
                        items={items}
                        head={false}
                        onRead={(id) => setItems((was) => was.map((item) => (item.id === id ? { ...item, unread: false } : item)))}
                    />
                </DashboardPanel>
            </DashboardGrid>
        </Ground>
    )
}

/**
 * An activity list in a panel beside a chart: the panel's head names it, says how many are unread
 * and holds Mark all read, so the list draws no head of its own, and it fills the panel the chart
 * stretches.
 */
export const ActivityPanel: StoryObj = { name: 'Activity panel', render: () => <ActivityBeside /> }

const PROJECTS = [
    { value: 'harbor', label: 'harbor' },
    { value: 'juniper', label: 'juniper' },
    { value: 'larkspur', label: 'larkspur' },
]
const JOB_OPTIONS = [{ value: 'all', label: 'All' }, ...JOBS.map((job) => ({ value: job, label: job }))]

function Variables() {
    const [project, setProject] = useState('larkspur')
    const [job, setJob] = useState('all')
    const [live, setLive] = useState(true)
    const [range, setRange] = useState<TimeRangeValue>({ preset: '24h' })
    const [interval, setInterval] = useState(30)
    const [paused, setPaused] = useState(true)
    // A refresh that takes a moment, as a fetch does, run on the control's interval and pause.
    const auto = useRefresh(() => new Promise((done) => window.setTimeout(done, 800)), { interval, paused })
    return (
        <Ground title="Variables">
            <VariablesBar
                variables={[
                    { kind: 'select', id: 'project', label: 'project', value: project, options: PROJECTS, onValueChange: setProject },
                    { kind: 'select', id: 'job', label: 'job', value: job, options: JOB_OPTIONS, onValueChange: setJob },
                    { kind: 'toggle', id: 'live', label: 'live', checked: live, onCheckedChange: setLive },
                ]}
                end={
                    <>
                        <TimeRangePicker
                            value={range}
                            onValueChange={setRange}
                            defaultMonth={new Date(2026, 10, 1)}
                            today={new Date(2026, 10, 4)}
                        />
                        <RefreshControl
                            onRefresh={auto.refresh}
                            refreshing={auto.refreshing}
                            interval={interval}
                            onIntervalChange={setInterval}
                            intervals={[0, 5, 10, 30]}
                            paused={paused}
                            onPausedChange={setPaused}
                        />
                    </>
                }
            />
        </Ground>
    )
}

/**
 * The variables bar: two dropdown filters and a toggle, with the range and refresh at the end, the
 * refresh with its own intervals and a pause, held paused until it is resumed. `useRefresh` runs the refresh on the chosen interval
 * unless paused, and at once on a press, the button spinning while it runs.
 */
export const VariablesStory: StoryObj = { name: 'Variables bar', render: () => <Variables /> }

function OpenRange() {
    const [range, setRange] = useState<TimeRangeValue>({ preset: '24h' })
    return (
        <Row gap="none" align="stretch" justify="end" className="min-h-svh bg-background p-6 text-foreground">
            <TimeRangePicker
                value={range}
                onValueChange={setRange}
                defaultMonth={new Date(2026, 9, 1)}
                today={new Date(2026, 9, 20)}
                defaultOpen
            />
        </Row>
    )
}

function OpenTimedRange() {
    const [range, setRange] = useState<TimeRangeValue>({ from: new Date(2026, 9, 14, 9, 30), to: new Date(2026, 9, 16, 17, 0) })
    return (
        <Row gap="none" align="stretch" justify="end" className="min-h-svh bg-background p-6 text-foreground">
            <TimeRangePicker
                value={range}
                onValueChange={setRange}
                times
                defaultMonth={new Date(2026, 9, 1)}
                today={new Date(2026, 9, 20)}
                defaultOpen
            />
        </Row>
    )
}

function OpenLimitedRange() {
    const [range, setRange] = useState<TimeRangeValue>({ preset: '7d' })
    return (
        <Row gap="none" align="stretch" justify="end" className="min-h-svh bg-background p-6 text-foreground">
            <TimeRangePicker
                value={range}
                onValueChange={setRange}
                max={new Date(2026, 9, 20)}
                maxDays={14}
                today={new Date(2026, 9, 20)}
                defaultOpen
            />
        </Row>
    )
}

/** The default presets and two whole months, as an app that reports by month offers them. */
const MONTH_PRESETS: RangePreset[] = [
    ...DEFAULT_PRESETS,
    { id: 'sep', label: 'September', from: new Date(2026, 8, 1), to: new Date(2026, 8, 30) },
    { id: 'aug', label: 'August', from: new Date(2026, 7, 1), to: new Date(2026, 7, 31) },
]

function OpenEarlyRange() {
    const [range, setRange] = useState<TimeRangeValue>({ preset: '7d' })
    return (
        <Row gap="none" align="stretch" justify="end" className="min-h-svh bg-background p-6 text-foreground">
            <TimeRangePicker
                value={range}
                onValueChange={setRange}
                presets={MONTH_PRESETS}
                min={new Date(2026, 7, 15)}
                max={new Date(2026, 9, 15)}
                defaultMonth={new Date(2026, 8, 1)}
                today={new Date(2026, 9, 20)}
                defaultOpen
            />
        </Row>
    )
}

/** The range picker open: presets beside a calendar for a range of its own. */
export const TimeRange: StoryObj = { name: 'Time range', render: () => <OpenRange /> }

/** A custom range with a time of day at each end, typed or picked under the calendar, and named with its times. */
export const TimedRange: StoryObj = { name: 'Range with times', render: () => <OpenTimedRange /> }

/**
 * A range over the past, as a server that reads at most two weeks serves: no day after today
 * (`max`), the longest span said beside the heading (`maxDays`), the presets longer than it turned
 * off, and, once a first day is picked, no day further from it than 14 days reach.
 */
export const LimitedRange: StoryObj = { name: 'Range limits', render: () => <OpenLimitedRange /> }

/**
 * A range over data that stops before today, as a server that has read up to the 15th serves on the
 * 20th: no day after `max` or before `min`. The relative presets end on the 15th and keep their
 * length, so the last 90 days, which would start before `min`, are turned off rather than shortened,
 * as is August, a month starting before it.
 */
export const EarlyRange: StoryObj = { name: 'Range ending early', render: () => <OpenEarlyRange /> }

/** Rows grouping panels: one open, one collapsed saying how many panels it holds. */
export const Rows: StoryObj = {
    render: () => (
        <Ground title="Rows">
            <DashboardRow title="Overview" count={3}>
                <StatPanel title="Success rate" value={99.3} unit="%" decimals={1} thresholds={HIGH_IS_GOOD} sparkline={RUNS} />
                <StatPanel title="Runs" value={3526} color="chart-2" sparkline={RUNS} />
                <StatPanel title="Failed now" value={0} thresholds={FAILED_IS_BAD} colorMode="background" />
            </DashboardRow>
            <DashboardRow title="Workers" count={2} defaultOpen={false}>
                <TimeSeriesPanel title="Queue depth" x={TIMES} series={QUEUE_SERIES} />
            </DashboardRow>
        </Ground>
    ),
}

/** One option of the hierarchy comparison: its letter and name over the panels it draws. */
function Option({ name, children }: { name: string; children: ReactNode }) {
    return (
        <Stack gap="sm">
            <GroupLabel>{name}</GroupLabel>
            {children}
        </Stack>
    )
}

function Hierarchy() {
    return (
        <Ground title="Figure hierarchy">
            <Columns count={3} min="md">
                <Option name="A · As now: every reading a tile, solid fills for several">
                    <DashboardGrid dense>
                        <StatPanel
                            title="Runs"
                            value={3526}
                            color="chart-2"
                            colorMode="background"
                            sparkline={RUNS}
                            delta="+6%"
                            compared="vs yesterday"
                            good
                        />
                        <StatPanel
                            title="Success rate"
                            value={99.3}
                            unit="%"
                            decimals={1}
                            thresholds={HIGH_IS_GOOD}
                            colorMode="background"
                        />
                        <StatPanel title="Failed now" value={2} thresholds={FAILED_IS_BAD} colorMode="background" />
                        <StatPanel
                            title="Median run"
                            value={4.2}
                            unit="s"
                            color="chart-4"
                            colorMode="background"
                            sparkline={DURATIONS.p50}
                        />
                        <StatPanel title="Queue depth" value={30} thresholds={QUEUE_STEPS} sparkline={QUEUE['worker-3']} />
                        <StatPanel title="Paused jobs" value={1} />
                    </DashboardGrid>
                </Option>
                <Option name="B · Ink by default, a fill only for what needs attention">
                    <DashboardGrid dense>
                        <StatPanel title="Runs" value={3526} color="chart-2" sparkline={RUNS} delta="+6%" compared="vs yesterday" good />
                        <StatPanel title="Success rate" value={99.3} unit="%" decimals={1} thresholds={HIGH_IS_GOOD} />
                        <StatPanel title="Failed now" value={2} thresholds={FAILED_IS_BAD} colorMode="background" href="#failed-runs" />
                        <StatPanel title="Median run" value={4.2} unit="s" colorMode="none" sparkline={DURATIONS.p50} />
                        <StatPanel title="Queue depth" value={30} thresholds={QUEUE_STEPS} sparkline={QUEUE['worker-3']} />
                        <StatPanel title="Paused jobs" value={1} colorMode="none" />
                    </DashboardGrid>
                </Option>
                <Option name="C · Two tiers: the main figures as one strip, the rest as quiet tiles">
                    <Stack gap="sm">
                        <KpiRow
                            items={[
                                { id: 'runs', label: 'Runs', value: '3,526', change: '+6%', good: true },
                                { id: 'success', label: 'Success rate', value: '99.3', unit: '%', change: '+0.4 pts', good: true },
                                { id: 'median', label: 'Median run', value: '4.2', unit: 's', change: '+0.3s', good: false },
                            ]}
                        />
                        <DashboardGrid dense>
                            <StatPanel title="Failed now" value={2} thresholds={FAILED_IS_BAD} colorMode="background" href="#failed-runs" />
                            <StatPanel
                                title="Queue depth"
                                value={30}
                                thresholds={QUEUE_STEPS}
                                colorMode="none"
                                sparkline={QUEUE['worker-3']}
                            />
                            <StatPanel title="Paused jobs" value={1} colorMode="none" />
                        </DashboardGrid>
                    </Stack>
                </Option>
            </Columns>
        </Ground>
    )
}

/**
 * Three ways to give a dashboard's figures a hierarchy, side by side over the same readings, one
 * of them past its threshold (two runs failed): A as the dashboards draw them now, B with values
 * inked and a solid fill only where something needs attention, and C with the main figures as one
 * quiet strip over plain supporting tiles. For the owner to choose from.
 */
export const FigureHierarchy: StoryObj = { name: 'Figure hierarchy', render: () => <Hierarchy /> }

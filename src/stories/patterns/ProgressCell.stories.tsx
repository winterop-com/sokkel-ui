import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'

import { type DataColumn, type DataSort, DataTable } from '@winterop-com/sokkel-ui/DataTable'
import { DescriptionList } from '@winterop-com/sokkel-ui/DescriptionList'
import { Stack } from '@winterop-com/sokkel-ui/Layout'
import { ProgressCell, progressCountChars, progressShare } from '@winterop-com/sokkel-ui/ProgressCell'
import { type Status, StatusChip } from '@winterop-com/sokkel-ui/StatusChip'
import { makeRuns, STEPS, type TableRun } from '../fixtures/tableRuns'

/**
 * How far a thing with counted steps has come, small enough for a table's cell: a thin bar and the
 * count after it. Partial in primary, good once every step is done, critical when it failed, the
 * count fainter with nothing done, and faded for a row that is no longer going. A column of them
 * sorts by the share done (`progressShare`), and lines its bars up by giving every cell the room
 * of the widest count (`countChars`).
 */
const meta: Meta = { title: 'Patterns/Data/Progress cell', parameters: { frame: 'padded' } }
export default meta

/** A run of a job, with its steps counted. */
interface StepRun {
    id: string
    job: string
    state: Status
    done: number
    steps: number
}

/** Twelve runs of the day, from the newest: going, finished, failed, waiting, and stopped. */
const RUNS: StepRun[] = [
    { id: 'run_8f3a00', job: 'nightly-export', state: 'running', done: 3, steps: 5 },
    { id: 'run_8f3a01', job: 'sync-inventory', state: 'succeeded', done: 1, steps: 1 },
    { id: 'run_8f3a02', job: 'rebuild-index', state: 'queued', done: 0, steps: 5 },
    { id: 'run_8f3a03', job: 'send-digest', state: 'running', done: 1, steps: 2 },
    { id: 'run_8f3a04', job: 'import-orders', state: 'cancelled', done: 2, steps: 3 },
    { id: 'run_8f3a05', job: 'nightly-export', state: 'succeeded', done: 5, steps: 5 },
    { id: 'run_8f3a06', job: 'sync-inventory', state: 'failed', done: 2, steps: 4 },
    { id: 'run_8f3a07', job: 'rebuild-index', state: 'skipped', done: 2, steps: 8 },
    { id: 'run_8f3a08', job: 'send-digest', state: 'running', done: 7, steps: 12 },
    { id: 'run_8f3a09', job: 'import-orders', state: 'succeeded', done: 3, steps: 3 },
    { id: 'run_8f3a0a', job: 'nightly-export', state: 'cancelled', done: 4, steps: 5 },
    { id: 'run_8f3a0b', job: 'sync-inventory', state: 'running', done: 1, steps: 4 },
]

/** A run no longer going is drawn quiet. */
const stopped = (state: Status) => state === 'cancelled' || state === 'skipped'

/** The widest count the rows hold, so every bar in the column starts and ends in line. */
const widest = (rows: readonly { steps: number }[]) => Math.max(...rows.map((row) => progressCountChars(row.steps)))

/** The columns of a runs table with a Progress column; `quiet` draws stopped runs faded. */
function columns(rows: readonly StepRun[], { quiet = true } = {}): DataColumn<StepRun>[] {
    const chars = widest(rows)
    return [
        { id: 'id', header: 'Run', width: '8rem', cell: (run) => <span className="font-mono">{run.id}</span>, sortValue: (run) => run.id },
        {
            id: 'job',
            header: 'Job',
            width: 'minmax(9rem,1fr)',
            cell: (run) => <span className="font-mono">{run.job}</span>,
            sortValue: (run) => run.job,
        },
        { id: 'state', header: 'State', width: '7.5rem', cell: (run) => <StatusChip status={run.state} />, sortValue: (run) => run.state },
        {
            id: 'progress',
            header: 'Progress',
            width: 'minmax(9rem,12rem)',
            cell: (run) => (
                <ProgressCell
                    value={run.done}
                    max={run.steps}
                    failed={run.state === 'failed'}
                    quiet={quiet && stopped(run.state)}
                    countChars={chars}
                />
            ),
            sortValue: (run) => progressShare(run.done, run.steps),
        },
    ]
}

/** One cell in each of its states: partial, done, nothing done yet, failed, and quiet. */
export const States: StoryObj = {
    parameters: { frame: 'column' },
    render: () => (
        <Stack gap="sm" className="max-w-xs">
            <DescriptionList
                items={[
                    { term: 'Partial', value: <ProgressCell value={2} max={3} /> },
                    { term: 'Done', value: <ProgressCell value={5} max={5} /> },
                    { term: 'Nothing done', value: <ProgressCell value={0} max={5} /> },
                    { term: 'Failed', value: <ProgressCell value={2} max={4} failed /> },
                    { term: 'Quiet', value: <ProgressCell value={2} max={3} quiet /> },
                    { term: 'Quiet and done', value: <ProgressCell value={1} max={1} quiet /> },
                ]}
            />
        </Stack>
    ),
}

/** The partial bar in good with `tone="good"`, for a table where every step done is a good thing, beside the primary default. */
export const GoodTone: StoryObj = {
    name: 'Good tone',
    parameters: { frame: 'column' },
    render: () => (
        <Stack gap="sm" className="max-w-xs">
            <DescriptionList
                items={[
                    { term: 'Primary', value: <ProgressCell value={3} max={5} /> },
                    { term: 'Good', value: <ProgressCell value={3} max={5} tone="good" /> },
                    { term: 'Good, quiet', value: <ProgressCell value={3} max={5} tone="good" quiet /> },
                ]}
            />
        </Stack>
    ),
}

/** A runs table with a Progress column: each run's steps done of its steps. */
export const RunsTable: StoryObj = {
    name: 'Runs table',
    render: () => <DataTable columns={columns(RUNS, { quiet: false })} rows={RUNS} rowKey={(run) => run.id} />,
}

/** Stopped runs (cancelled, skipped) drawn quiet, so the runs still going and the ones that failed stand out. */
export const QuietRows: StoryObj = {
    name: 'Quiet rows',
    render: () => <DataTable columns={columns(RUNS)} rows={RUNS} rowKey={(run) => run.id} />,
}

/** Sorted by progress, most done first: by the share of the steps done, so 7 of 12 sorts between 1 of 2 and 2 of 3. */
export const SortedByProgress: StoryObj = {
    name: 'Sorted',
    render: function Sorted() {
        const [sort, setSort] = useState<DataSort | null>({ column: 'progress', direction: 'desc' })
        return <DataTable columns={columns(RUNS)} rows={RUNS} rowKey={(run) => run.id} sort={sort} onSortChange={setSort} />
    },
}

/** The quiet rows at compact density: the rows shorter, the bar and the count as they are. */
export const Compact: StoryObj = {
    globals: { density: 'compact' },
    render: () => <DataTable columns={columns(RUNS)} rows={RUNS} rowKey={(run) => run.id} />,
}

/** Each step of a table run's five, counted from the step it reached. */
const stepsDone = (run: TableRun) => {
    const at = STEPS.indexOf(run.step)
    if (run.state === 'succeeded') return STEPS.length
    if (run.state === 'queued') return 0
    return at
}

/** Five hundred runs filling the canvas, sorted by progress, the stopped ones quiet. */
const LONG: StepRun[] = makeRuns(500).map((run) => ({
    id: run.id,
    job: run.job,
    state: run.state,
    done: stepsDone(run),
    steps: STEPS.length,
}))

/** Five hundred runs filling the canvas, each with its Progress; the head sorts them by the share of steps done. */
export const LongTable: StoryObj = {
    name: 'Long table',
    parameters: { frame: 'none' },
    render: () => (
        <Stack gap="none" className="h-svh bg-background p-4 text-foreground">
            <DataTable className="flex-1" columns={columns(LONG)} rows={LONG} rowKey={(run) => run.id} />
        </Stack>
    ),
}

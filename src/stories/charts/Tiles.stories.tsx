import type { Meta, StoryObj } from '@storybook/react-vite'

import { DashboardGrid } from '@winterop-com/sokkel-ui/dashboard/DashboardGrid'
import { StatPanel } from '@winterop-com/sokkel-ui/dashboard/StatPanel'
import type { Threshold } from '@winterop-com/sokkel-ui/dashboard/thresholds'
import { WEEKLY_FAILURE_RATE, WEEKLY_RUNS, WEEKLY_SUCCESS_RATE } from '../fixtures/scores'
import { Ground } from './Ground'

/** Single values with a target: the reading, its trend behind it, the change, and a meter toward what it aims for. */
const meta: Meta = { title: 'Charts/Tiles' }
export default meta

const SUCCESS: Threshold[] = [{ color: 'critical' }, { value: 97, color: 'warning' }, { value: 98.5, color: 'good' }]
const FAILURES: Threshold[] = [{ color: 'good' }, { value: 1.5, color: 'warning' }, { value: 2.5, color: 'critical' }]
const COVERAGE: Threshold[] = [{ color: 'critical' }, { value: 60, color: 'warning' }, { value: 80, color: 'good' }]

/** Four tiles with targets: a rate short of its target, one under its ceiling, a count past its goal, and one filled by its band. */
export const Targets: StoryObj = {
    render: () => (
        <Ground title="This week" columns={1}>
            <DashboardGrid dense>
                <StatPanel
                    title="Success rate"
                    value={WEEKLY_SUCCESS_RATE[WEEKLY_SUCCESS_RATE.length - 1]}
                    unit="%"
                    decimals={1}
                    thresholds={SUCCESS}
                    sparkline={WEEKLY_SUCCESS_RATE}
                    delta="+0.2%"
                    good
                    target={99}
                    targetRange={[95, 100]}
                    span="quarter"
                />
                <StatPanel
                    title="Failure rate"
                    value={WEEKLY_FAILURE_RATE[WEEKLY_FAILURE_RATE.length - 1]}
                    unit="%"
                    decimals={2}
                    thresholds={FAILURES}
                    sparkline={WEEKLY_FAILURE_RATE}
                    delta="-0.12%"
                    good
                    target={1.5}
                    targetRange={[0, 3]}
                    span="quarter"
                />
                <StatPanel
                    title="Runs"
                    value={WEEKLY_RUNS[WEEKLY_RUNS.length - 1]}
                    color="chart-2"
                    sparkline={WEEKLY_RUNS}
                    delta="+3%"
                    good
                    target={26000}
                    span="quarter"
                />
                <StatPanel
                    title="Jobs covered"
                    value={72}
                    unit="%"
                    thresholds={COVERAGE}
                    colorMode="background"
                    target={80}
                    targetRange={[0, 100]}
                    note="18 of 25 jobs"
                    span="quarter"
                />
            </DashboardGrid>
        </Ground>
    ),
}

/** Six tiles a sixth wide, each change against yesterday: up, down written with the minus sign a locale uses (−), across with `direction` flat, and down with `direction` where the written change has no sign. Where a title and its change do not fit one line, the change drops under the title. */
export const Changes: StoryObj = {
    render: () => (
        <Ground title="Today" columns={1}>
            <DashboardGrid dense>
                <StatPanel title="Runs" value={3526} delta="+4%" compared="vs yesterday" good />
                <StatPanel title="Failed runs" value={41} delta={'−12 %'} compared="vs yesterday" good />
                <StatPanel title="Median queue wait" value={1.8} unit="s" delta="0%" direction="flat" compared="vs yesterday" />
                <StatPanel title="Rows imported by import-orders" value={182400} delta="+9%" compared="vs yesterday" good />
                <StatPanel title="Digests sent" value={1204} delta="(3)" direction="down" compared="vs yesterday" good={false} />
                <StatPanel title="Indexes rebuilt" value={12} delta="+1" compared="vs yesterday" info="Rebuilds by rebuild-index today." />
            </DashboardGrid>
        </Ground>
    ),
}

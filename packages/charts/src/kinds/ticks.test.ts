import * as echarts from 'echarts'
import type { EChartsCoreOption } from 'echarts/core'
import { describe, expect, it } from 'vitest'

import { panelFormat, seriesSpec } from '../dashboard/series.shared'
import type { ChartLook } from '../look'
import { buildShared } from '../scales'
import { KINDS, type ChartKind, type ChartSpec } from '.'

const LOOK: ChartLook = {
    key: 'test',
    dark: false,
    font: 'sans-serif',
    mono: 'monospace',
    foreground: 'foreground',
    muted: 'muted-foreground',
    faint: 'faint',
    border: 'border',
    grid: 'grid',
    card: 'card',
    popover: 'popover',
    size: { label: 11, small: 10, body: 13, stat: 24, statSmall: 18 },
    weight: { medium: 450, semibold: 500 },
    corner: 2,
    series: ['chart-2', 'chart-3', 'chart-4'],
    token: (name) => name,
    mix: (css, percent) => `${css} ${String(percent)}`,
    ramp: (name, steps = 6) => Array.from({ length: steps }, () => name),
}

interface AxisModel {
    axis: { scale: { getTicks: () => { value: number }[] } }
}

/** The figures ECharts ticks a drawn option's value axis at, its y axis by default. */
function ticksOf(option: EChartsCoreOption, on: 'xAxis' | 'yAxis' = 'yAxis', index = 0): number[] {
    const chart = echarts.init(null, null, { renderer: 'svg', ssr: true, width: 480, height: 240 })
    try {
        chart.setOption(option)
        const model = (chart as unknown as { getModel: () => { getComponent: (type: string, index: number) => AxisModel } }).getModel()
        return model
            .getComponent(on, index)
            .axis.scale.getTicks()
            .map((tick) => tick.value)
    } finally {
        chart.dispose()
    }
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']
/** Failed runs a day: none or one, a count. */
const FAILED = [{ name: 'Failed', values: [0, 1, 0, 1, 1] }]
const build = (kind: ChartKind, spec: ChartSpec) => KINDS[kind].build(spec, LOOK)

describe('a value axis over counts', () => {
    it('ticks at fractions where nothing says the figures are whole', () => {
        expect(ticksOf(build('bar', seriesSpec(DAYS, FAILED)))).toContain(0.2)
    })

    it('ticks at whole figures with a least step of 1, bars and lines, upright and lying down', () => {
        const spec = { ...seriesSpec(DAYS, FAILED), minStep: 1 }
        expect(ticksOf(build('bar', spec))).toEqual([0, 1])
        expect(ticksOf(build('bar', { ...spec, horizontal: true }), 'xAxis')).toEqual([0, 1])
        expect(ticksOf(build('line', spec))).toEqual([0, 1])
        expect(ticksOf(build('area', spec))).toEqual([0, 1])
        expect(ticksOf(build('step', spec))).toEqual([0, 1])
    })

    it('takes the least step from a panel’s decimals: whole figures for none, tenths for one', () => {
        expect(panelFormat(undefined, 0).minStep).toBe(1)
        expect(panelFormat(undefined, 1).minStep).toBe(0.1)
        expect(panelFormat(undefined, 2, (value) => `${String(value)} s`).minStep).toBe(0.01)
        expect(panelFormat('%').minStep).toBeUndefined()
        expect(ticksOf(build('bar', { ...seriesSpec(DAYS, FAILED), ...panelFormat(undefined, 0) }))).toEqual([0, 1])
        const tenths = [{ name: 'Load', values: [0, 0.1, 0.2, 0.1, 0.3] }]
        expect(ticksOf(build('line', { ...seriesSpec(DAYS, tenths), ...panelFormat(undefined, 1) }))).toEqual([0, 0.1, 0.2, 0.3])
    })

    it('keeps the step on each axis of a two-axis chart', () => {
        const spec: ChartSpec = {
            ...seriesSpec(DAYS, [
                { name: 'Failed', values: [0, 1, 0, 1, 1] },
                { name: 'Retried', values: [1, 0, 2, 1, 0] },
            ]),
            layers: { Failed: { mark: 'bar' }, Retried: { mark: 'line', axis: 'right' } },
            axes: { left: { minStep: 1 }, right: { minStep: 1 } },
        }
        expect(ticksOf(build('dual', spec))).toEqual([0, 1])
        expect(ticksOf(build('dual', spec), 'yAxis', 1).every(Number.isInteger)).toBe(true)
    })

    it('keeps the step on charts that share one scale', () => {
        const options = buildShared(
            'bar',
            [
                { ...seriesSpec(DAYS, FAILED), minStep: 1 },
                { ...seriesSpec(DAYS, FAILED), minStep: 1 },
            ],
            KINDS.bar.build,
            LOOK,
        )
        for (const option of options) expect(ticksOf(option)).toEqual([0, 1])
    })
})

import type { ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { ChartFrameProps, ChartFrameViewProps } from '../ChartFrame'
import { dataColumns } from '../data-columns'
import type { ChartKind, ChartSpec } from '../kinds'
import { BarGauge } from './BarGauge'
import { BarPanel } from './BarPanel'
import { ChartPanel } from './ChartPanel'
import { ComboPanel } from './ComboPanel'
import { GaugePanel } from './GaugePanel'
import { HeatmapPanel } from './HeatmapPanel'
import { RadarPanel } from './RadarPanel'
import { TimeSeriesPanel } from './TimeSeriesPanel'

const frames = vi.hoisted(() => [] as ChartFrameProps[])

vi.mock('../ChartFrame', () => ({
    ChartFrame: (props: ChartFrameProps) => {
        frames.push(props)
        return null
    },
}))

const X = ['00:00', '01:00']
const SERIES = [{ name: 'runs', values: [12, 14] }]

const PANELS: Record<string, (view: ChartFrameViewProps) => ReactElement> = {
    TimeSeriesPanel: (view) => <TimeSeriesPanel title="Runs" x={X} series={SERIES} {...view} />,
    BarPanel: (view) => <BarPanel title="Runs" x={X} series={SERIES} {...view} />,
    ComboPanel: (view) => <ComboPanel title="Runs" x={X} series={[{ ...SERIES[0], kind: 'bar' }]} {...view} />,
    HeatmapPanel: (view) => <HeatmapPanel title="Runs" x={X} y={['api']} cells={[[0, 0, 3]]} {...view} />,
    RadarPanel: (view) => <RadarPanel title="Runs" spokes={[{ name: 'fetch', max: 10 }]} series={SERIES} {...view} />,
    ChartPanel: (view) => <ChartPanel kind="bar" title="Runs" rows={[{ time: '00:00', runs: 12 }]} x="time" y="runs" {...view} />,
}

function frameOf(panel: ReactElement): ChartFrameProps {
    renderToStaticMarkup(panel)
    const frame = frames.at(-1)
    if (frame === undefined) throw new Error('no frame drawn')
    return frame
}

describe('dashboard panels', () => {
    beforeEach(() => {
        frames.length = 0
    })

    it('HeatmapPanel draws the first of y at the bottom, or at the top with firstRow', () => {
        const order = (firstRow?: 'bottom' | 'top') => {
            const frame = frameOf(<HeatmapPanel title="Runs" x={X} y={['Mon', 'Tue', 'Wed']} firstRow={firstRow} cells={[[0, 0, 3]]} />)
            return (frame.children({} as never) as ReactElement<ChartSpec>).props.seriesOrder
        }
        expect([order(), order('top')]).toEqual([
            ['Wed', 'Tue', 'Mon'],
            ['Mon', 'Tue', 'Wed'],
        ])
    })

    for (const [name, panel] of Object.entries(PANELS)) {
        it(`${name} hands its figure to the frame's head`, () => {
            const figure = { value: 81, change: '+40%', compared: 'vs. yesterday' }
            const element = panel({})
            const frame = frameOf({ ...element, props: { ...(element.props as object), figure } } as ReactElement)
            expect(frame.figure).toEqual(figure)
        })

        it(`${name} hands a failed read and a stale mark to the frame`, () => {
            const onRetry = () => undefined
            const state = { error: 'The database did not answer.', technical: 'timeout after 30s', onRetry, stale: '5 minutes behind' }
            const element = panel({})
            const frame = frameOf({ ...element, props: { ...(element.props as object), ...state } } as ReactElement)
            expect([frame.error, frame.technical, frame.onRetry, frame.stale]).toEqual([state.error, state.technical, onRetry, state.stale])
        })
    }

    const GAUGES: Record<string, () => ReactElement> = {
        GaugePanel: () => <GaugePanel title="Success rate" value={99.3} />,
        BarGauge: () => <BarGauge title="Worker load" bars={[{ name: 'worker-1', value: 34 }]} />,
    }
    for (const [name, panel] of Object.entries(GAUGES)) {
        it(`${name} hands a failed read and a stale mark to the frame`, () => {
            const onRetry = () => undefined
            const state = { error: 'The database did not answer.', technical: 'timeout after 30s', onRetry, stale: '5 minutes behind' }
            const element = panel()
            const frame = frameOf({ ...element, props: { ...(element.props as object), ...state } } as ReactElement)
            expect([frame.error, frame.technical, frame.onRetry, frame.stale]).toEqual([state.error, state.technical, onRetry, state.stale])
        })
    }

    it('gives the press of its chart to the app', () => {
        const onPress = vi.fn()
        for (const panel of [
            <TimeSeriesPanel title="Runs" x={X} series={SERIES} onPress={onPress} />,
            <BarPanel title="Runs" x={X} series={SERIES} onPress={onPress} />,
            <ChartPanel kind="linked" title="Runs" rows={[{ time: '00:00', runs: 12 }]} x="time" y="runs" onPress={onPress} />,
        ]) {
            const chart = (frameOf(panel).children as (state: object) => ReactElement<{ onPress?: unknown }>)({})
            expect(chart.props.onPress).toBe(onPress)
        }
    })

    it("TimeSeriesPanel draws its marks as the chart spec's targets, beside its thresholds", () => {
        const marks = [{ value: 40, label: 'Limit', color: 'warning' }]
        const frame = frameOf(
            <TimeSeriesPanel
                title="Queue"
                x={X}
                series={SERIES}
                marks={marks}
                thresholds={[{ color: 'good' }, { value: 30, color: 'critical' }]}
            />,
        )
        const chart = frame.children({} as never) as ReactElement<ChartSpec>
        expect([chart.props.targets, chart.props.steps?.length]).toEqual([marks, 2])
    })

    for (const [name, draw] of Object.entries(PANELS)) {
        it(`${name} leaves the frame's data view on by default`, () => {
            expect(frameOf(draw({})).data).toBeUndefined()
        })

        it(`${name} with data={false} leaves the Data button out`, () => {
            expect(frameOf(draw({ data: false })).data).toBe(false)
        })

        it(`${name} hands the frame its view and view handler`, () => {
            const onViewChange = vi.fn()
            const frame = frameOf(draw({ defaultView: 'data', view: 'chart', onViewChange }))
            expect(frame).toMatchObject({ defaultView: 'data', view: 'chart', onViewChange })
        })
    }
    const DRAWN = Object.entries(PANELS).filter(([name]) => name !== 'ChartPanel')

    for (const [name, draw] of DRAWN) {
        it(`${name} heads its data view's columns with words an app can translate`, () => {
            const heads = (words?: Record<string, string>) => {
                const frame = frameOf(draw({ words } as ChartFrameViewProps))
                const chart = frame.children({ hidden: new Set(), hovered: null, handle: { current: null }, windowed: false })
                const { kind, ...spec } = (chart as ReactElement<ChartSpec & { kind: ChartKind }>).props
                return dataColumns(kind, spec).map((column) => column.header)
            }
            expect(heads()).toContain('Category')
            expect(heads()).toContain('Value')
            for (const head of heads()) expect(['Category', 'Series', 'Value']).toContain(head)
            const translated = heads({ category: 'Kategori', series: 'Serie', value: 'Verdi' })
            for (const head of translated) expect(['Kategori', 'Serie', 'Verdi']).toContain(head)
        })
    }
})

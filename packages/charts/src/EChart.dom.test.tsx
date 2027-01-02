// @vitest-environment happy-dom
import { act, createRef } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { EChart, type ChartHandle } from './EChart'

declare global {
    var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

/** A stand-in for an ECharts instance that records what it is asked. */
interface Fake {
    calls: string[]
    option: Record<string, unknown> | null
    /** What listens to the surface, by event. */
    heard: Map<string, (event: { offsetX: number; offsetY: number }) => void>
}

const engine = vi.hoisted(() => ({ parts: 0, made: [] as Fake[] }))

vi.mock('./engine', () => ({
    init: () => {
        const fake: Fake = { calls: [], option: null, heard: new Map() }
        engine.made.push(fake)
        return {
            setOption: (option: Record<string, unknown>) => {
                fake.calls.push('setOption')
                fake.option = option
            },
            getOption: () => {
                fake.calls.push('getOption')
                return { dataZoom: [{ start: 40, end: 60 }] }
            },
            dispatchAction: (action: { type: string }) => fake.calls.push(action.type),
            setTheme: () => undefined,
            isDisposed: () => false,
            getZr: () => ({
                on: (name: string, hear: (event: { offsetX: number; offsetY: number }) => void) => fake.heard.set(name, hear),
                off: (name: string) => fake.heard.delete(name),
                setCursorStyle: (style: string) => fake.calls.push(`cursor ${style}`),
            }),
            // The plot is the first 100 pixels each way, with a category each 50.
            containPixel: (_: unknown, [x, y]: number[]) => x >= 0 && x < 100 && y >= 0 && y < 100,
            convertFromPixel: (_: unknown, pixel: number) => (pixel - 25) / 50,
            convertToPixel: (_: unknown, index: number) => 25 + index * 50,
            resize: () => undefined,
            dispose: () => fake.calls.push('dispose'),
            renderToSVGString: () => '<svg />',
        }
    },
    ensure: async () => undefined,
    ensureSvg: async () => undefined,
    partsLoaded: () => engine.parts,
}))

let root: Root | undefined
let host: HTMLElement | undefined

beforeAll(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
    Object.defineProperty(document, 'fonts', { value: { ready: Promise.resolve() }, configurable: true })
})

afterEach(() => {
    act(() => root?.unmount())
    host?.remove()
    root = undefined
    engine.made.length = 0
    engine.parts = 0
})

/** Lets the engine's and the fonts' promises answer, and React draw what they set. */
const settle = async () => {
    for (let round = 0; round < 6; round += 1) await act(async () => await Promise.resolve())
}

async function mount(node: React.ReactNode) {
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
    act(() => root?.render(node))
    await settle()
}

const BARS = { series: [{ type: 'bar', name: 'runs', data: [1, 2] }], xAxis: { type: 'category', data: ['mon', 'tue'] } }
const ZOOMED = { ...BARS, dataZoom: [{ type: 'slider', start: 0, end: 100 }] }

describe('EChart', () => {
    it('reads the drawn option back only for an option with a zoom', async () => {
        await mount(<EChart option={BARS} label="Runs" />)
        act(() => root?.render(<EChart option={{ ...BARS }} label="Runs" />))
        await settle()
        expect(engine.made[0]?.calls).not.toContain('getOption')
    })

    it('keeps the reader zoom when the chart is made again for a part another chart loaded', async () => {
        await mount(<EChart option={ZOOMED} label="Runs" />)
        engine.parts = 1
        act(() => root?.render(<EChart option={{ ...ZOOMED }} label="Runs" />))
        await settle()
        expect(engine.made).toHaveLength(2)
        expect(engine.made[1]?.option?.dataZoom).toEqual([{ type: 'slider', start: 40, end: 60 }])
    })

    it('highlights the hovered series again once new data is drawn', async () => {
        await mount(<EChart option={BARS} label="Runs" hovered="runs" />)
        const fake = engine.made[0]
        act(() => root?.render(<EChart option={{ ...BARS }} label="Runs" hovered="runs" />))
        await settle()
        expect(fake?.calls.lastIndexOf('highlight')).toBeGreaterThan(fake?.calls.lastIndexOf('setOption') ?? -1)
    })

    it('gives the category under a press, and is a hand only over the plot', async () => {
        const onPress = vi.fn()
        await mount(<EChart option={BARS} label="Runs" onPress={onPress} />)
        const fake = engine.made[0]
        fake?.heard.get('mousemove')?.({ offsetX: 200, offsetY: 10 })
        expect(fake?.calls).not.toContain('cursor pointer')
        fake?.heard.get('mousemove')?.({ offsetX: 80, offsetY: 10 })
        expect(fake?.calls).toContain('cursor pointer')
        fake?.heard.get('click')?.({ offsetX: 200, offsetY: 10 })
        fake?.heard.get('click')?.({ offsetX: 80, offsetY: 10 })
        expect(onPress.mock.calls).toEqual([[{ index: 1, category: 'tue' }]])
    })

    it('presses with the keys the category that the arrows went to', async () => {
        const onPress = vi.fn()
        await mount(<EChart option={BARS} label="Runs" onPress={onPress} />)
        const chart = host?.querySelector<HTMLElement>('[data-echart]')
        Object.defineProperty(chart, 'clientWidth', { value: 120 })
        Object.defineProperty(chart, 'clientHeight', { value: 120 })
        const key = (name: string, more: KeyboardEventInit = {}) =>
            act(() => void chart?.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, ...more })))
        expect(chart?.tabIndex).toBe(0)
        key('Enter')
        expect(onPress).not.toHaveBeenCalled()
        key('ArrowRight')
        key('ArrowRight')
        expect(host?.querySelector('[aria-live]')?.textContent).toBe('tue')
        expect(engine.made[0]?.calls).toContain('showTip')
        key('Enter')
        key('Enter', { repeat: true })
        expect(onPress.mock.calls).toEqual([[{ index: 1, category: 'tue' }]])
        key('Escape')
        key(' ')
        expect(onPress).toHaveBeenCalledTimes(1)
        expect(engine.made[0]?.calls).toContain('hideTip')
    })

    it('is no Tab stop and hears no press without a handler, or without categories', async () => {
        await mount(<EChart option={BARS} label="Runs" />)
        expect([host?.querySelector('[data-echart]')?.getAttribute('tabindex'), engine.made[0]?.heard.size]).toEqual([null, 0])
        act(() => root?.render(<EChart option={{ series: [{ type: 'pie', data: [1] }] }} label="Runs" onPress={() => undefined} />))
        await settle()
        expect([host?.querySelector('[data-echart]')?.getAttribute('tabindex'), engine.made[0]?.heard.size]).toEqual([null, 0])
    })

    it('fits the category labels to the exported image, as on the page', async () => {
        const days = Array.from({ length: 30 }, (_, day) => `harbor/nightly-export/2026-11-${String(day + 1).padStart(2, '0')}`)
        const option = {
            series: [{ type: 'bar', data: days.map(() => 1) }],
            xAxis: { type: 'category', data: days, axisLabel: { interval: 0 } },
        }
        const handle = createRef<ChartHandle>()
        await mount(<EChart option={option} label="Runs" handle={handle} />)
        await act(async () => {
            await handle.current?.svg()
        })
        const exported = engine.made.at(-1)?.option as { xAxis: { axisLabel: { interval: number } } }
        expect(exported.xAxis.axisLabel.interval).toBeGreaterThan(0)
    })
})

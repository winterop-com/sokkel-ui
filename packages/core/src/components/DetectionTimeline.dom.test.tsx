// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'

import { DetectionTimeline, type TimelineSpan } from './DetectionTimeline'

declare global {
    var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

let root: Root | undefined
let host: HTMLElement | undefined

beforeAll(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
})

afterEach(() => {
    act(() => root?.unmount())
    host?.remove()
    root = undefined
    host = undefined
})

function draw(node: React.ReactNode): HTMLElement {
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
    act(() => root?.render(node))
    return host
}

function press(target: Element | null, key: string, type: 'keydown' | 'keyup' = 'keydown', init: KeyboardEventInit = {}) {
    act(() => target?.dispatchEvent(new KeyboardEvent(type, { key, bubbles: true, ...init })))
}

const SPANS: TimelineSpan[] = [
    { id: 'p-1', label: 'person', start: 0, end: 5, alert: true },
    { id: 'v-3', label: 'vehicle', start: 2, end: 6 },
]

function seeks(
    keys: [string, KeyboardEventInit?][],
    props: { time?: number; step?: number; spans?: TimelineSpan[]; labels?: string[] } = {},
) {
    const sought: number[] = []
    const box = draw(<DetectionTimeline spans={SPANS} duration={60} time={30} onSeek={(seconds) => sought.push(seconds)} {...props} />)
    const head = box.querySelector('[role="slider"]')
    for (const [key, init] of keys) press(head, key, 'keydown', init)
    return sought
}

describe('DetectionTimeline', () => {
    it('draws the playhead as a slider with onSeek, and none without', () => {
        const box = draw(<DetectionTimeline spans={SPANS} duration={60} time={30} onSeek={() => undefined} />)
        const head = box.querySelector('[role="slider"]')
        expect(head?.getAttribute('aria-label')).toBe('Time shown')
        expect(head?.getAttribute('aria-valuemax')).toBe('60')
        expect(head?.getAttribute('aria-valuenow')).toBe('30')
        expect(head?.getAttribute('aria-valuetext')).toBe('0:30')
        act(() => root?.render(<DetectionTimeline spans={SPANS} duration={60} time={30} />))
        expect(host?.querySelector('[role="slider"]')).toBeNull()
    })

    it('steps with the arrows, a tick with Shift, ten steps a page', () => {
        expect(seeks([['ArrowLeft'], ['ArrowDown'], ['ArrowRight'], ['ArrowUp']])).toEqual([29, 29, 31, 31])
        expect(
            seeks([
                ['ArrowRight', { shiftKey: true }],
                ['ArrowLeft', { shiftKey: true }],
            ]),
        ).toEqual([40, 20])
        expect(seeks([['PageUp'], ['PageDown']], { step: 2 })).toEqual([50, 10])
    })

    it('reaches the ends with Home and End, and holds every step between them', () => {
        expect(seeks([['Home'], ['End']])).toEqual([0, 60])
        expect(seeks([['PageUp']], { time: 58 })).toEqual([60])
        expect(seeks([['ArrowLeft']], { time: undefined })).toEqual([0])
    })

    it('seeks from the keys on a lane with no detections', () => {
        expect(seeks([['ArrowRight']], { spans: [], labels: ['person'] })).toEqual([31])
    })
})

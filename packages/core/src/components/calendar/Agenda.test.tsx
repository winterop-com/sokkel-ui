// @vitest-environment happy-dom
import { act, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'

import { Agenda } from './Agenda'
import type { CalendarEvent } from './events'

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

function mount(node: ReactNode) {
    host = document.createElement('div')
    document.body.append(host)
    const made = createRoot(host)
    root = made
    act(() => made.render(node))
    return host
}

const DAYS = [16, 17, 18, 19].map((date) => new Date(2026, 10, date))
const at = (date: number, hour: number) => new Date(2026, 10, date, hour)
const EVENTS: CalendarEvent[] = [
    { id: 'export', title: 'nightly-export', start: at(16, 2), end: at(16, 3) },
    { id: 'digest', title: 'send-digest', start: at(18, 8), end: at(18, 9) },
]

const heads = (at: HTMLElement) => [...at.querySelectorAll('h3')].map((head) => head.textContent)

describe('Agenda', () => {
    it('lists the days with something on them under their heads, saying today and tomorrow', () => {
        const drawn = mount(<Agenda days={DAYS} events={EVENTS} now={at(17, 12)} />)
        expect(heads(drawn)).toEqual(['Monday, November 16', 'Wednesday, November 18Tomorrow'])
        expect(drawn.textContent).toContain('send-digest')
    })

    it('lists the empty days too when asked, each saying so', () => {
        const drawn = mount(<Agenda days={DAYS} events={EVENTS} now={at(17, 12)} emptyDays="show" />)
        expect(heads(drawn)).toHaveLength(4)
        expect(drawn.textContent?.match(/Nothing scheduled/g)).toHaveLength(2)
    })

    it('says once that nothing is scheduled when no day has anything', () => {
        expect(mount(<Agenda days={DAYS} events={[]} />).textContent).toBe('Nothing scheduled')
    })
})

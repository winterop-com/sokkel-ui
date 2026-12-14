// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { ActivityList, type ActivityItem } from './ActivityList'
import { DepartureBoard, type Departure } from './DepartureBoard'

declare global {
    var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

const DEPARTURES: readonly Departure[] = Array.from({ length: 8 }, (_, index) => ({
    id: String(index),
    time: `12:0${String(index)}`,
    destination: `Harbor ${String(index)}`,
}))

let root: Root | undefined

beforeAll(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
})

afterEach(() => {
    act(() => root?.unmount())
    root = undefined
    vi.restoreAllMocks()
})

/** Lays each fitted row out 40px tall from the room's top, the room 200px tall, the last line 24px. */
function layOut() {
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(200)
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
        const rows = this.parentElement === null ? [] : [...this.parentElement.querySelectorAll('[data-fit-row]')]
        const index = rows.indexOf(this)
        if (index >= 0) return DOMRect.fromRect({ y: index * 40, height: 40 })
        if (this.hasAttribute('data-fit-more')) return DOMRect.fromRect({ y: 0, height: 24 })
        return DOMRect.fromRect({ y: 0, height: 200 })
    })
}

function draw(element: React.ReactNode): HTMLElement {
    const host = document.createElement('div')
    root = createRoot(host)
    act(() => root?.render(element))
    return host
}

describe('DepartureBoard', () => {
    it("draws a row's tone in its own ink, its mark pulsing when critical, and its own word", () => {
        const html = renderToStaticMarkup(
            <DepartureBoard
                departures={[
                    { id: 'a', time: '1:40', destination: 'Main St', tone: 'critical', statusWord: 'Expiring', note: 'Close to expiring' },
                    { id: 'b', time: '4:10', destination: 'Elm St', tone: 'warning' },
                    { id: 'c', time: '9:00', destination: 'Oak St' },
                ]}
            />,
        )
        expect(html).toContain('data-tone="critical"')
        expect(html).toContain('text-critical-ink')
        expect(html).toContain('Expiring')
        expect(html).toContain('Close to expiring')
        expect(html.match(/data-slot="departure-mark"/g)).toHaveLength(2)
        expect(html.match(/animate-live/g)).toHaveLength(1)
    })

    it('shows only the rows that fit, and says how many more, with those the app left out', () => {
        layOut()
        const host = draw(<DepartureBoard departures={DEPARTURES} fit more={3} />)
        expect(host.querySelectorAll('[data-slot="departure"]')).toHaveLength(4)
        expect(host.querySelector('[data-slot="departure-board-more"]')?.textContent).toBe('and 7 more')
    })

    it('draws every row without fit', () => {
        layOut()
        const host = draw(<DepartureBoard departures={DEPARTURES} />)
        expect(host.querySelectorAll('[data-slot="departure"]')).toHaveLength(8)
        expect(host.querySelector('[data-slot="departure-board-more"]')).toBeNull()
    })
})

describe('ActivityList', () => {
    const ITEMS: readonly ActivityItem[] = Array.from({ length: 6 }, (_, index) => ({
        id: String(index),
        text: `nightly-export run ${String(index)} failed`,
        when: `${String(index + 1)} minutes ago`,
    }))

    it('draws an action with href as a link, still marking the item read', () => {
        const read: string[] = []
        const host = draw(
            <ActivityList items={[{ ...ITEMS[0], action: { label: 'View', href: '#/runs/0' } }]} onRead={(id) => read.push(id)} />,
        )
        const link = host.querySelector('a')
        expect(link?.getAttribute('href')).toBe('#/runs/0')
        expect(link?.textContent).toBe('View')
        expect(link?.hasAttribute('role')).toBe(false)
        act(() => link?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })))
        expect(read).toEqual(['0'])
    })

    it('shows only the items that fit, and says how many more', () => {
        layOut()
        const host = draw(<ActivityList items={ITEMS} fit head={false} />)
        expect(host.querySelectorAll('[data-fit-row]')).toHaveLength(4)
        expect(host.querySelector('[data-slot="activity-more"]')?.textContent).toBe('and 2 more')
    })
})

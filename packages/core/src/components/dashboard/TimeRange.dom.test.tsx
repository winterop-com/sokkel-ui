// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { TimeRangePicker, type TimeRangePickerProps } from './TimeRange'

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

/** The picker open on October 2026, its calendar loaded. */
async function draw(props: Partial<TimeRangePickerProps> = {}) {
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
    await act(async () => {
        root?.render(
            <TimeRangePicker
                value={{ preset: '24h' }}
                onValueChange={() => {}}
                defaultMonth={new Date(2026, 9, 1)}
                today={new Date(2026, 9, 20)}
                defaultOpen
                {...props}
            />,
        )
        await import('../ui/calendar')
    })
    await act(async () => {
        await new Promise((done) => setTimeout(done, 0))
    })
}

const preset = (name: string) =>
    [...document.querySelectorAll<HTMLButtonElement>('li > button')].find((button) => button.textContent === name)

/** The calendar's button for a day of October 2026. */
const day = (date: number) =>
    document.querySelector<HTMLButtonElement>(`td[data-day="2026-10-${String(date).padStart(2, '0')}"] button`) ?? undefined

const closed = (button: HTMLButtonElement | undefined) => {
    if (button === undefined) throw new Error('No such day in the calendar')
    return button.disabled
}

describe('TimeRangePicker held to the days an app can show', () => {
    it('turns off a preset that reaches back further than maxDays, and says the longest span', async () => {
        const change = vi.fn()
        await draw({ maxDays: 14, onValueChange: change })
        expect(preset('Last 7 days')?.getAttribute('aria-disabled')).toBeNull()
        expect(preset('Last 30 days')?.getAttribute('aria-disabled')).toBe('true')
        expect(preset('Last 90 days')?.getAttribute('aria-disabled')).toBe('true')
        expect(document.body.textContent).toContain('At most 14 days')
        act(() => preset('Last 30 days')?.click())
        expect(change).not.toHaveBeenCalled()
        act(() => preset('Last 7 days')?.click())
        expect(change).toHaveBeenCalledWith({ preset: '7d' })
    })

    it('turns off an app preset by its own days', async () => {
        await draw({
            maxDays: 14,
            presets: [
                { id: 'week', label: 'This week', days: 7 },
                { id: 'month', label: 'This month', days: 31 },
                { id: 'quarter', label: 'This quarter' },
            ],
        })
        expect(preset('This week')?.getAttribute('aria-disabled')).toBeNull()
        expect(preset('This month')?.getAttribute('aria-disabled')).toBe('true')
        expect(preset('This quarter')?.getAttribute('aria-disabled')).toBeNull()
    })

    it('offers no day after max, and none further from a first day than maxDays reach', async () => {
        await draw({ max: new Date(2026, 9, 20), maxDays: 14 })
        expect(closed(day(20))).toBe(false)
        expect(closed(day(21))).toBe(true)
        expect(closed(day(1))).toBe(false)
        act(() => day(18)?.click())
        // A first day of the 18th reaches back to the 5th: 14 days, both ends counted.
        expect(closed(day(5))).toBe(false)
        expect(closed(day(4))).toBe(true)
        expect(closed(day(21))).toBe(true)
    })

    it('waits to apply a range from outside that keeps to no limit', async () => {
        const change = vi.fn()
        await draw({ value: { from: new Date(2026, 9, 1), to: new Date(2026, 9, 20) }, maxDays: 14, onValueChange: change })
        const apply = [...document.querySelectorAll('button')].find((button) => button.textContent === 'Apply')
        expect(apply?.getAttribute('aria-disabled')).toBe('true')
        act(() => apply?.click())
        expect(change).not.toHaveBeenCalled()
    })
})

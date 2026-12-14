import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { Countdown } from './Countdown'
import { countdownAt, countdownText } from './Countdown.shared'

const START = '2026-11-02T09:00:00Z'
const END = '2026-11-02T09:02:00Z'

describe('Countdown', () => {
    it('writes the time left as a clock does, rounded up to the second', () => {
        expect([0, 9, 42, 545, 3723].map(countdownText)).toEqual(['0:00', '0:09', '0:42', '9:05', '1:02:03'])
        expect(countdownAt(0, 120_000, 38_000)).toEqual({ seconds: 82, share: 82 / 120 })
        expect(countdownAt(0, 120_000, 119_001)).toEqual({ seconds: 1, share: 999 / 120_000 })
        expect(countdownAt(0, 120_000, 130_000)).toEqual({ seconds: 0, share: 0 })
    })

    it('draws the share left and says the time left, in the critical tone near the end', () => {
        const running = renderToStaticMarkup(<Countdown label="Confirm within" start={START} end={END} now="2026-11-02T09:00:38Z" />)
        expect(running).toContain('data-tone="running"')
        expect(running).toContain('>1:22</span>')
        expect(running).toContain('aria-valuetext="1:22 left"')
        expect(running).toContain('aria-valuenow="68"')
        const urgent = renderToStaticMarkup(<Countdown start={START} end={END} now="2026-11-02T09:01:53Z" />)
        expect(urgent).toContain('data-tone="critical"')
        expect(urgent).toContain('text-critical-ink')
        expect(urgent).toContain('bg-critical')
    })

    it('says the time is up once the end has passed', () => {
        const html = renderToStaticMarkup(<Countdown shape="ring" start={START} end={END} now="2026-11-02T09:02:30Z" />)
        expect(html).toContain('data-tone="ended"')
        expect(html).toContain('>Time is up</span>')
    })
})

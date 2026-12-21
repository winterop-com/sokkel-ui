import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { ProgressCell } from './ProgressCell'
import { progressCountChars, progressDone, progressShare, progressState } from './ProgressCell.shared'

describe('ProgressCell', () => {
    it('reads its count: whole steps, never past the total, and none without steps', () => {
        expect([progressDone(2, 3), progressDone(9, 4), progressDone(-1, 4), progressDone(2.7, 5), progressDone(1, 0)]).toEqual([
            2, 4, 0, 2, 0,
        ])
        expect([progressShare(1, 2), progressShare(2, 8), progressShare(1, 0), progressShare(3, 3)]).toEqual([0.5, 0.25, 0, 1])
        expect([progressCountChars(5), progressCountChars(12), progressCountChars(0)]).toEqual([3, 5, 3])
    })

    it('stands as its count and options say: failed first, then done, nothing done, and the tone', () => {
        expect(progressState(2, 3)).toBe('rest')
        expect(progressState(2, 3, { tone: 'good' })).toBe('good')
        expect(progressState(3, 3)).toBe('done')
        expect(progressState(0, 5)).toBe('zero')
        expect(progressState(0, 0)).toBe('zero')
        expect(progressState(3, 3, { failed: true })).toBe('failed')
    })

    it('is a progressbar that says how many of how many, with the count after the bar', () => {
        const html = renderToStaticMarkup(<ProgressCell value={2} max={3} />)
        expect(html).toContain('role="progressbar"')
        expect(html).toContain('aria-label="Progress"')
        expect(html).toContain('aria-valuetext="2 of 3"')
        expect(html).toContain('aria-valuemax="3"')
        expect(html).toContain('>2/3</span>')
        expect(html).toContain('bg-primary')
        expect(html).toContain('text-muted-foreground')
    })

    it('paints done good, failed critical, nothing done faint, and quiet faded', () => {
        expect(renderToStaticMarkup(<ProgressCell value={5} max={5} />)).toContain('bg-good')
        expect(renderToStaticMarkup(<ProgressCell value={2} max={5} tone="good" />)).toContain('bg-good')
        const failed = renderToStaticMarkup(<ProgressCell value={2} max={4} failed />)
        expect(failed).toContain('bg-critical')
        expect(failed).toContain('text-critical-ink')
        expect(renderToStaticMarkup(<ProgressCell value={0} max={5} />)).toContain('text-faint')
        expect(renderToStaticMarkup(<ProgressCell value={2} max={3} quiet />)).toContain('opacity-disabled')
    })

    it('keeps the room it is given for the count, so bars in a column line up', () => {
        expect(renderToStaticMarkup(<ProgressCell value={1} max={2} countChars={5} />)).toContain('min-width:5ch')
        expect(renderToStaticMarkup(<ProgressCell value={1} max={2} />)).toContain('min-width:3ch')
    })
})

import { describe, expect, it } from 'vitest'

import { formatPercent } from './percent'

describe('formatPercent', () => {
    it('writes a share as a whole percent', () => {
        expect(formatPercent(0)).toBe('0%')
        expect(formatPercent(0.42)).toBe('42%')
        expect(formatPercent(0.004)).toBe('<1%')
        expect(formatPercent(0.125)).toBe('13%')
        expect(formatPercent(1)).toBe('100%')
    })

    it('never rounds a share to nothing or to certain', () => {
        expect(formatPercent(0.001)).toBe('<1%')
        expect(formatPercent(0.996)).toBe('>99%')
    })

    it('holds values outside 0 to 1 to it', () => {
        expect(formatPercent(-0.2)).toBe('0%')
        expect(formatPercent(1.5)).toBe('100%')
        expect(formatPercent(Number.NaN)).toBe('0%')
    })
})

describe('formatPercent in a locale', () => {
    it('writes the percent as the locale does, edges included', () => {
        expect(formatPercent(0.42, 'nb-NO')).toBe('42 %')
        expect(formatPercent(0.004, 'nb-NO')).toBe('<1 %')
        expect(formatPercent(0.996, 'nb-NO')).toBe('>99 %')
        expect(formatPercent(0.42, 'en-US')).toBe(formatPercent(0.42))
    })

    it('writes every whole percent in en-US as it always has', () => {
        for (let whole = 0; whole <= 100; whole += 1) expect(formatPercent(whole / 100)).toBe(`${String(whole)}%`)
        for (let step = 0; step <= 1000; step += 1) {
            const share = step / 1000
            const whole = Math.round(share * 100)
            const old = share > 0 && whole === 0 ? '<1%' : share < 1 && whole === 100 ? '>99%' : `${String(whole)}%`
            expect(formatPercent(share)).toBe(old)
        }
    })
})

import { describe, expect, it } from 'vitest'

import { alphaOf, fromHsv, readColor, toHsv, withAlpha } from './color-value'

describe('readColor', () => {
    it('reads six and three digits, with or without the hash, in any case', () => {
        expect(readColor('#1E90FF')).toBe('#1e90ff')
        expect(readColor('1e90ff')).toBe('#1e90ff')
        expect(readColor('#abc')).toBe('#aabbcc')
    })

    it('reads rgb()', () => {
        expect(readColor('rgb(30, 144, 255)')).toBe('#1e90ff')
        expect(readColor('rgb(30 144 255)')).toBe('#1e90ff')
        expect(readColor('rgb( 30 ,144 , 255 )')).toBe('#1e90ff')
        expect(readColor('rgb(30,,144,255)')).toBeNull()
        expect(readColor(`rgb(1${' '.repeat(50000)}x)`)).toBeNull()
    })

    it('refuses what is not a color', () => {
        expect(readColor('blue')).toBeNull()
        expect(readColor('#12345')).toBeNull()
        expect(readColor('rgb(300, 0, 0)')).toBeNull()
    })
})

describe('toHsv and fromHsv', () => {
    it('go there and back', () => {
        for (const hex of ['#1e90ff', '#ff0000', '#00ff00', '#808080', '#000000', '#ffffff', '#c0ffee'])
            expect(fromHsv(toHsv(hex))).toBe(hex)
    })

    it('reads a pure red as hue 0, full saturation and value', () => {
        expect(toHsv('#ff0000')).toEqual({ h: 0, s: 1, v: 1 })
    })
})

describe('readColor with alpha', () => {
    it('reads four and eight digits, and gives every color eight', () => {
        expect(readColor('#5EADE266', { alpha: true })).toBe('#5eade266')
        expect(readColor('#abc8', { alpha: true })).toBe('#aabbcc88')
        expect(readColor('#1e90ff', { alpha: true })).toBe('#1e90ffff')
        expect(readColor('abc', { alpha: true })).toBe('#aabbccff')
    })

    it('reads rgba() and rgb() with a slash, as a fraction or a percent', () => {
        expect(readColor('rgba(94, 173, 226, 0.4)', { alpha: true })).toBe('#5eade266')
        expect(readColor('rgb(94 173 226 / 40%)', { alpha: true })).toBe('#5eade266')
        expect(readColor('rgb(94, 173, 226)', { alpha: true })).toBe('#5eade2ff')
        expect(readColor('rgba(94, 173, 226, 1.5)', { alpha: true })).toBeNull()
        expect(readColor('rgb(94 173 226 / 120%)', { alpha: true })).toBeNull()
    })

    it('keeps refusing an alpha without the option', () => {
        expect(readColor('#5eade266')).toBeNull()
        expect(readColor('#abc8')).toBeNull()
        expect(readColor('rgba(94, 173, 226, 0.4)')).toBeNull()
        expect(readColor('rgb(94 173 226 / 40%)')).toBeNull()
    })
})

describe('alpha in hue, saturation and value', () => {
    it('carries the alpha there and back', () => {
        for (const hex of ['#5eade266', '#ff000000', '#808080ff']) expect(fromHsv(toHsv(hex))).toBe(hex)
        expect(toHsv('#ff000080').a).toBeCloseTo(0.502, 3)
    })

    it('leaves a color without one as six digits', () => {
        expect(toHsv('#ff0000').a).toBeUndefined()
        expect(fromHsv({ h: 0, s: 1, v: 1 })).toBe('#ff0000')
    })

    it('reads and sets the alpha of a color', () => {
        expect(alphaOf('#5eade266')).toBeCloseTo(0.4, 2)
        expect(alphaOf('#5eade2')).toBe(1)
        expect(withAlpha('#5eade2', 0.4)).toBe('#5eade266')
        expect(withAlpha('#5eade2ff', 0)).toBe('#5eade200')
    })
})

import { describe, expect, it } from 'vitest'

import { currencyExponent, currencyMark, formatMoney, MINUS, moneyNumber, toMajor, toMinor } from './money'

describe('money', () => {
    it('knows each currency’s decimals', () => {
        expect(currencyExponent('NOK')).toBe(2)
        expect(currencyExponent('jpy')).toBe(0)
        expect(currencyExponent('KWD')).toBe(3)
    })

    it('moves between minor and whole units without float noise', () => {
        expect(toMinor(1.005, 2)).toBe(100.5)
        expect(toMinor(72.35, 2)).toBe(7235)
        expect(toMajor(7250, 2)).toBe(72.5)
        expect(toMajor(1250, 0)).toBe(1250)
    })

    it('writes a sum in the locale with its currency’s decimals and a true minus', () => {
        expect(formatMoney(7250, 'USD')).toBe('$72.50')
        expect(formatMoney(7250, 'NOK', { locale: 'nb-NO' })).toBe('72,50 kr')
        expect(formatMoney(-1500, 'USD')).toBe(`${MINUS}$15.00`)
        expect(formatMoney(1250, 'JPY')).toBe('¥1,250')
        expect(formatMoney(400, 'USD', { sign: 'always' })).toBe('+$4.00')
        expect(formatMoney(5000, 'NOK', { display: 'code' })).toBe('NOK 50.00')
        expect(formatMoney(5000, 'USD', { trim: true })).toBe('$50')
        expect(formatMoney(5050, 'USD', { trim: true })).toBe('$50.50')
        expect(formatMoney(125050, 'NOK', { display: 'none', exponent: 2 })).toBe('1,250.50')
    })

    it('says where a locale puts the currency’s mark', () => {
        expect(currencyMark('USD')).toEqual({ text: '$', before: true })
        expect(currencyMark('NOK', { locale: 'nb-NO' })).toEqual({ text: 'kr', before: false })
        expect(currencyMark('USD', { display: 'none' })).toBeNull()
    })

    it('writes and reads a field’s sum in minor units, unrounded', () => {
        const number = moneyNumber('NOK', { locale: 'nb-NO' })
        expect(number.format(125050)).toBe('1 250,50')
        expect(number.format(-500)).toBe(`${MINUS}5,00`)
        expect(number.parse('1 250,5')).toBe(125050)
        expect(number.parse(`${MINUS}5`)).toBe(-500)
        expect(number.parse('12,345')).toBe(1234.5)
        expect(number.parse('twelve')).toBeNull()
    })
})

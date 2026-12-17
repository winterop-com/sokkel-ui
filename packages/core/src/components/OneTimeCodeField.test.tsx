import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { OneTimeCodeField } from './OneTimeCodeField'
import { codeFromPaste, codeGroups } from './OneTimeCodeField.shared'

describe('OneTimeCodeField', () => {
    it('asks for a one-time code in digits, named by its label and described by its help', () => {
        const html = renderToStaticMarkup(<OneTimeCodeField id="code" label="Sign-in code" help="It works for 10 minutes." />)
        const input = /<input[^>]*>/.exec(html)?.[0] ?? ''
        expect(input).toContain('id="code"')
        expect(input).toMatch(/autocomplete="one-time-code"/i)
        expect(input).toMatch(/inputmode="numeric"/i)
        expect(input).toMatch(/maxlength="6"/i)
        expect(input).toContain('aria-describedby="code-help"')
        expect(html).toContain('<label data-slot="label"')
        expect(html.match(/data-slot="input-otp-slot"/g)).toHaveLength(6)
    })

    it('marks every place invalid with an error, and says it below', () => {
        const html = renderToStaticMarkup(<OneTimeCodeField id="code" label="Code" error="That code has expired." />)
        expect(html.match(/data-slot="input-otp-slot"[^>]*aria-invalid="true"/g)).toHaveLength(6)
        expect(html).toContain('id="code-issues"')
    })

    it('splits the places into groups that add up, and keeps one group when they do not', () => {
        expect(codeGroups(6, [3, 3])).toEqual([
            [0, 1, 2],
            [3, 4, 5],
        ])
        expect(codeGroups(6, [4, 4])).toEqual([[0, 1, 2, 3, 4, 5]])
    })

    it('leaves the spaces and dashes a pasted code is written with out, and keeps every other character', () => {
        expect(codeFromPaste('123 456')).toBe('123456')
        expect(codeFromPaste(' 123-456\n')).toBe('123456')
        expect(codeFromPaste('123\u2013456\u00a0')).toBe('123456')
        expect(codeFromPaste('12a 456')).toBe('12a456')
    })
})

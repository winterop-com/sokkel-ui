import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { CodeReadout } from './CodeReadout'
import { codeChunks, spokenCode } from './CodeReadout.shared'

describe('CodeReadout', () => {
    it('sets a code in groups and says it a character at a time', () => {
        expect(codeChunks('481226', 3)).toEqual(['481', '226'])
        expect(codeChunks('H4RB7Q2XL', 4)).toEqual(['H4RB', '7Q2X', 'L'])
        expect(codeChunks('481226')).toEqual(['481226'])
        expect(spokenCode('481 226')).toBe('4 8 1 2 2 6')
    })

    it('draws the code hidden from reading, its spoken form beside it, and a copy button', () => {
        const html = renderToStaticMarkup(<CodeReadout label="Pairing code" value="481226" group={3} />)
        expect(html).toContain('<span class="sr-only">4 8 1 2 2 6</span>')
        expect(html).toMatch(/<span aria-hidden="true" class="[^"]*font-mono[^"]*"><span[^>]*>481<\/span><span[^>]*>226<\/span>/)
        expect(html).toContain('aria-label="Copy"')
    })

    it('draws an expired code quiet, says so, and offers no copy', () => {
        const html = renderToStaticMarkup(<CodeReadout label="Pairing code" value="481226" expired />)
        expect(html).toContain('data-expired="true"')
        expect(html).toContain('>Expired</span>')
        expect(html).toContain('text-faint')
        expect(html).not.toContain('aria-label="Copy"')
    })
})

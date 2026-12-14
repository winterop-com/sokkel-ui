import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { MINUS } from '../lib/money'
import { LineItems } from './LineItems'

const ITEMS = [
    { label: 'Worker hours', amount: 5040 },
    { label: 'Storage', amount: 1200 },
    { label: 'Credit', amount: -1000 },
]

describe('LineItems', () => {
    it('writes each line and the lines’ sum as the total', () => {
        const html = renderToStaticMarkup(<LineItems items={ITEMS} currency="USD" />)
        expect(html).toContain('$50.40')
        expect(html).toContain(`${MINUS}$10.00`)
        expect(html).toMatch(/<dt[^>]*>Total<\/dt><dd[^>]*>\$52\.40<\/dd>/)
    })

    it('draws a negative line in the good ink', () => {
        const html = renderToStaticMarkup(<LineItems items={ITEMS} currency="USD" />)
        expect(html).toMatch(/<dd class="[^"]*text-good-ink[^"]*">−\$10\.00<\/dd>/)
    })

    it('takes a total of its own, or none, and a note under it', () => {
        const given = renderToStaticMarkup(<LineItems items={ITEMS} currency="USD" total={6000} note="Tax included" />)
        expect(given).toContain('$60.00')
        expect(given).toContain('Tax included')
        expect(renderToStaticMarkup(<LineItems items={ITEMS} currency="USD" total={null} />)).not.toContain('Total')
    })
})

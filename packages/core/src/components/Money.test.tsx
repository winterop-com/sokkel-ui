import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { MINUS } from '../lib/money'
import { LocaleProvider } from './LocaleProvider'
import { Money } from './Money'
import { MoneyField } from './MoneyField'

describe('Money', () => {
    it('writes a sum in tabular figures, on one line', () => {
        const html = renderToStaticMarkup(<Money value={-124950} currency="USD" />)
        expect(html).toContain(`${MINUS}$1,249.50`)
        expect(html).toContain('tabular-nums')
        expect(html).toContain('whitespace-nowrap')
    })

    it('draws the sum it replaces struck through, said as one phrase', () => {
        const html = renderToStaticMarkup(<Money value={7200} was={9000} currency="USD" />)
        expect(html).toContain('<span class="sr-only">Was $90.00, now $72.00</span>')
        expect(html).toMatch(/<s aria-hidden="true" class="text-muted-foreground">\$90.00<\/s>/)
    })

    it('follows the provider’s locale', () => {
        const html = renderToStaticMarkup(
            <LocaleProvider locale="nb-NO">
                <Money value={7250} currency="NOK" />
            </LocaleProvider>,
        )
        expect(html).toContain('72,50 kr')
    })
})

describe('MoneyField', () => {
    it('writes minor units as a sum, with the currency where the locale puts it', () => {
        const dollars = renderToStaticMarkup(<MoneyField id="cap" label="Cap" currency="USD" value={125050} />)
        expect(dollars).toContain('value="1,250.50"')
        expect(dollars).toMatch(/<span[^>]*>\$<\/span><input/)
        const kroner = renderToStaticMarkup(<MoneyField id="cap" label="Cap" currency="NOK" locale="nb-NO" value={125050} />)
        expect(kroner).toContain('value="1 250,50"')
        expect(kroner).toMatch(/<input[^>]*\/><span[^>]*>kr<\/span>/)
    })

    it('takes the decimal keyboard, and the yen with no decimals', () => {
        expect(renderToStaticMarkup(<MoneyField id="cap" label="Cap" currency="USD" min={0} value={100} />)).toContain(
            'inputMode="decimal"',
        )
        expect(renderToStaticMarkup(<MoneyField id="cap" label="Cap" currency="JPY" min={0} value={1250} />)).toContain('value="1,250"')
    })

    it('says a bound in its currency', () => {
        const html = renderToStaticMarkup(<MoneyField id="cap" label="Cap" currency="USD" max={50000} value={72000} />)
        expect(html).toContain('aria-label="Error: Enter $500.00 or less"')
    })
})

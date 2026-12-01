import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { CallStage } from './CallStage'
import { CallTile } from './CallTile'

const tiles = [<CallTile key="ada" name="Ada Berg" />, <CallTile key="grace" name="Grace Holm" />]

describe('CallStage', () => {
    it('wears the dark scheme on the call ground in either scheme', () => {
        const html = renderToStaticMarkup(<CallStage>{tiles}</CallStage>)
        expect(html).toMatch(/data-slot="call-stage" class="[^"]*\bdark\b[^"]*\bscheme-dark\b/)
        expect(html).toContain('bg-terminal')
    })

    it('keeps the bar in the flow after the tiles, sticking 12 above the foot', () => {
        const html = renderToStaticMarkup(<CallStage bar={<span>bar</span>}>{tiles}</CallStage>)
        expect(html).toMatch(/data-slot="call-stage-bar" class="sticky bottom-3 z-2 mt-auto pt-3"/)
        expect(html).not.toContain('pb-20')
        expect(html.indexOf('call-tile')).toBeLessThan(html.indexOf('call-stage-bar'))
    })

    it('takes focus to scroll only when it fills, named by its word', () => {
        expect(renderToStaticMarkup(<CallStage>{tiles}</CallStage>)).not.toContain('tabindex')
        const html = renderToStaticMarkup(
            <CallStage fill words={{ label: 'Deltakere' }}>
                {tiles}
            </CallStage>,
        )
        expect(html).toMatch(/data-slot="call-stage-scroll" role="region" aria-label="Deltakere" tabindex="0"/)
    })
})

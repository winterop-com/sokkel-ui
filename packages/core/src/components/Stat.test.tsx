import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { Stat } from './Stat'

describe('Stat', () => {
    it('points the change down for either minus, and as direction says when given', () => {
        const arrow = (props: { change: string; direction?: 'up' | 'down' | 'flat' }) =>
            /lucide-(arrow-[a-z-]+)/.exec(renderToStaticMarkup(<Stat label="Runs" value="40" {...props} />))?.[1]
        expect([
            arrow({ change: '−5' }),
            arrow({ change: '-5' }),
            arrow({ change: '+5' }),
            arrow({ change: '(3)', direction: 'down' }),
            arrow({ change: '0', direction: 'flat' }),
        ]).toEqual(['arrow-down-right', 'arrow-down-right', 'arrow-up-right', 'arrow-down-right', 'arrow-right'])
    })

    it("draws a tile's value on one line, guessing its step by the tile's width until it is measured", () => {
        const html = renderToStaticMarkup(<Stat variant="tile" label="Last failure" value="Nothing yet" />)
        expect(html).toContain('@container/stat')
        expect(html).toMatch(
            /class="min-w-0 font-semibold tabular-nums whitespace-nowrap text-statistic [^"]*@max-\[8rem\]\/stat:text-page/,
        )
        expect(html).not.toContain('wrap-break-word')
        expect(renderToStaticMarkup(<Stat label="Runs" value="40" />)).not.toContain('@container')
    })
})

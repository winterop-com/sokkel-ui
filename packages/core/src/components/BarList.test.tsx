import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { BarList } from './BarList'

describe('BarList', () => {
    it('writes shares as percents by default', () => {
        const html = renderToStaticMarkup(<BarList items={[{ label: 'succeeded', value: 0.81 }]} />)
        expect(html).toContain('width:81%')
        expect(html).toContain('>81%<')
    })

    it('draws values in any unit against a max, written as numbers', () => {
        const html = renderToStaticMarkup(
            <BarList
                max={7240}
                items={[
                    { label: 'Thu', value: 7240 },
                    { label: 'Wed', value: 1810 },
                ]}
            />,
        )
        expect(html).toContain('width:100%')
        expect(html).toContain('width:25%')
        expect(html).toContain('>7,240<')
    })
})

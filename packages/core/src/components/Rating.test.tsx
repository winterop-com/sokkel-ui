import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { Rating } from './Rating'

describe('Rating', () => {
    it('names each star by its count of the total, plural on the total', () => {
        const html = renderToStaticMarkup(<Rating label="Quality" value={0} onValueChange={() => undefined} />)
        const names = [...html.matchAll(/aria-label="(\d+ of \d+ stars?)"/g)].map((match) => match[1])
        expect(names).toEqual(['1 of 5 stars', '2 of 5 stars', '3 of 5 stars', '4 of 5 stars', '5 of 5 stars'])
    })
})

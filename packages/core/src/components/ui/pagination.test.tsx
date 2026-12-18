import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { PaginationLink, PaginationNext, PaginationPrevious } from './pagination'

describe('Pagination', () => {
    it("draws a page's number square", () => {
        expect(renderToStaticMarkup(<PaginationLink href="#">2</PaginationLink>)).toContain('data-square="true"')
    })

    it('draws Previous and Next as wide as their words, never square', () => {
        for (const html of [renderToStaticMarkup(<PaginationPrevious href="#" />), renderToStaticMarkup(<PaginationNext href="#" />)]) {
            expect(html).not.toContain('data-square')
            expect(html).not.toContain('size-(--density-control)')
            expect(html).toContain('h-(--density-control)')
        }
    })
})

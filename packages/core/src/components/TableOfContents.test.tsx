import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { TableOfContents } from './TableOfContents'

describe('TableOfContents', () => {
    it('wraps a long entry rather than cutting it', () => {
        const html = renderToStaticMarkup(
            <TableOfContents entries={[{ id: 'argjson', label: '--argjson name json: the parsed JSON value', level: 2 }]} />,
        )
        expect(html).toContain('--argjson name json: the parsed JSON value')
        expect(html).not.toContain('truncate')
        expect(html).toContain('break-words')
    })
})

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { CallTile } from './CallTile'
import { ThreadView } from './Conversation'
import { ProfileRow } from './ProfileRow'

describe('CallTile', () => {
    it('wears the call ground, or the person color given', () => {
        expect(renderToStaticMarkup(<CallTile name="Grace Holm" />)).toContain('bg-terminal-foreground/10')
        const colored = renderToStaticMarkup(<CallTile name="Grace Holm" color="violet" />)
        expect(colored).toContain('bg-kind-violet/25')
        expect(colored).not.toContain('bg-terminal-foreground/10')
    })

    it('rings the tile while they speak, named for a screen reader', () => {
        expect(renderToStaticMarkup(<CallTile name="Linus Dahl" />)).not.toContain('Speaking')
        const html = renderToStaticMarkup(<CallTile name="Linus Dahl" speaking words={{ speaking: 'Snakker' }} />)
        expect(html).toContain('data-speaking="true"')
        expect(html).toMatch(/data-slot="call-tile-speaking" role="img" aria-label="Snakker"/)
    })
})

describe('ThreadView', () => {
    it('says who is typing between the replies and the reply box', () => {
        const html = renderToStaticMarkup(
            <ThreadView parent={<p>parent</p>} composer={<p>box</p>} typing="grace is typing">
                <p>reply</p>
            </ThreadView>,
        )
        expect(html.indexOf('reply')).toBeLessThan(html.indexOf('grace is typing'))
        expect(html.indexOf('grace is typing')).toBeLessThan(html.indexOf('box'))
    })
})

describe('ProfileRow', () => {
    it('marks whether the person is around with presence', () => {
        expect(renderToStaticMarkup(<ProfileRow name="Margaret Lund" />)).not.toContain('aria-label="Away"')
        expect(renderToStaticMarkup(<ProfileRow name="Margaret Lund" presence="away" />)).toContain('aria-label="Away"')
    })
})

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { KeyCaps } from './KeyCaps'

const text = (html: string) => html.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|')

describe('KeyCaps', () => {
    it('draws a cap a name, and the word between two presses', () => {
        expect(text(renderToStaticMarkup(<KeyCaps names={['⌥', 'Space']} />))).toBe('|⌥|Space|')
        expect(text(renderToStaticMarkup(<KeyCaps names={['G']} next={['D']} />))).toBe('|G|then|D|')
        expect(text(renderToStaticMarkup(<KeyCaps names={['G']} next={['D']} words={{ sequence: 'og' }} />))).toBe('|G|og|D|')
    })

    it('names a shortcut as it is bound', () => {
        expect(text(renderToStaticMarkup(<KeyCaps keys={{ key: 'g', next: 'd' }} />))).toBe('|G|then|D|')
        expect(text(renderToStaticMarkup(<KeyCaps keys={{ key: 'k', mod: true }} />))).toMatch(/^\|(⌘|Ctrl)\|K\|$/)
    })

    it('draws nothing without a key', () => {
        expect(renderToStaticMarkup(<KeyCaps names={[]} />)).toBe('')
    })
})

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { ChatMessage, isChatPerson } from './ChatMessage'

describe('isChatPerson', () => {
    it('tells a person given by name from a picture given as a node', () => {
        expect(isChatPerson({ name: 'ada' })).toBe(true)
        expect(isChatPerson({ name: 'grace', image: 'https://example.org/grace.png' })).toBe(true)
        expect(isChatPerson(<img alt="linus" />)).toBe(false)
        expect(isChatPerson('margaret')).toBe(false)
        expect(isChatPerson(null)).toBe(false)
        expect(isChatPerson({ name: 3 } as never)).toBe(false)
    })
})

describe('ChatMessage', () => {
    const draw = (props: Partial<Parameters<typeof ChatMessage>[0]> = {}) =>
        renderToStaticMarkup(
            <ChatMessage author="ada" time="09:42" {...props}>
                nightly-export failed at upload
            </ChatMessage>,
        )

    it('names its author and time, and leaves both out of a continued message save the time', () => {
        const first = draw()
        expect(first).toContain('>ada<')
        expect(first).toContain('09:42')
        const continued = draw({ continued: true })
        expect(continued).not.toContain('>ada<')
        expect(continued).toContain('09:42')
    })

    it('makes the author a button with onAuthor, its picture hidden from the keyboard beside it', () => {
        expect(draw()).not.toContain('<button')
        const html = draw({ onAuthor: () => {} })
        expect(html).toMatch(/<button[^>]*>ada<\/button>/)
        expect(html).toMatch(/<button[^>]*tabindex="-1"[^>]*aria-hidden="true"/)
    })

    it('draws a message revealed as highlighted', () => {
        expect(draw()).not.toContain('data-revealed')
        const html = draw({ reveal: true })
        expect(html).toContain('data-revealed="true"')
        expect(html).toContain('bg-warning/10')
    })

    it('edits in place: the text in a field with Cancel and Save, the body and the hover bar away', () => {
        const editing = { text: 'nightly-export failed at upload', onSave: () => {}, onCancel: () => {} }
        const html = draw({ editing, onReply: () => {} })
        expect(html).toContain('aria-label="Edit message"')
        expect(html).toContain('>Cancel<')
        expect(html).toContain('>Save<')
        expect(html).not.toContain('Reply in thread')
        expect(html.match(/nightly-export failed at upload/g)).toHaveLength(1)
        expect(html).toContain('</textarea>')
    })

    it('opens a picture full screen with lightbox', () => {
        const files = [{ id: 'p1', name: 'harbor.jpg', kind: 'image' as const, url: 'https://example.org/harbor.jpg' }]
        expect(draw({ files })).not.toContain('Open the image full screen')
        expect(draw({ files, lightbox: true })).toContain('aria-label="Open the image full screen"')
    })

    it('says it was edited, with the time on hover when given', () => {
        expect(draw()).not.toContain('(edited)')
        expect(draw({ edited: true })).toContain('(edited)')
        expect(draw({ editedAt: 'today at 09:44' })).toContain('title="Edited today at 09:44"')
    })

    it('counts the replies of its thread in its words', () => {
        const thread = { count: 2, people: [{ name: 'grace' }, { name: 'linus' }], last: '10:05' }
        expect(draw({ thread, onOpenThread: () => {} })).toContain('2 replies')
        expect(draw({ thread: { ...thread, count: 1 }, onOpenThread: () => {} })).toContain('1 reply')
        const translated = draw({ thread, onOpenThread: () => {}, words: { replies: (count) => `${String(count)} svar` } })
        expect(translated).toContain('2 svar')
    })

    it('draws each reaction with its count, and marks the one that is mine', () => {
        const html = draw({
            reactions: [
                { id: 'ok', icon: '+', label: 'Looks good', count: 3, mine: true },
                { id: 'eyes', icon: 'o', label: 'Looking', count: 1 },
            ],
            onReact: () => {},
        })
        expect(html.match(/aria-pressed="true"/g)).toHaveLength(1)
        expect(html.match(/aria-pressed="false"/g)).toHaveLength(1)
        expect(html).toContain('Looks good')
        expect(html).toContain('Looking')
    })
})

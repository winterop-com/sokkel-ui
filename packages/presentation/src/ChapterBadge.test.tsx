// @vitest-environment happy-dom
import { act, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'

import { LocaleProvider } from '@winterop-com/sokkel-ui/LocaleProvider'
import { VideoPictureProvider } from '@winterop-com/sokkel-ui/media/video-picture'
import { CHAPTER_BADGE_WORDS, ChapterBadge, chapterSegments } from './ChapterBadge'
import type { MediaChapter } from '@winterop-com/sokkel-ui/lib/chapters'
import nb from '../messages/nb.json'

declare global {
    var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

class FakeVideo extends EventTarget {
    currentTime = 0
    paused = true
    ended = false
    seek(seconds: number) {
        this.currentTime = seconds
        this.dispatchEvent(new Event('seeked'))
    }
}

const HARBOR: MediaChapter[] = [
    { title: 'Before the tide', start: 0 },
    { title: 'The old harbor', start: 8 },
    { title: 'The harbor at dawn', start: 17 },
    { title: 'Pier and breakwater', start: 27 },
]

let root: Root | undefined
let host: HTMLElement | undefined

beforeAll(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
})

afterEach(() => {
    act(() => root?.unmount())
    host?.remove()
    root = undefined
    host = undefined
})

function inPlayer(video: FakeVideo, node: ReactNode) {
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
    act(() =>
        root?.render(
            <VideoPictureProvider value={{ video: video as unknown as HTMLVideoElement, setView: () => undefined }}>
                {node}
            </VideoPictureProvider>,
        ),
    )
    return host
}

const said = (box: HTMLElement) => box.querySelector('.sr-only')?.textContent
const segments = (box: HTMLElement) => [...box.querySelectorAll('[data-segment]')].map((one) => one.getAttribute('data-segment')).join(' ')

describe('ChapterBadge', () => {
    it('draws the number strong over the muted count, the title in the accent ink, and a segment for each chapter', () => {
        const html = renderToStaticMarkup(<ChapterBadge index={2} count={10} title="The harbor at dawn" />)
        expect(html).toMatch(/<span class="font-bold">3<\/span><span class="text-terminal-muted"> \/ 10<\/span>/)
        expect(html).toMatch(/data-slot="chapter-badge-title" class="[^"]*uppercase[^"]*text-terminal-accent[^"]*">The harbor at dawn/)
        expect(html.match(/data-segment="past"/g)).toHaveLength(2)
        expect(html.match(/data-segment="current" class="[^"]*bg-terminal-accent/g)).toHaveLength(1)
        expect(html.match(/data-segment="later"/g)).toHaveLength(7)
    })

    it('says the chapter, the count and the title as one line to a screen reader, the drawn ones hidden', () => {
        const html = renderToStaticMarkup(<ChapterBadge index={2} count={10} title="The harbor at dawn" />)
        expect(html).toContain('<span class="sr-only">Chapter 3 of 10: The harbor at dawn</span>')
        expect(html).toMatch(/aria-hidden="true" data-slot="chapter-badge-count"/)
        expect(html).toMatch(/aria-hidden="true" data-slot="chapter-badge-title"/)
        expect(renderToStaticMarkup(<ChapterBadge index={0} count={4} />)).toContain('<span class="sr-only">Chapter 1 of 4</span>')
    })

    it('says it in the catalog the app hands it', () => {
        const html = renderToStaticMarkup(
            <LocaleProvider locale="nb" messages={nb}>
                <ChapterBadge index={2} count={10} title="Havnen ved daggry" />
            </LocaleProvider>,
        )
        expect(html).toContain('Kapittel 3 av 10: Havnen ved daggry')
    })

    it('finds the chapter from chapters at a position outside a player', () => {
        const html = renderToStaticMarkup(<ChapterBadge chapters={HARBOR} position={20} />)
        expect(html).toContain('Chapter 3 of 4: The harbor at dawn')
    })

    it('draws nothing before the first chapter, or with no chapter to show', () => {
        expect(renderToStaticMarkup(<ChapterBadge chapters={[{ title: 'Late', start: 10 }]} position={4} />)).toBe('')
        expect(renderToStaticMarkup(<ChapterBadge index={4} count={4} />)).toBe('')
        expect(renderToStaticMarkup(<ChapterBadge />)).toBe('')
    })

    it("follows the player's playhead through its chapters", () => {
        const video = new FakeVideo()
        video.currentTime = 24
        const box = inPlayer(video, <ChapterBadge chapters={HARBOR} />)
        expect(said(box)).toBe('Chapter 3 of 4: The harbor at dawn')
        expect(segments(box)).toBe('past past current later')
        act(() => video.seek(30))
        expect(said(box)).toBe('Chapter 4 of 4: Pier and breakwater')
        act(() => video.seek(1))
        expect(segments(box)).toBe('current later later later')
    })

    it('takes a given index over the playhead', () => {
        const video = new FakeVideo()
        video.currentTime = 24
        const box = inPlayer(video, <ChapterBadge chapters={HARBOR} index={0} />)
        expect(said(box)).toBe('Chapter 1 of 4: Before the tide')
    })
})

describe('chapterSegments', () => {
    it('marks the chapters played, the one playing and those to come', () => {
        expect(chapterSegments(1, 3)).toEqual(['past', 'current', 'later'])
        expect(chapterSegments(0, 0)).toEqual([])
    })
})

describe('CHAPTER_BADGE_WORDS', () => {
    it('says the reading with and without a title', () => {
        expect(CHAPTER_BADGE_WORDS.chapterOf(3, 10)).toBe('Chapter 3 of 10')
        expect(CHAPTER_BADGE_WORDS.chapterOf(3, 10, 'The lighthouse')).toBe('Chapter 3 of 10: The lighthouse')
    })
})

// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'

import { VideoPictureProvider } from '@winterop-com/sokkel-ui/media/video-picture'
import { inSpan, LowerThird } from './LowerThird'

declare global {
    var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

/** A stand-in for a player's video: where it stands, and the events a seek sends. */
class FakeVideo extends EventTarget {
    currentTime = 0
    paused = true
    ended = false
    seek(seconds: number) {
        this.currentTime = seconds
        this.dispatchEvent(new Event('seeked'))
    }
}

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

/** Draws `node` in a player whose video is `video`. */
function inPlayer(video: FakeVideo, node: React.ReactNode) {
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

const shown = (box: HTMLElement) => box.querySelector('[data-slot="lower-third"]')?.getAttribute('data-open') === 'true'

describe('LowerThird', () => {
    it('draws the accent bar, the kicker in the accent ink and the headline', () => {
        const html = renderToStaticMarkup(
            <LowerThird kicker="Same project, new name" headline="Juniper → Larkspur · 2024" tone="warning" />,
        )
        expect(html).toContain('data-open="true"')
        expect(html).toContain('aria-hidden="false"')
        expect(html).toMatch(/data-slot="lower-third-bar" class="[^"]*bg-terminal-warning/)
        expect(html).toMatch(/data-slot="lower-third-kicker" class="[^"]*uppercase[^"]*text-terminal-warning[^"]*">Same project, new name/)
        expect(html).toMatch(/data-slot="lower-third-headline" class="[^"]*font-bold[^"]*">Juniper → Larkspur · 2024/)
    })

    it("paints the theme's accent by default, and keeps above what the player holds at its bottom", () => {
        const html = renderToStaticMarkup(<LowerThird headline="Margaret" />)
        expect(html).toContain('bg-terminal-accent')
        expect(html).toContain('bottom-[calc(var(--video-bottom-held,0rem)+var(--lower-third-inset))]')
        expect(html).not.toContain('lower-third-kicker')
    })

    it('hides while open is false, out of the reading order', () => {
        const html = renderToStaticMarkup(<LowerThird headline="Margaret" open={false} />)
        expect(html).not.toContain('data-open')
        expect(html).toContain('aria-hidden="true"')
        expect(html).toContain('invisible')
    })

    it('hides a span outside a player, which has no playhead to meet it', () => {
        expect(renderToStaticMarkup(<LowerThird headline="Margaret" from={20} to={30} />)).not.toContain('data-open')
        expect(renderToStaticMarkup(<LowerThird headline="Margaret" from={20} to={30} open />)).toContain('data-open')
    })

    it("shows while the player's playhead is in its span, and says each change", () => {
        const video = new FakeVideo()
        video.currentTime = 12
        const heard: boolean[] = []
        const box = inPlayer(video, <LowerThird headline="Margaret" from={20} to={30} onOpenChange={(open) => heard.push(open)} />)
        expect(shown(box)).toBe(false)
        act(() => video.seek(24))
        expect(shown(box)).toBe(true)
        act(() => video.seek(30))
        expect(shown(box)).toBe(false)
        expect(heard).toEqual([true, false])
    })

    it('leaves a held open to the app, and says nothing of it', () => {
        const video = new FakeVideo()
        const heard: boolean[] = []
        const box = inPlayer(video, <LowerThird headline="Margaret" from={20} to={30} open onOpenChange={(open) => heard.push(open)} />)
        act(() => video.seek(40))
        expect(shown(box)).toBe(true)
        expect(heard).toEqual([])
    })
})

describe('inSpan', () => {
    it('runs from its start up to, not into, its end, either end open', () => {
        expect([19.9, 20, 29.9, 30].map((at) => inSpan(at, 20, 30))).toEqual([false, true, true, false])
        expect(inSpan(5, undefined, 10)).toBe(true)
        expect(inSpan(500, 20, undefined)).toBe(true)
    })
})

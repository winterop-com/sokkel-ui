import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { CameraWall } from '../CameraWall'
import { VideoControlsContext } from './video-controls'
import { VideoPlayer } from './VideoPlayer'

const CLIP = 'clip.webm'

describe('VideoPlayer and CORS', () => {
    it('hands `crossOrigin` to the video element, so tracks from another origin load', () => {
        expect(renderToStaticMarkup(<VideoPlayer src={CLIP} crossOrigin="anonymous" />)).toContain('crossorigin="anonymous"')
        expect(renderToStaticMarkup(<VideoPlayer src={CLIP} crossOrigin="use-credentials" />)).toContain('crossorigin="use-credentials"')
        expect(renderToStaticMarkup(<VideoPlayer src={CLIP} />)).not.toContain('crossorigin')
    })
})

describe('VideoPlayer with a cover', () => {
    it('draws the cover over the whole picture, the controls hidden and out of reach under it', () => {
        const html = renderToStaticMarkup(<VideoPlayer src={CLIP} defaultControlsVisible cover={<p>Up next</p>} />)
        expect(html).toContain('data-slot="video-cover"')
        expect(html).toContain('<p>Up next</p>')
        expect(html).toContain('data-controls="covered"')
        expect(html).toContain('inert=""')
    })

    it('draws no play button over the picture under a cover before the first play', () => {
        const bare = renderToStaticMarkup(<VideoPlayer src={CLIP} />)
        expect(bare.match(/aria-label="Play"/g)).toHaveLength(2)
        const covered = renderToStaticMarkup(<VideoPlayer src={CLIP} cover={<p>Up next</p>} />)
        expect(covered.match(/aria-label="Play"/g)).toHaveLength(1)
    })

    it('keeps the corner overlay over the cover', () => {
        const html = renderToStaticMarkup(<VideoPlayer src={CLIP} cover={<p>Up next</p>} overlay={<p>Stats</p>} />)
        expect(html.indexOf('<p>Stats</p>')).toBeGreaterThan(html.indexOf('<p>Up next</p>'))
    })

    it('without one, leaves the controls in reach', () => {
        for (const cover of [undefined, null, false]) {
            const html = renderToStaticMarkup(<VideoPlayer src={CLIP} defaultControlsVisible cover={cover} />)
            expect(html).not.toContain('data-slot="video-cover"')
            expect(html).not.toContain('inert')
            expect(html).toContain('data-controls="shown"')
        }
    })
})

describe('VideoPlayer with renditions and the buttons of the app', () => {
    const qualities = [
        { value: 'auto', label: 'Auto', detail: '720p' },
        { value: '720', label: '720p' },
        { value: '360', label: '360p' },
    ]

    it('says the chosen rendition on the quality button, and the first while none is chosen', () => {
        const chosen = renderToStaticMarkup(<VideoPlayer src={CLIP} defaultControlsVisible qualities={qualities} quality="360" />)
        expect(chosen).toContain('aria-label="Quality: 360p"')
        const none = renderToStaticMarkup(<VideoPlayer src={CLIP} defaultControlsVisible qualities={qualities} />)
        expect(none).toContain('aria-label="Quality: Auto"')
    })

    it('offers no quality menu for one rendition or none', () => {
        expect(renderToStaticMarkup(<VideoPlayer src={CLIP} qualities={[qualities[0]]} />)).not.toContain('Quality:')
        expect(renderToStaticMarkup(<VideoPlayer src={CLIP} />)).not.toContain('Quality:')
    })

    it('draws the buttons of the app among the controls, before full screen', () => {
        const html = renderToStaticMarkup(
            <VideoPlayer src={CLIP} defaultControlsVisible actions={<button type="button">Theater</button>} />,
        )
        expect(html.indexOf('>Theater<')).toBeGreaterThan(0)
        expect(html.indexOf('>Theater<')).toBeLessThan(html.indexOf('aria-label="Fullscreen"'))
    })
})

describe('VideoPlayer in a list of videos', () => {
    const buttons = (html: string) => [...html.matchAll(/<button[^>]*aria-label="([^"]+)"[^>]*>/g)]
    const named = (html: string, name: string) => buttons(html).find((button) => button[1] === name)?.[0]

    it('has no previous and no next without a handler', () => {
        const html = renderToStaticMarkup(<VideoPlayer src={CLIP} defaultControlsVisible />)
        expect(named(html, 'Previous')).toBeUndefined()
        expect(named(html, 'Next')).toBeUndefined()
    })

    it('has both beside play with one handler, and the one without is disabled', () => {
        const html = renderToStaticMarkup(<VideoPlayer src={CLIP} defaultControlsVisible onNext={() => undefined} />)
        const names = buttons(html).map((button) => button[1])
        const at = names.indexOf('Previous')
        expect(names.slice(at - 1, at + 4)).toEqual(['Back 10 seconds', 'Previous', 'Play', 'Next', 'Forward 10 seconds'])
        expect(named(html, 'Previous')).toContain('disabled')
        expect(named(html, 'Next')).not.toContain('disabled=""')
    })

    it('keeps them on a live feed, which has no skips and no play', () => {
        const html = renderToStaticMarkup(
            <VideoPlayer src={CLIP} live defaultControlsVisible onPrevious={() => undefined} onNext={() => undefined} />,
        )
        expect(named(html, 'Previous')).toBeDefined()
        expect(named(html, 'Next')).toBeDefined()
        expect(named(html, 'Back 10 seconds')).toBeUndefined()
    })
})

describe('VideoPlayer with sound tracks', () => {
    const soundTracks = [
        { value: 'en', label: 'English', detail: '5.1' },
        { value: 'nb', label: 'Norwegian' },
    ]

    it('says the chosen track on the button, and the first while none is chosen', () => {
        const chosen = renderToStaticMarkup(<VideoPlayer src={CLIP} defaultControlsVisible soundTracks={soundTracks} soundTrack="nb" />)
        expect(chosen).toContain('aria-label="Sound track: Norwegian"')
        const none = renderToStaticMarkup(<VideoPlayer src={CLIP} defaultControlsVisible soundTracks={soundTracks} />)
        expect(none).toContain('aria-label="Sound track: English"')
    })

    it('offers no menu for one track or none', () => {
        expect(renderToStaticMarkup(<VideoPlayer src={CLIP} soundTracks={[soundTracks[0]]} />)).not.toContain('Sound track')
        expect(renderToStaticMarkup(<VideoPlayer src={CLIP} />)).not.toContain('Sound track')
    })

    it('has the More menu of a narrow player for the sound tracks alone', () => {
        expect(renderToStaticMarkup(<VideoPlayer src={CLIP} rates={[]} soundTracks={soundTracks} />)).toContain('aria-label="More"')
        expect(renderToStaticMarkup(<VideoPlayer src={CLIP} rates={[]} />)).not.toContain('aria-label="More"')
    })
})

describe('VideoPlayer in a frame that draws its own controls', () => {
    it('leaves its bar hidden and out of reach, even when asked to show it', () => {
        const html = renderToStaticMarkup(
            <VideoControlsContext value={false}>
                <VideoPlayer src={CLIP} live defaultControlsVisible />
            </VideoControlsContext>,
        )
        expect(html).toContain('data-controls="hidden"')
        expect(html).toContain('inert=""')
    })

    it("is how a camera wall's tile holds the player it is given", () => {
        const html = renderToStaticMarkup(
            <CameraWall
                cameras={[{ id: 'gate', name: 'Gate', state: 'live', picture: <VideoPlayer src={CLIP} live defaultControlsVisible /> }]}
            />,
        )
        expect(html).toContain('data-controls="hidden"')
        expect(renderToStaticMarkup(<VideoPlayer src={CLIP} live defaultControlsVisible />)).toContain('data-controls="shown"')
    })
})

describe('VideoPlayer and what sits at its bottom', () => {
    const held = (html: string) => /--video-bottom-held:([^;"]*)/.exec(html.replaceAll('&quot;', ''))?.[1]

    it('holds nothing there with the controls hidden and no captions', () => {
        expect(held(renderToStaticMarkup(<VideoPlayer src={CLIP} />))).toBe('0rem')
    })

    it('holds the controls while they show', () => {
        expect(held(renderToStaticMarkup(<VideoPlayer src={CLIP} defaultControlsVisible />))).toBe('calc(var(--spacing) * 16)')
    })

    it('holds two lines of captions over where they sit while a track is on', () => {
        const tracks = [{ src: 'captions.vtt', label: 'English', lang: 'en', default: true }]
        expect(held(renderToStaticMarkup(<VideoPlayer src={CLIP} tracks={tracks} />))).toMatch(
            /^calc\(max\(1rem, 2\.5cqw\) \+ 2 \* 1\.35 \* max\(var\(--caption-size-min\), calc\(var\(--caption-size\) \* 1\)\)\)$/,
        )
    })

    it('spans the overlay over the whole player, so a part can take any corner', () => {
        expect(renderToStaticMarkup(<VideoPlayer src={CLIP} overlay={<p>Stats</p>} />)).toMatch(
            /data-slot="video-overlay" class="[^"]*absolute inset-0[^"]*"><p>Stats<\/p>/,
        )
    })
})

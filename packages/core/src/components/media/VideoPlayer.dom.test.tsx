// @vitest-environment happy-dom
import { act, createRef } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import type { VideoError, VideoSource } from './video-source'
import { VideoPlayer, type VideoPlayerHandle, type VideoPlayerProps } from './VideoPlayer'

declare global {
    var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

let root: Root | undefined
let host: HTMLElement | undefined

beforeAll(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
})

beforeEach(() => {
    vi.useFakeTimers()
})

afterEach(() => {
    act(() => root?.unmount())
    host?.remove()
    root = undefined
    host = undefined
    vi.useRealTimers()
})

/**
 * A player over a media element that the test controls, since happy-dom plays nothing. Its source
 * empties the element at each load, as a browser does, and `loaded` brings the media.
 */
function player(props: Partial<VideoPlayerProps> = {}) {
    const media = { paused: true, ended: false, time: 0, ready: 0, end: 100, auto: false, refuses: false }
    const starts: (number | undefined)[] = []
    const told: boolean[] = []
    let report: ((error: VideoError) => void) | undefined
    const source: VideoSource = {
        id: 'harbor',
        attach: (_video, hear, options) => {
            report = hear
            starts.push(options?.startAt)
            Object.assign(media, { paused: true, ended: false, time: 0, ready: 0, auto: props.autoPlay === true })
            return () => undefined
        },
    }
    const handle = createRef<VideoPlayerHandle>()
    const fire = (video: HTMLVideoElement, ...names: string[]) => {
        for (const name of names) video.dispatchEvent(new Event(name))
    }
    const stub = (video: HTMLVideoElement | null) => {
        if (video === null) return
        const ranges = () => ({ length: media.ready === 0 ? 0 : 1, start: () => 0, end: () => media.end })
        Object.defineProperties(video, {
            paused: { configurable: true, get: () => media.paused },
            ended: { configurable: true, get: () => media.ended },
            seeking: { configurable: true, get: () => false },
            readyState: { configurable: true, get: () => media.ready },
            duration: { configurable: true, get: () => 100 },
            seekable: { configurable: true, get: ranges },
            buffered: { configurable: true, get: ranges },
            currentTime: { configurable: true, get: () => media.time, set: (at: number) => (media.time = at) },
        })
        video.play = () => {
            if (media.refuses) return Promise.reject(new DOMException('no press yet', 'NotAllowedError'))
            Object.assign(media, { paused: false, ended: false, auto: false })
            fire(video, 'play')
            return Promise.resolve()
        }
        video.pause = () => {
            media.auto = false
            if (media.paused) return
            media.paused = true
            fire(video, 'pause')
        }
    }
    host = document.createElement('div')
    document.body.append(host)
    const made = createRoot(host)
    root = made
    act(() =>
        made.render(
            <VideoPlayer source={source} ref={handle} videoRef={stub} onPlayingChange={(playing) => told.push(playing)} {...props} />,
        ),
    )
    const video = host.querySelector('video')
    if (video === null || handle.current === null) throw new Error('no player')
    return {
        media,
        starts,
        told,
        /** The handle as it is after the last render. */
        get controls() {
            return handle.current as VideoPlayerHandle
        },
        video,
        /** The media of the last load arrives, at `at` where the browser does not seek exactly. */
        loaded: (at?: number) =>
            act(() => {
                media.ready = 4
                fire(video, 'loadedmetadata')
                if (at !== undefined) media.time = at
                fire(video, 'loadeddata', 'canplay')
                // The browser's own start of a video with `autoplay`.
                if (media.auto && media.paused) void video.play()
            }),
        playedTo: (...times: number[]) =>
            act(() => {
                for (const at of times) {
                    media.time = at
                    fire(video, 'timeupdate')
                }
            }),
        fails: () => act(() => report?.({ kind: 'network', message: 'The connection was lost', fatal: true })),
        wait: (ms: number) => act(() => vi.advanceTimersByTime(ms)),
        retrying: () => host?.querySelector('[data-trouble="retrying"]') !== null,
    }
}

/** A player that plays at 20 s, with its media loaded. */
function playing(props: Partial<VideoPlayerProps> = {}) {
    const made = player(props)
    made.loaded()
    if (made.media.paused) act(() => made.controls.play())
    made.playedTo(20)
    return made
}

describe('VideoPlayer after a network error', () => {
    it('plays on from the last position', () => {
        const { media, starts, loaded, playedTo, fails, wait, retrying } = playing()
        fails()
        expect(retrying()).toBe(true)
        wait(1000)
        expect(starts).toEqual([undefined, 20])
        loaded()
        expect([media.paused, media.time]).toEqual([false, 20])
        playedTo(20, 20.5)
        expect(retrying()).toBe(false)
    })

    it('stays paused when the viewer paused it before the error', () => {
        const { media, controls, loaded, fails, wait, retrying, told } = playing()
        act(() => controls.pause())
        fails()
        wait(1000)
        loaded()
        expect([media.paused, media.time]).toEqual([true, 20])
        expect(retrying()).toBe(false)
        expect(told).toEqual([true, false])
    })

    it("stays paused when the browser's own controls paused it", () => {
        const { media, video, loaded, fails, wait } = playing()
        act(() => video.pause())
        fails()
        wait(1000)
        loaded()
        expect(media.paused).toBe(true)
    })

    it('stays paused with `autoPlay`, which the browser follows again after each load', () => {
        const { media, controls, loaded, fails, wait } = playing({ autoPlay: true })
        act(() => controls.pause())
        fails()
        wait(1000)
        loaded()
        expect(media.paused).toBe(true)
    })

    it('stays at the end after the video ended', () => {
        const { media, video, loaded, fails, wait } = playing()
        act(() => {
            Object.assign(media, { paused: true, ended: true, time: 100 })
            video.dispatchEvent(new Event('pause'))
            video.dispatchEvent(new Event('ended'))
        })
        fails()
        wait(1000)
        loaded()
        expect(media.paused).toBe(true)
    })

    it('keeps a pause during the wait before a try, and tells the app', () => {
        const { media, controls, loaded, fails, wait, retrying, told } = playing()
        fails()
        act(() => controls.pause())
        expect(told).toEqual([true, false])
        wait(1000)
        loaded()
        expect(media.paused).toBe(true)
        expect(retrying()).toBe(false)
    })

    it('keeps a pause while a try loads, from the handle and from the button', () => {
        for (const press of ['pause', 'toggle'] as const) {
            const made = playing()
            const { media, loaded, fails, wait, retrying, told } = made
            fails()
            wait(1000)
            act(() => made.controls[press]())
            loaded()
            expect(media.paused).toBe(true)
            expect(retrying()).toBe(false)
            expect(told).toEqual([true, false])
            act(() => made.controls.play())
            expect(media.paused).toBe(false)
            act(() => root?.unmount())
        }
    })

    it('plays from a seek during the wait before a try', () => {
        const { media, starts, controls, loaded, fails, wait } = playing()
        fails()
        act(() => controls.seekTo(60))
        wait(1000)
        expect(starts).toEqual([undefined, 60])
        loaded()
        expect([media.paused, media.time]).toEqual([false, 60])
    })

    it('plays from a seek while a try loads, and the try then ends', () => {
        const { media, controls, loaded, playedTo, fails, wait, retrying } = playing()
        fails()
        wait(1000)
        act(() => controls.seekTo(60))
        loaded()
        expect([media.paused, media.time]).toEqual([false, 60])
        playedTo(60, 60.5)
        expect(retrying()).toBe(false)
    })

    it('stays paused when a live stream grows to a try that was held short of its position', () => {
        for (const pauses of [false, true]) {
            const { media, starts, controls, loaded, fails, wait } = playing()
            fails()
            wait(1000)
            media.end = 16
            loaded(15)
            expect(media.paused).toBe(true)
            if (pauses) act(() => controls.pause())
            media.end = 30
            wait(1000)
            expect(starts).toEqual([undefined, 20, 20])
            loaded()
            expect(media.paused).toBe(pauses)
            act(() => root?.unmount())
        }
    })

    it('does not play when the browser refused the first play', async () => {
        const { media, controls, loaded, fails, wait } = player()
        loaded()
        media.refuses = true
        await act(async () => controls.play())
        media.refuses = false
        fails()
        wait(1000)
        loaded()
        expect(media.paused).toBe(true)
    })

    it('plays when the viewer tries again after the last try, also from a pause', () => {
        const { media, controls, loaded, fails } = playing({ retries: 0 })
        act(() => controls.pause())
        fails()
        expect(host?.querySelector('[data-trouble="failed"]')).not.toBeNull()
        act(() => controls.retry())
        loaded()
        expect([media.paused, media.time]).toEqual([false, 20])
    })
})

describe('VideoPlayer captions', () => {
    it('show the words of a cue, not its tags or character references', () => {
        const track = Object.assign(new EventTarget(), { mode: 'disabled', activeCues: [{ text: '<v Ada>Fetch &amp; transform' }] })
        const list = vi
            .spyOn(HTMLMediaElement.prototype, 'textTracks', 'get')
            .mockReturnValue(Object.assign(new EventTarget(), { length: 1, 0: track }) as unknown as TextTrackList)
        player({ tracks: [{ src: 'captions.vtt', label: 'English', lang: 'en', default: true }] })
        expect(host?.textContent).toContain('Fetch & transform')
        expect(host?.textContent).not.toContain('&amp;')
        list.mockRestore()
    })
})

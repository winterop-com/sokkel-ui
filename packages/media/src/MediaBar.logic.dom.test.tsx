// @vitest-environment happy-dom
import { act, type ReactElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { MediaBar, type MediaBarProps } from './MediaBar'

declare global {
    var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

const roots: Root[] = []
const hosts: HTMLElement[] = []

// happy-dom lays nothing out: the bar is given a desktop's width, so it keeps shuffle, repeat and volume.
const width = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth')

beforeAll(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get: () => 1280 })
})

afterAll(() => {
    if (width !== undefined) Object.defineProperty(HTMLElement.prototype, 'clientWidth', width)
})

afterEach(() => {
    act(() => roots.forEach((root) => root.unmount()))
    hosts.forEach((host) => host.remove())
    roots.length = 0
    hosts.length = 0
})

/** Draws the element and waits out what its first frame starts, the slider thumbs placing themselves in a microtask. */
async function mount(element: ReactElement) {
    const host = document.createElement('div')
    document.body.append(host)
    const root = createRoot(host)
    roots.push(root)
    hosts.push(host)
    await act(async () => root.render(element))
    return { host, root }
}

/** A bar with a spy on every handler it is given, at 83 seconds of 245. */
async function bar(props: Partial<MediaBarProps> = {}) {
    const spies = {
        onPlayingChange: vi.fn(),
        onSeek: vi.fn(),
        onVolumeChange: vi.fn(),
        onMutedChange: vi.fn(),
    }
    const all: MediaBarProps = {
        title: 'Northern Coast',
        artist: 'ada',
        playing: false,
        position: 83,
        duration: 245,
        volume: 0.7,
        expandable: false,
        ...spies,
        ...props,
    }
    const { host, root } = await mount(<MediaBar {...all} />)
    const button = (label: string) => host.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)
    const press = (label: string) => {
        const found = button(label)
        expect(found, label).not.toBeNull()
        act(() => found?.click())
    }
    return { ...spies, host, root, button, press, all }
}

describe('MediaBar transport', () => {
    it('asks to play while paused and to pause while playing', async () => {
        const paused = await bar()
        paused.press('Play')
        expect(paused.onPlayingChange).toHaveBeenLastCalledWith(true)
        const playing = await bar({ playing: true, exclusive: false })
        playing.press('Pause')
        expect(playing.onPlayingChange).toHaveBeenLastCalledWith(false)
    })

    it('draws previous and next disabled without handlers, and calls them when given', async () => {
        const none = await bar()
        expect(none.button('Previous')?.disabled).toBe(true)
        expect(none.button('Next')?.disabled).toBe(true)
        const onPrevious = vi.fn()
        const onNext = vi.fn()
        const given = await bar({ onPrevious, onNext })
        given.press('Previous')
        given.press('Next')
        expect(onPrevious).toHaveBeenCalledTimes(1)
        expect(onNext).toHaveBeenCalledTimes(1)
    })

    it('turns shuffle over and moves repeat on through its modes', async () => {
        const onShuffleChange = vi.fn()
        const onRepeatChange = vi.fn()
        const off = await bar({ shuffle: false, onShuffleChange, repeat: 'off', onRepeatChange })
        off.press('Shuffle')
        expect(onShuffleChange).toHaveBeenLastCalledWith(true)
        off.press('Repeat')
        const after = onRepeatChange.mock.lastCall?.[0]
        expect(after).not.toBe('off')
        // Three presses from off come back to off, through each mode once.
        const seen = new Set(['off'])
        let mode = after as 'off' | 'all' | 'one'
        for (let step = 0; step < 2; step += 1) {
            seen.add(mode)
            const next = vi.fn()
            const at = await bar({ repeat: mode, onRepeatChange: next })
            const label = mode === 'all' ? 'Repeat all' : mode === 'one' ? 'Repeat one' : 'Repeat'
            at.press(label)
            mode = next.mock.lastCall?.[0]
        }
        expect(mode).toBe('off')
        expect(seen).toEqual(new Set(['off', 'all', 'one']))
    })
})

describe('MediaBar skips', () => {
    it('seeks by the interval through onSeek without onSkip, bounded by the start and the end', async () => {
        const middle = await bar({ skip: { back: 15, forward: 30 } })
        middle.press('Back 15 seconds')
        expect(middle.onSeek).toHaveBeenLastCalledWith(68)
        middle.press('Forward 30 seconds')
        expect(middle.onSeek).toHaveBeenLastCalledWith(113)
        const start = await bar({ skip: 15, position: 5 })
        start.press('Back 15 seconds')
        expect(start.onSeek).toHaveBeenLastCalledWith(0)
        const end = await bar({ skip: 15, position: 240 })
        end.press('Forward 15 seconds')
        expect(end.onSeek).toHaveBeenLastCalledWith(245)
    })

    it('hands the seconds to onSkip when given, negative for back, at 15 by default', async () => {
        const onSkip = vi.fn()
        const given = await bar({ onSkip })
        given.press('Back 15 seconds')
        given.press('Forward 15 seconds')
        expect(onSkip.mock.calls).toEqual([[-15], [15]])
        expect(given.onSeek).not.toHaveBeenCalled()
    })

    it('skips nothing on a live stream', async () => {
        const live = await bar({ live: true, skip: 15 })
        expect(live.button('Back 15 seconds')?.disabled).toBe(true)
        expect(live.button('Forward 15 seconds')?.disabled).toBe(true)
        expect(live.host.querySelector('[aria-label="Seek"]')).toBeNull()
    })
})

describe('MediaBar chapters', () => {
    const chapters = [0, 60, 120, 180]

    it('steps through chapters by seeking, previous going to the chapter before within its first seconds', async () => {
        const within = await bar({ chapters, position: 62 })
        within.press('Previous chapter')
        expect(within.onSeek).toHaveBeenLastCalledWith(0)
        const into = await bar({ chapters, position: 83 })
        into.press('Previous chapter')
        expect(into.onSeek).toHaveBeenLastCalledWith(60)
        into.press('Next chapter')
        expect(into.onSeek).toHaveBeenLastCalledWith(120)
    })

    it('has no next in the last chapter, and counts the chapter playing', async () => {
        const last = await bar({ chapters, position: 200 })
        expect(last.button('Next chapter')?.disabled).toBe(true)
        const second = await bar({ chapters, position: 83, layout: 'panel', defaultSize: 240 })
        expect(second.host.textContent).toContain('Chapter 2 of 4')
    })

    it('seeks within the chapter on its own timeline, the app hearing the whole item’s seconds', async () => {
        const chapter = await bar({ chapters, position: 83, timeline: 'chapter', skip: 10 })
        chapter.press('Forward 10 seconds')
        expect(chapter.onSeek).toHaveBeenLastCalledWith(93)
        const seek = chapter.host.querySelector<HTMLElement>('[aria-label="Seek"]')
        // The scrubber spans the chapter: 23 seconds into one 60 long.
        expect(seek?.getAttribute('aria-valuenow') ?? seek?.getAttribute('value')).toBe('23')
        expect(seek?.getAttribute('max') ?? seek?.getAttribute('aria-valuemax')).toBe('60')
    })
})

describe('MediaBar volume', () => {
    it('asks to mute and to unmute', async () => {
        const loud = await bar()
        loud.press('Mute')
        expect(loud.onMutedChange).toHaveBeenLastCalledWith(true)
        const quiet = await bar({ muted: true })
        quiet.press('Unmute')
        expect(quiet.onMutedChange).toHaveBeenLastCalledWith(false)
    })

    it('draws a muted bar’s level as silent, and offers no mute without its handler', async () => {
        const muted = await bar({ muted: true })
        const volume = muted.host.querySelector<HTMLElement>('[aria-label="Volume"]')
        expect(volume?.getAttribute('aria-valuenow') ?? volume?.getAttribute('value')).toBe('0')
        const fixed = await bar({ onMutedChange: undefined })
        expect(fixed.button('Mute')?.disabled).toBe(true)
    })
})

describe('MediaBar and other sounds', () => {
    it('is paused by another bar that starts to be heard, and not while muted', async () => {
        const first = await bar({ playing: true })
        expect(first.onPlayingChange).not.toHaveBeenCalled()
        const second = await bar({ playing: true })
        expect(first.onPlayingChange).toHaveBeenLastCalledWith(false)
        expect(second.onPlayingChange).not.toHaveBeenCalled()
        // A muted bar takes no sound, so the one heard plays on.
        const muted = await bar({ playing: true, muted: true })
        expect(second.onPlayingChange).not.toHaveBeenCalled()
        expect(muted.onPlayingChange).not.toHaveBeenCalled()
    })

    it('neither pauses nor is paused with exclusive off', async () => {
        const first = await bar({ playing: true })
        await bar({ playing: true, exclusive: false })
        expect(first.onPlayingChange).not.toHaveBeenCalled()
    })
})

describe('MediaBar fullscreen', () => {
    it('asks to open the view from its button, held from outside', async () => {
        const onFullscreenChange = vi.fn()
        const held = await bar({ expandable: true, fullscreen: false, onFullscreenChange })
        held.press('Fullscreen')
        expect(onFullscreenChange).toHaveBeenLastCalledWith(true)
    })

    it('draws no button that opens the view when not expandable', async () => {
        expect((await bar({ expandable: false })).button('Fullscreen')).toBeNull()
    })
})

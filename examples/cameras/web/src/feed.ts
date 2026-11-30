/**
 * The cameras' live pictures: one canvas a camera, drawn from its scene at the clock a few times
 * a second, and handed to the library's `VideoPlayer` as a live stream (`captureStream`). Where
 * each camera looks is kept here as it turns, so the picture moves while a direction is held.
 */
import type { VideoSource } from '@winterop-com/sokkel-ui/media/VideoPlayer'

import { now } from './data'
import { cameraOf, clampView, drawPicture, HOME, type View } from './sim/world'

const WIDTH = 640
const HEIGHT = 360
const FPS = 15

/** Where each camera looks now; the backend's row is written once a turn ends. */
const views = new Map<string, View>()
const listeners = new Set<() => void>()

export function viewOf(camera: string): View {
    return views.get(camera) ?? HOME
}

export function setView(camera: string, view: View): void {
    views.set(camera, clampView(view))
    for (const listener of listeners) listener()
}

export function subscribeViews(listener: () => void): () => void {
    listeners.add(listener)
    return () => listeners.delete(listener)
}

interface Feed {
    canvas: HTMLCanvasElement
    stream: MediaStream | null
    users: number
}

const feeds = new Map<string, Feed>()
let timer: ReturnType<typeof setInterval> | null = null

function paint(): void {
    const t = now()
    for (const [id, feed] of feeds) {
        const camera = cameraOf(id)
        const context = feed.canvas.getContext('2d')
        if (camera === undefined || context === null) continue
        drawPicture(context, camera, viewOf(id), t, WIDTH, HEIGHT)
    }
}

function feedOf(camera: string): Feed {
    let feed = feeds.get(camera)
    if (feed === undefined) {
        const canvas = document.createElement('canvas')
        canvas.width = WIDTH
        canvas.height = HEIGHT
        feed = { canvas, stream: null, users: 0 }
        feeds.set(camera, feed)
        paint()
    }
    timer ??= setInterval(paint, 1000 / FPS)
    return feed
}

function release(camera: string): void {
    const feed = feeds.get(camera)
    if (feed === undefined) return
    feed.users -= 1
    if (feed.users > 0) return
    for (const track of feed.stream?.getTracks() ?? []) track.stop()
    feeds.delete(camera)
    if (feeds.size === 0 && timer !== null) {
        clearInterval(timer)
        timer = null
    }
}

/** A camera's live picture as a source for `VideoPlayer`: the same stream for every player showing it. */
export function liveSource(camera: string): VideoSource {
    return {
        id: `live:${camera}`,
        canPlay: () => typeof HTMLCanvasElement.prototype.captureStream === 'function',
        attach: (video, report) => {
            const feed = feedOf(camera)
            feed.users += 1
            try {
                feed.stream ??= feed.canvas.captureStream(FPS)
            } catch (error) {
                report({ kind: 'unsupported', message: error instanceof Error ? error.message : String(error), fatal: true })
            }
            video.srcObject = feed.stream
            video.muted = true
            void video.play().catch(() => undefined)
            return () => {
                video.srcObject = null
                release(camera)
            }
        },
        stats: () => ({ engine: 'canvas', live: true, level: { index: 0, count: 1, width: WIDTH, height: HEIGHT } }),
    }
}

/** One picture of a camera at `t` as an image URL, for a sighting's tile; kept, since a moment's picture never changes. */
const stills = new Map<string, string>()

export function stillOf(camera: string, view: View, t: number): string {
    const key = `${camera} ${String(t)} ${String(view.x)} ${String(view.y)} ${String(view.zoom)}`
    const kept = stills.get(key)
    if (kept !== undefined) return kept
    const spec = cameraOf(camera)
    const canvas = document.createElement('canvas')
    canvas.width = 480
    canvas.height = 270
    const context = canvas.getContext('2d')
    if (spec === undefined || context === null) return ''
    drawPicture(context, spec, view, t, canvas.width, canvas.height)
    const url = canvas.toDataURL('image/jpeg', 0.8)
    if (stills.size > 400) stills.delete(stills.keys().next().value as string)
    stills.set(key, url)
    return url
}

/** A picture at `t` drawn onto a canvas on the page, for the review. */
export function drawInto(canvas: HTMLCanvasElement, camera: string, view: View, t: number): void {
    const spec = cameraOf(camera)
    const context = canvas.getContext('2d')
    if (spec === undefined || context === null) return
    drawPicture(context, spec, view, t, canvas.width, canvas.height)
}

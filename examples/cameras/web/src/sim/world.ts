/**
 * The simulated cameras: what each looks at (a panorama twice as wide as one picture, drawn from a
 * seed), what moves through it (vessels, people and vehicles on loops of their own) and so what the
 * finder sees. Everything is a function of the scene's time in seconds, so the live feeds, the
 * finder's boxes, the alerts and the review all agree, and the review can go back to any moment.
 */

import type { Detection, DetectionSample } from '@winterop-com/sokkel-ui/DetectionOverlay'
import type { PicturePoint } from '@winterop-com/sokkel-ui/PictureZones'

/** What a camera looks over: water with a quay, or land with a road. */
export type SceneKind = 'water' | 'land'

/** What the finder knows how to see. */
export type Label = 'vessel' | 'person' | 'vehicle'

export const LABELS: readonly Label[] = ['vessel', 'person', 'vehicle']

/** A camera's view of its panorama: the left and top of the picture in it, and how far in. */
export interface View {
    x: number
    y: number
    zoom: number
}

/** The panorama's width, in pictures at zoom 1; its height is one picture. */
export const WIDE = 2

export const ZOOM_MAX = 4

export const HOME: View = { x: 0.5, y: 0, zoom: 1 }

/** One thing that moves through a scene: on a path it walks once a cycle, seen for part of it. */
interface Mover {
    id: string
    label: Label
    /** The path's corners in the panorama: x across 0 to WIDE, y down 0 to 1, at the thing's foot. */
    path: readonly PicturePoint[]
    /** Seconds a cycle lasts, and when in it the passage starts and how long it takes. */
    period: number
    start: number
    duration: number
    /** Its size at zoom 1, in shares of the picture. */
    w: number
    h: number
    color: string
}

export interface CameraSpec {
    id: string
    name: string
    place: 'harbor' | 'juniper' | 'larkspur'
    kind: SceneKind
    seed: number
    /** Whether the camera turns and zooms. */
    turns: boolean
    /** Whether it runs on a battery, resting asleep until someone wakes it. */
    battery?: boolean
    presets: { id: string; name: string; view: View }[]
}

const PALETTE = ['#d9dde3', '#c2462e', '#2f5d8a', '#e2b33c', '#3b7a57', '#8a4f9e', '#f0efe9', '#4a4f57']

/** A small seeded generator: the same seed, the same scene. */
function seeded(seed: number): () => number {
    let state = seed >>> 0
    return () => {
        state = (state + 0x6d2b79f5) >>> 0
        let t = state
        t = Math.imul(t ^ (t >>> 15), t | 1)
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
}

export const CAMERAS: readonly CameraSpec[] = [
    {
        id: 'harbor-quay',
        name: 'Harbor quay',
        place: 'harbor',
        kind: 'water',
        seed: 11,
        turns: true,
        presets: [
            { id: 'mouth', name: 'Harbor mouth', view: { x: 1, y: 0, zoom: 1 } },
            { id: 'berth', name: 'Berth 2', view: { x: 0.2, y: 0.35, zoom: 2 } },
        ],
    },
    {
        id: 'harbor-gate',
        name: 'Harbor gate',
        place: 'harbor',
        kind: 'land',
        seed: 23,
        turns: true,
        presets: [
            { id: 'gate', name: 'Gate', view: { x: 0.8, y: 0.4, zoom: 2.5 } },
            { id: 'road', name: 'Road', view: { x: 0, y: 0, zoom: 1 } },
        ],
    },
    { id: 'juniper-dock', name: 'Juniper dock', place: 'juniper', kind: 'water', seed: 37, turns: false, presets: [] },
    { id: 'juniper-yard', name: 'Juniper yard', place: 'juniper', kind: 'land', seed: 41, turns: false, battery: true, presets: [] },
    {
        id: 'larkspur-road',
        name: 'Larkspur road',
        place: 'larkspur',
        kind: 'land',
        seed: 53,
        turns: true,
        presets: [{ id: 'bend', name: 'The bend', view: { x: 1, y: 0.3, zoom: 2 } }],
    },
    { id: 'larkspur-pier', name: 'Larkspur pier', place: 'larkspur', kind: 'water', seed: 67, turns: false, presets: [] },
]

export const cameraOf = (id: string): CameraSpec | undefined => CAMERAS.find((camera) => camera.id === id)

/** Where the ground meets the sky or the water, as a share of the picture's height. */
const HORIZON = 0.38

/** The movers of a scene, made from its seed. */
function moversOf(camera: CameraSpec): Mover[] {
    const random = seeded(camera.seed)
    const movers: Mover[] = []
    const between = (low: number, high: number) => low + random() * (high - low)
    const color = () => PALETTE[Math.floor(random() * PALETTE.length)] as string
    const add = (label: Label, count: number, make: (index: number) => Omit<Mover, 'id' | 'label' | 'color'>) => {
        for (let index = 0; index < count; index += 1) {
            movers.push({ id: `${label[0] as string}${String(index + 1)}`, label, color: color(), ...make(index) })
        }
    }
    if (camera.kind === 'water') {
        add('vessel', 3, () => {
            const y = between(0.5, 0.68)
            const leftward = random() < 0.5
            const period = Math.round(between(420, 900))
            return {
                path: leftward
                    ? [
                          [WIDE + 0.3, y],
                          [-0.3, y + between(-0.05, 0.05)],
                      ]
                    : [
                          [-0.3, y],
                          [WIDE + 0.3, y + between(-0.05, 0.05)],
                      ],
                period,
                start: Math.round(between(0, period)),
                duration: Math.round(between(110, 180)),
                w: between(0.16, 0.26),
                h: between(0.07, 0.11),
            }
        })
        add('person', 4, () => {
            const period = Math.round(between(300, 720))
            const y = between(0.86, 0.95)
            const from = between(-0.1, 0.4)
            return {
                path: [
                    [from, y],
                    [from + between(0.6, 1.4), y],
                    [from + between(0.2, 0.6), y - 0.03],
                ],
                period,
                start: Math.round(between(0, period)),
                duration: Math.round(between(40, 80)),
                w: 0.025,
                h: 0.11,
            }
        })
    } else {
        add('vehicle', 4, () => {
            const period = Math.round(between(60, 180))
            const lane = random() < 0.5
            const y = lane ? 0.66 : 0.76
            return {
                path: lane
                    ? [
                          [WIDE + 0.2, y],
                          [-0.2, y],
                      ]
                    : [
                          [-0.2, y],
                          [WIDE + 0.2, y],
                      ],
                period,
                start: Math.round(between(0, period)),
                duration: Math.round(between(14, 26)),
                w: between(0.1, 0.14),
                h: between(0.07, 0.09),
            }
        })
        add('person', 5, () => {
            const period = Math.round(between(360, 900))
            const y = between(0.88, 0.96)
            const from = between(0, 1.6)
            const to = Math.min(WIDE - 0.05, Math.max(0.05, from + between(-0.8, 0.8)))
            return {
                path: [
                    [from, y],
                    [(from + to) / 2, 0.58],
                    [to, y],
                ],
                period,
                start: Math.round(between(0, period)),
                duration: Math.round(between(35, 70)),
                w: 0.025,
                h: 0.12,
            }
        })
    }
    return movers
}

const MOVERS = new Map(CAMERAS.map((camera) => [camera.id, moversOf(camera)]))

/** Where a mover is at `t`, at its foot in the panorama, and which passage it is on; nothing while it is out of sight. */
function placeOf(mover: Mover, t: number): { x: number; y: number; passage: number; share: number } | undefined {
    const cycle = Math.floor((t - mover.start) / mover.period)
    const into = t - mover.start - cycle * mover.period
    if (into < 0 || into > mover.duration) return undefined
    const share = into / mover.duration
    const legs = mover.path.length - 1
    const along = share * legs
    const leg = Math.min(legs - 1, Math.floor(along))
    const [ax, ay] = mover.path[leg] as PicturePoint
    const [bx, by] = mover.path[leg + 1] as PicturePoint
    const part = along - leg
    return { x: ax + (bx - ax) * part, y: ay + (by - ay) * part, passage: cycle, share }
}

/** How big a thing at foot height `y` looks: nearer the camera, larger. */
const depth = (y: number) => 0.45 + ((y - HORIZON) / (1 - HORIZON)) * 0.75

/** A thing in sight at `t`, in the panorama: its box and where its foot stands. */
export interface Seen {
    id: string
    mover: string
    label: Label
    color: string
    /** The box, in the panorama's units. */
    x: number
    y: number
    w: number
    h: number
    foot: PicturePoint
}

/** Everything in sight in a camera's panorama at `t`. */
export function seenAt(camera: string, t: number): Seen[] {
    const seen: Seen[] = []
    for (const mover of MOVERS.get(camera) ?? []) {
        const place = placeOf(mover, t)
        if (place === undefined) continue
        const scale = depth(place.y)
        const w = (mover.w * scale) / WIDE
        const h = mover.h * scale
        seen.push({
            // Short enough to read on a tag; a passage's number comes round again only after a thousand of them.
            id: `${mover.id}-${String(((place.passage % 1000) + 1000) % 1000)}`,
            mover: mover.id,
            label: mover.label,
            color: mover.color,
            x: place.x / WIDE - w / 2,
            y: place.y - h,
            w,
            h,
            foot: [place.x, place.y],
        })
    }
    return seen
}

/** A panorama point (x across 0 to WIDE) as a share of the picture the view shows. */
export function toPicture(view: View, [x, y]: PicturePoint): PicturePoint {
    return [(x - view.x) * view.zoom, (y - view.y) * view.zoom]
}

/** A share of the picture as a panorama point. */
export function toPanorama(view: View, [x, y]: PicturePoint): PicturePoint {
    return [x / view.zoom + view.x, y / view.zoom + view.y]
}

/** A view kept inside the panorama. */
export function clampView(view: View): View {
    const zoom = Math.min(ZOOM_MAX, Math.max(1, view.zoom))
    const size = 1 / zoom
    return { zoom, x: Math.min(WIDE - size, Math.max(0, view.x)), y: Math.min(1 - size, Math.max(0, view.y)) }
}

/** A seen box as the view shows it, in shares of the picture; nothing when it is out of the picture. */
function inView(view: View, seen: Seen): DetectionSample | undefined {
    const [x, y] = toPicture(view, [seen.x * WIDE, seen.y])
    const w = seen.w * WIDE * view.zoom
    const h = seen.h * view.zoom
    if (x + w < 0 || y + h < 0 || x > 1 || y > 1) return undefined
    return { t: 0, x, y, w, h }
}

/** How sure the finder is of a thing at a moment: steady for its passage, wavering a little. */
function confidence(id: string, t: number): number {
    let hash = 0
    for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
    const base = 0.72 + (hash % 23) / 100
    return Math.round(Math.min(0.99, base + Math.sin(t * 0.7 + hash) * 0.03) * 100) / 100
}

/** What the finder sees between `from` and `to` in a view, sampled every `step` seconds, as detections. */
export function detectionsBetween(camera: string, view: View, from: number, to: number, step = 0.5): Detection[] {
    const found = new Map<string, { label: Label; samples: DetectionSample[] }>()
    for (let t = Math.ceil(from / step) * step; t <= to; t += step) {
        for (const seen of seenAt(camera, t)) {
            const box = inView(view, seen)
            if (box === undefined) continue
            const entry = found.get(seen.id) ?? { label: seen.label, samples: [] }
            entry.samples.push({ ...box, t, confidence: confidence(seen.id, t) })
            found.set(seen.id, entry)
        }
    }
    return [...found].map(([id, { label, samples }]) => ({ id, label, affiliation: 'unknown', samples }))
}

/** How many things the finder sees in a view at `t`. */
export function countAt(camera: string, view: View, t: number): number {
    return seenAt(camera, t).filter((seen) => inView(view, seen) !== undefined).length
}

/** A drawing surface: a canvas's own context or an offscreen one. */
type Context = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D

/** The fixed things a land scene holds: buildings along the far side, at panorama x and their size. */
function buildingsOf(camera: CameraSpec): { x: number; w: number; h: number; color: string }[] {
    const random = seeded(camera.seed * 7)
    const out: { x: number; w: number; h: number; color: string }[] = []
    for (let x = -0.05; x < WIDE; x += 0.12 + random() * 0.2) {
        out.push({ x, w: 0.08 + random() * 0.16, h: 0.08 + random() * 0.2, color: random() < 0.5 ? '#6b7079' : '#8a7f72' })
    }
    return out
}

const BUILDINGS = new Map(CAMERAS.map((camera) => [camera.id, buildingsOf(camera)]))

/** How light the day is at `t`: 1 at noon, low at night. */
export function daylight(t: number): number {
    const hours = (((t / 3600) % 24) + 24) % 24
    return 0.35 + 0.65 * Math.max(0, Math.sin(((hours - 6) / 12) * Math.PI))
}

/** One picture of a camera's view at `t`, `w` by `h` pixels. */
export function drawPicture(ctx: Context, camera: CameraSpec, view: View, t: number, w: number, h: number): void {
    const sx = (x: number) => (x - view.x) * view.zoom * w
    const sy = (y: number) => (y - view.y) * view.zoom * h
    const zx = view.zoom * w
    const zy = view.zoom * h
    const light = daylight(t)
    ctx.save()
    // Sky, then water or ground below the horizon.
    const sky = ctx.createLinearGradient(0, sy(0), 0, sy(HORIZON))
    sky.addColorStop(0, `hsl(210 45% ${String(20 + 50 * light)}%)`)
    sky.addColorStop(1, `hsl(205 35% ${String(35 + 45 * light)}%)`)
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, w, h)
    if (camera.kind === 'water') {
        ctx.fillStyle = `hsl(200 35% ${String(14 + 28 * light)}%)`
        ctx.fillRect(0, sy(HORIZON), w, sy(1) - sy(HORIZON))
        // The far shore, the swell's lines and the quay along the bottom.
        ctx.fillStyle = `hsl(150 15% ${String(12 + 22 * light)}%)`
        ctx.beginPath()
        ctx.moveTo(sx(0), sy(HORIZON))
        for (let x = 0; x <= WIDE; x += 0.1) ctx.lineTo(sx(x), sy(HORIZON - 0.02 - 0.03 * Math.abs(Math.sin(x * 3 + camera.seed))))
        ctx.lineTo(sx(WIDE), sy(HORIZON))
        ctx.fill()
        ctx.strokeStyle = `hsl(200 30% ${String(30 + 30 * light)}% / 0.35)`
        ctx.lineWidth = Math.max(1, zy * 0.002)
        for (let row = 0; row < 9; row += 1) {
            const y = HORIZON + 0.04 + row * 0.045
            ctx.beginPath()
            for (let x = 0; x <= WIDE; x += 0.05) {
                const wave = Math.sin(x * 9 + t * 0.8 + row) * 0.004
                if (x === 0) ctx.moveTo(sx(x), sy(y + wave))
                else ctx.lineTo(sx(x), sy(y + wave))
            }
            ctx.stroke()
        }
        ctx.fillStyle = `hsl(30 8% ${String(22 + 30 * light)}%)`
        ctx.fillRect(0, sy(0.8), w, sy(1) - sy(0.8))
        ctx.fillStyle = `hsl(30 8% ${String(14 + 20 * light)}%)`
        for (let x = 0.05; x < WIDE; x += 0.25) ctx.fillRect(sx(x), sy(0.79), 0.012 * zx, 0.03 * zy)
    } else {
        ctx.fillStyle = `hsl(95 18% ${String(14 + 26 * light)}%)`
        ctx.fillRect(0, sy(HORIZON), w, sy(1) - sy(HORIZON))
        for (const building of BUILDINGS.get(camera.id) ?? []) {
            ctx.fillStyle = building.color
            ctx.globalAlpha = 0.5 + 0.5 * light
            ctx.fillRect(sx(building.x), sy(HORIZON - building.h), building.w * zx, building.h * zy)
            // Lit windows after dark.
            if (light < 0.6) {
                ctx.fillStyle = '#f3d27a'
                for (let wx = building.x + 0.015; wx < building.x + building.w - 0.02; wx += 0.03) {
                    ctx.fillRect(sx(wx), sy(HORIZON - building.h + 0.03), 0.008 * zx, 0.015 * zy)
                }
            }
            ctx.globalAlpha = 1
        }
        // The road, its middle line and the path beside it.
        ctx.fillStyle = `hsl(220 6% ${String(14 + 22 * light)}%)`
        ctx.fillRect(0, sy(0.6), w, sy(0.82) - sy(0.6))
        ctx.fillStyle = `hsl(48 70% ${String(40 + 30 * light)}%)`
        for (let x = 0; x < WIDE; x += 0.08) ctx.fillRect(sx(x), sy(0.705), 0.04 * zx, 0.006 * zy)
        ctx.fillStyle = `hsl(35 10% ${String(26 + 30 * light)}%)`
        ctx.fillRect(0, sy(0.84), w, sy(1) - sy(0.84))
    }
    // What moves, farthest first.
    const seen = seenAt(camera.id, t).sort((a, b) => a.foot[1] - b.foot[1])
    for (const one of seen) {
        const x = sx(one.x * WIDE)
        const y = sy(one.y)
        const bw = one.w * WIDE * zx
        const bh = one.h * zy
        ctx.fillStyle = one.color
        if (one.label === 'vessel') {
            ctx.beginPath()
            ctx.moveTo(x, y + bh * 0.55)
            ctx.lineTo(x + bw, y + bh * 0.55)
            ctx.lineTo(x + bw * 0.88, y + bh)
            ctx.lineTo(x + bw * 0.1, y + bh)
            ctx.closePath()
            ctx.fill()
            ctx.fillStyle = '#eceae4'
            ctx.fillRect(x + bw * 0.3, y + bh * 0.15, bw * 0.35, bh * 0.4)
            ctx.fillStyle = '#3a3f46'
            ctx.fillRect(x + bw * 0.45, y, bw * 0.05, bh * 0.2)
        } else if (one.label === 'vehicle') {
            ctx.fillRect(x, y + bh * 0.3, bw, bh * 0.5)
            ctx.fillRect(x + bw * 0.2, y, bw * 0.55, bh * 0.35)
            ctx.fillStyle = '#16181c'
            ctx.beginPath()
            ctx.arc(x + bw * 0.22, y + bh * 0.82, bh * 0.17, 0, Math.PI * 2)
            ctx.arc(x + bw * 0.78, y + bh * 0.82, bh * 0.17, 0, Math.PI * 2)
            ctx.fill()
            if (light < 0.6) {
                ctx.fillStyle = '#fff4c2'
                ctx.fillRect(x - bw * 0.02, y + bh * 0.4, bw * 0.06, bh * 0.12)
            }
        } else {
            const step = Math.sin(t * 6 + one.foot[0] * 40)
            ctx.fillRect(x + bw * 0.15, y + bh * 0.22, bw * 0.7, bh * 0.45)
            ctx.fillStyle = '#e6c7a8'
            ctx.beginPath()
            ctx.arc(x + bw / 2, y + bh * 0.11, bw * 0.38, 0, Math.PI * 2)
            ctx.fill()
            ctx.fillStyle = '#2b2f36'
            ctx.fillRect(x + bw * (0.2 + step * 0.1), y + bh * 0.66, bw * 0.25, bh * 0.34)
            ctx.fillRect(x + bw * (0.55 - step * 0.1), y + bh * 0.66, bw * 0.25, bh * 0.34)
        }
    }
    // A little grain, as a camera has.
    ctx.globalAlpha = 0.05
    ctx.fillStyle = '#000'
    const random = seeded(Math.floor(t * 8))
    for (let speck = 0; speck < 80; speck += 1) ctx.fillRect(random() * w, random() * h, 2, 2)
    ctx.restore()
}

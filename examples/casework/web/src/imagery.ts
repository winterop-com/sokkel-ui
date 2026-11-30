/**
 * The overhead pictures the imagery collector brings in, drawn here as SVG from a scene and a seed,
 * so the same capture draws the same picture every time. Each scene places what it shows (vessels
 * at a quay, aircraft on an apron) from the seed, and gives the finder's boxes around them.
 */
import type { ImageBox } from '@winterop-com/sokkel-ui/ImageAnnotations'

/** A small repeatable generator: the same seed gives the same numbers. */
export function seeded(seed: number): () => number {
    let state = seed >>> 0 || 1
    return () => {
        state ^= state << 13
        state ^= state >>> 17
        state ^= state << 5
        return (state >>> 0) / 4294967296
    }
}

const WIDTH = 960
const HEIGHT = 600

export interface Picture {
    svg: string
    boxes: ImageBox[]
}

interface Thing {
    x: number
    y: number
    w: number
    h: number
    label: string
    confidence: number
    body: string
}

/** A vessel seen from above: a hull pointed at one end, along the quay. */
function vessel(x: number, y: number, w: number, h: number, hull: string): string {
    const bow = x + w
    return [
        `<path d="M${x},${y} L${bow - h * 0.8},${y} L${bow},${y + h / 2} L${bow - h * 0.8},${y + h} L${x},${y + h} Z" fill="${hull}" stroke="#1b2a33" stroke-width="2"/>`,
        `<rect x="${x + w * 0.08}" y="${y + h * 0.22}" width="${w * 0.18}" height="${h * 0.56}" fill="#e8ecef"/>`,
        `<rect x="${x + w * 0.34}" y="${y + h * 0.3}" width="${w * 0.36}" height="${h * 0.4}" fill="#2e4a5a" opacity="0.6"/>`,
    ].join('')
}

/** An aircraft seen from above: a body, wings and a tail. */
function aircraft(x: number, y: number, span: number): string {
    const cx = x + span / 2
    return [
        `<rect x="${cx - span * 0.06}" y="${y}" width="${span * 0.12}" height="${span}" rx="${span * 0.06}" fill="#f1f3f4" stroke="#56636b" stroke-width="2"/>`,
        `<path d="M${x},${y + span * 0.48} L${x + span},${y + span * 0.48} L${cx + span * 0.06},${y + span * 0.34} L${cx - span * 0.06},${y + span * 0.34} Z" fill="#dfe3e6" stroke="#56636b" stroke-width="2"/>`,
        `<path d="M${cx - span * 0.22},${y + span * 0.95} L${cx + span * 0.22},${y + span * 0.95} L${cx},${y + span * 0.82} Z" fill="#dfe3e6" stroke="#56636b" stroke-width="2"/>`,
    ].join('')
}

/** A quay on the water: sheds along the shore, and the vessels alongside it or anchored off it. */
function quay(random: () => number): { ground: string; things: Thing[] } {
    const shore = 230
    const sheds = Array.from({ length: 5 }, (_, index) => {
        const x = 40 + index * 180 + random() * 30
        return `<rect x="${x}" y="${40 + random() * 30}" width="${120 + random() * 30}" height="${110 + random() * 30}" fill="#a7a196" stroke="#6e685f" stroke-width="2"/>`
    }).join('')
    const ground = [
        `<rect width="${WIDTH}" height="${HEIGHT}" fill="#2f5d73"/>`,
        `<rect width="${WIDTH}" height="${shore}" fill="#8d8a80"/>`,
        `<rect y="${shore - 14}" width="${WIDTH}" height="14" fill="#5d5a52"/>`,
        sheds,
        ...Array.from(
            { length: 9 },
            (_, index) => `<rect x="${40 + index * 100}" y="${shore - 40}" width="14" height="14" fill="#c9a227"/>`,
        ),
    ].join('')
    const things: Thing[] = []
    const alongside = 2 + Math.floor(random() * 2)
    for (let index = 0; index < alongside; index += 1) {
        const w = 230 + random() * 90
        const h = 54 + random() * 16
        const x = 30 + index * 310 + random() * 40
        const y = shore + 6
        things.push({ x, y, w, h, label: 'vessel', confidence: 0.82 + random() * 0.16, body: vessel(x, y, w, h, '#7a2e2e') })
    }
    const off = Math.floor(random() * 3)
    for (let index = 0; index < off; index += 1) {
        const w = 150 + random() * 60
        const h = 38 + random() * 10
        const x = 80 + random() * (WIDTH - 320)
        const y = 380 + index * 90 + random() * 30
        things.push({ x, y, w, h, label: 'vessel', confidence: 0.55 + random() * 0.3, body: vessel(x, y, w, h, '#334d2e') })
    }
    return { ground, things }
}

/** An apron beside a runway: hangars at the top, aircraft parked in their stands. */
function apron(random: () => number): { ground: string; things: Thing[] } {
    const ground = [
        `<rect width="${WIDTH}" height="${HEIGHT}" fill="#6f7a5c"/>`,
        `<rect y="120" width="${WIDTH}" height="330" fill="#9a9c98"/>`,
        `<rect y="480" width="${WIDTH}" height="80" fill="#4b4e50"/>`,
        ...Array.from({ length: 12 }, (_, index) => `<rect x="${20 + index * 80}" y="516" width="44" height="6" fill="#e8e6df"/>`),
        ...Array.from(
            { length: 3 },
            (_, index) => `<rect x="${60 + index * 300}" y="20" width="220" height="90" fill="#b8b5ad" stroke="#77736b" stroke-width="2"/>`,
        ),
        ...Array.from({ length: 6 }, (_, index) => `<rect x="${40 + index * 150}" y="140" width="4" height="290" fill="#e2c044"/>`),
    ].join('')
    const things: Thing[] = []
    const parked = 2 + Math.floor(random() * 3)
    for (let index = 0; index < parked; index += 1) {
        const span = 110 + random() * 30
        const x = 60 + index * 190 + random() * 20
        const y = 160 + random() * 120
        things.push({ x, y, w: span, h: span, label: 'aircraft', confidence: 0.78 + random() * 0.2, body: aircraft(x, y, span) })
    }
    return { ground, things }
}

/** A hall of servers seen from above: roofs with their cooling units, a yard and a fence. */
function hall(random: () => number): { ground: string; things: Thing[] } {
    const ground = [
        `<rect width="${WIDTH}" height="${HEIGHT}" fill="#7d8a6a"/>`,
        `<rect x="40" y="40" width="${WIDTH - 80}" height="${HEIGHT - 80}" fill="none" stroke="#3d4436" stroke-width="4" stroke-dasharray="12 8"/>`,
        `<rect x="80" y="430" width="800" height="110" fill="#8f8e88"/>`,
    ].join('')
    const things: Thing[] = []
    const halls = 2 + Math.floor(random() * 2)
    for (let index = 0; index < halls; index += 1) {
        const w = 230
        const h = 300
        const x = 90 + index * 270
        const y = 90
        const units = Array.from(
            { length: 8 },
            (_, unit) =>
                `<rect x="${x + 20 + (unit % 4) * 50}" y="${y + 30 + Math.floor(unit / 4) * 120}" width="36" height="80" fill="#cfd3d6" stroke="#80868b"/>`,
        ).join('')
        things.push({
            x,
            y,
            w,
            h,
            label: 'building',
            confidence: 0.9 + random() * 0.09,
            body: `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#e6e4de" stroke="#6b6962" stroke-width="2"/>${units}`,
        })
    }
    const trucks = Math.floor(random() * 3)
    for (let index = 0; index < trucks; index += 1) {
        const x = 120 + random() * 600
        const y = 455
        things.push({
            x,
            y,
            w: 90,
            h: 40,
            label: 'vehicle',
            confidence: 0.5 + random() * 0.35,
            body: `<rect x="${x}" y="${y}" width="90" height="40" fill="#d8d2c4" stroke="#4d4a43" stroke-width="2"/>`,
        })
    }
    return { ground, things }
}

const SCENES: Record<string, (random: () => number) => { ground: string; things: Thing[] }> = { quay, apron, hall }

/** The scenes a site may be pictured as. */
export type Scene = 'quay' | 'apron' | 'hall'

/** The picture of `scene` drawn from `seed`, and the finder's box around each thing in it. */
export function picture(scene: string, seed: number): Picture {
    const random = seeded(seed)
    const draw = SCENES[scene] ?? quay
    const { ground, things } = draw(random)
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" width="${WIDTH}" height="${HEIGHT}">${ground}${things.map((thing) => thing.body).join('')}</svg>`
    const boxes = things.map((thing, index) => ({
        id: `m${String(index + 1)}`,
        x: Math.max(0, (thing.x - 6) / WIDTH),
        y: Math.max(0, (thing.y - 6) / HEIGHT),
        w: Math.min(1, (thing.w + 12) / WIDTH),
        h: Math.min(1, (thing.h + 12) / HEIGHT),
        label: thing.label,
        confidence: Math.round(thing.confidence * 100) / 100,
    }))
    return { svg, boxes }
}

/** A picture's SVG as a data address an image can show. */
export function pictureSrc(scene: string, seed: number): string {
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(picture(scene, seed).svg)}`
}

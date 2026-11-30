/** What the zones see: a thing's foot entering a region, or crossing a line, second by second. */

import type { PicturePoint } from '@winterop-com/sokkel-ui/PictureZones'

import type { ZoneRow } from '../data'
import { seenAt, type Label } from './world'

/** Whether a point is inside a closed shape (even-odd). */
export function inside([x, y]: PicturePoint, shape: readonly PicturePoint[]): boolean {
    let found = false
    for (let i = 0, j = shape.length - 1; i < shape.length; j = i, i += 1) {
        const [xi, yi] = shape[i] as PicturePoint
        const [xj, yj] = shape[j] as PicturePoint
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) found = !found
    }
    return found
}

/** Whether the segments a–b and c–d cross. */
function crosses(a: PicturePoint, b: PicturePoint, c: PicturePoint, d: PicturePoint): boolean {
    const side = (p: PicturePoint, q: PicturePoint, r: PicturePoint) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])
    return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0
}

/** One thing a zone saw: a foot that entered it or crossed it. */
export interface Hit {
    zone: ZoneRow
    detection: string
    label: Label
    at: number
}

/** Every hit on a camera's zones from `from` to `to`, a second apart. */
export function hitsBetween(camera: string, zones: readonly ZoneRow[], from: number, to: number): Hit[] {
    const watched = zones.filter((zone) => zone.camera === camera)
    if (watched.length === 0) return []
    const hits: Hit[] = []
    let before = new Map(seenAt(camera, Math.floor(from)).map((seen) => [seen.id, seen.foot]))
    for (let t = Math.floor(from) + 1; t <= to; t += 1) {
        const seen = seenAt(camera, t)
        for (const one of seen) {
            const was = before.get(one.id)
            if (was === undefined) continue
            for (const zone of watched) {
                if (!zone.labels.includes(one.label)) continue
                const hit =
                    zone.kind === 'region'
                        ? inside(one.foot, zone.points) && !inside(was, zone.points)
                        : zone.points.slice(1).some((point, index) => crosses(was, one.foot, zone.points[index] as PicturePoint, point))
                if (hit) hits.push({ zone, detection: one.id, label: one.label, at: t })
            }
        }
        before = new Map(seen.map((one) => [one.id, one.foot]))
    }
    return hits
}

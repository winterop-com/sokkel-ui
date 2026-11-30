/**
 * The simulated world the collectors read: each vessel and aircraft goes round its route at its
 * speed, so where it is follows from the clock alone.
 */
import { bearing, distance } from '@winterop-com/sokkel-ui-tracking/geo'
import { KNOT } from '@winterop-com/sokkel-ui-tracking/track'

import type { EntityRow } from './model'

export interface Fix {
    lon: number
    lat: number
    /** Degrees from true north. */
    course: number
    knots: number
}

/**
 * How much faster than the clock the world goes, so a vessel's lap takes a quarter of an hour rather
 * than half a day and an aircraft's a few minutes, while the reports still say their true speeds.
 */
function pace(knots: number): number {
    return knots < 60 ? 30 : 3
}

/** Where a moving entity is at `at` (milliseconds), going round its route; none for one without a route. */
export function fixAt(entity: Pick<EntityRow, 'route' | 'knots'>, at: number): Fix | undefined {
    const route = entity.route
    if (route === undefined || route.length < 2) return undefined
    const knots = entity.knots ?? 10
    const legs = route.map((from, index) => {
        const to = route[(index + 1) % route.length] ?? from
        return { from, to, meters: distance(from, to) }
    })
    const lap = legs.reduce((sum, leg) => sum + leg.meters, 0)
    if (lap === 0) return { lon: route[0]?.[0] ?? 0, lat: route[0]?.[1] ?? 0, course: 0, knots: 0 }
    let along = ((at / 1000) * pace(knots) * knots * KNOT) % lap
    for (const leg of legs) {
        if (along <= leg.meters) {
            const share = leg.meters === 0 ? 0 : along / leg.meters
            return {
                lon: leg.from[0] + (leg.to[0] - leg.from[0]) * share,
                lat: leg.from[1] + (leg.to[1] - leg.from[1]) * share,
                course: Math.round(bearing(leg.from, leg.to)),
                knots,
            }
        }
        along -= leg.meters
    }
    const last = legs[legs.length - 1]
    return { lon: last?.to[0] ?? 0, lat: last?.to[1] ?? 0, course: 0, knots }
}

const ROUND = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be,
    0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa,
    0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85,
    0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3,
    0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f,
    0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
])

/** The SHA-256 of some bytes, in hex, worked out at once, so a capture is hashed as it is kept. */
export function sha256Bytes(bytes: Uint8Array): string {
    const length = bytes.length
    const padded = new Uint8Array(Math.ceil((length + 9) / 64) * 64)
    padded.set(bytes)
    padded[length] = 0x80
    const view = new DataView(padded.buffer)
    view.setUint32(padded.length - 8, Math.floor((length * 8) / 2 ** 32))
    view.setUint32(padded.length - 4, (length * 8) >>> 0)
    const hash = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19])
    const words = new Uint32Array(64)
    const rotate = (value: number, by: number) => (value >>> by) | (value << (32 - by))
    for (let block = 0; block < padded.length; block += 64) {
        for (let index = 0; index < 16; index += 1) words[index] = view.getUint32(block + index * 4)
        for (let index = 16; index < 64; index += 1) {
            const a = words[index - 15] ?? 0
            const b = words[index - 2] ?? 0
            const s0 = rotate(a, 7) ^ rotate(a, 18) ^ (a >>> 3)
            const s1 = rotate(b, 17) ^ rotate(b, 19) ^ (b >>> 10)
            words[index] = ((words[index - 16] ?? 0) + s0 + (words[index - 7] ?? 0) + s1) >>> 0
        }
        let [a, b, c, d, e, f, g, h] = [hash[0], hash[1], hash[2], hash[3], hash[4], hash[5], hash[6], hash[7]].map(
            (word) => word ?? 0,
        ) as [number, number, number, number, number, number, number, number]
        for (let index = 0; index < 64; index += 1) {
            const s1 = rotate(e, 6) ^ rotate(e, 11) ^ rotate(e, 25)
            const choose = (e & f) ^ (~e & g)
            const first = (h + s1 + choose + (ROUND[index] ?? 0) + (words[index] ?? 0)) >>> 0
            const s0 = rotate(a, 2) ^ rotate(a, 13) ^ rotate(a, 22)
            const major = (a & b) ^ (a & c) ^ (b & c)
            const second = (s0 + major) >>> 0
            h = g
            g = f
            f = e
            e = (d + first) >>> 0
            d = c
            c = b
            b = a
            a = (first + second) >>> 0
        }
        const add = [a, b, c, d, e, f, g, h]
        for (let index = 0; index < 8; index += 1) hash[index] = ((hash[index] ?? 0) + (add[index] ?? 0)) >>> 0
    }
    return [...hash].map((word) => word.toString(16).padStart(8, '0')).join('')
}

/** The SHA-256 of a text as UTF-8, in hex. */
export function sha256(text: string): string {
    return sha256Bytes(new TextEncoder().encode(text))
}

/** A text's size in bytes, as UTF-8. */
export function byteSize(text: string): number {
    return new TextEncoder().encode(text).length
}

/**
 * Vessels as tracks, decoded from AIS NMEA sentences (`VDM` from other vessels, `VDO` from the
 * receiving vessel itself), whoever the talker is: `!AIVDM` from a receiver on board, `!BSVDM` or
 * `!ABVDM` from a base station on shore, as a coastal network's feed sends them. The app reads the
 * lines from its feed; this module checks each line's
 * checksum, puts multi-sentence messages back together, decodes the six-bit payload and keeps a
 * registry of vessels by MMSI, so a name sent in a static report reaches the vessel's later positions.
 *
 * Decoded: position reports of class A (types 1, 2 and 3) and class B (type 18), and static data of
 * class A (type 5) and class B (type 24, parts A and B). Other types are read for their MMSI only.
 */
import { KNOT, type LonLat, type Track, type TrackClassifier, type TrackProperties } from './track'

/** One NMEA sentence, before it is combined with the other fragments of its message. */
export interface AisSentence {
    /**
     * The talker and the sentence, as sent. The first two letters are the station that relays it (`AI` for a
     * receiver on board, `BS` and `AB` for a base station). Then comes `VDM` for another vessel, or `VDO` for
     * the receiving vessel itself.
     */
    talker: string
    fragments: number
    fragment: number
    /** The id that connects the fragments of one message. It is empty for a message of one sentence. */
    sequence: string
    /** The radio channel, `A` or `B`, or empty. */
    channel: string
    payload: string
    /** The number of padding bits at the end of the payload. */
    fill: number
}

/** A position report: class A (types 1, 2, 3) or class B (type 18). */
export interface AisPosition {
    type: 1 | 2 | 3 | 18
    mmsi: number
    /** The navigation status (class A only). 0 is under way using engine, 1 is at anchor, 5 is moored, and 15 is not defined. */
    status?: number
    /** The speed over ground in knots, when known. */
    speed?: number
    /** The course over ground in degrees, when known. */
    course?: number
    /** The true heading in degrees, when known. */
    heading?: number
    /** The position, when known. */
    lon?: number
    lat?: number
    /** Whether the error of the position is less than 10 m. */
    accurate: boolean
    /** The second of the minute at which the report was made. It is 60 or more when not known. */
    second: number
}

/** Static and voyage data: class A (type 5) or class B (type 24, part A or B). */
export interface AisStatic {
    type: 5 | 24
    mmsi: number
    /** The part of a type 24 message. Part 0 contains the name, and part 1 contains the ship type and the callsign. */
    part?: 0 | 1
    name?: string
    callsign?: string
    /**
     * The ship and cargo type, 0 to 99. For example, 30 is fishing, 36 is sailing and 37 is pleasure craft.
     * The 60s are passenger, the 70s are cargo, and the 80s are tanker.
     */
    shipType?: number
    imo?: number
    destination?: string
    /** The draught in meters. */
    draught?: number
    /** The length and beam in meters, from the distances between the reference point and the bow, stern, port and starboard. */
    length?: number
    beam?: number
}

/** Any other message. Only its type and MMSI are decoded. */
export interface AisOther {
    type: number
    mmsi: number
}

export type AisMessage = AisPosition | AisStatic | AisOther

/** The NMEA checksum of the body of a sentence, as two hex digits. The body is the characters between `!` and `*`. */
export function aisChecksum(body: string): string {
    let sum = 0
    for (let at = 0; at < body.length; at++) sum ^= body.charCodeAt(at)
    return sum.toString(16).toUpperCase().padStart(2, '0')
}

/**
 * Reads one line as an AIS sentence. The result is undefined when it is not one, or when its checksum is
 * wrong. The function ignores a tag block (`\s:station,c:1700000000*5A\`) or any other text before the `!`.
 */
export function parseAisSentence(line: string): AisSentence | undefined {
    const start = line.indexOf('!')
    if (start < 0) return undefined
    const sentence = line.slice(start).trim()
    const star = sentence.lastIndexOf('*')
    if (star < 0) return undefined
    const body = sentence.slice(1, star)
    if (sentence.slice(star + 1, star + 3).toUpperCase() !== aisChecksum(body)) return undefined
    const fields = body.split(',')
    if (fields.length !== 7) return undefined
    const [head, fragments, fragment, sequence, channel, payload, fill] = fields
    const talker = head.slice(-5)
    if (!/^[A-Z]{2}VD[MO]$/.test(talker)) return undefined
    const parsed = { fragments: Number(fragments), fragment: Number(fragment), fill: Number(fill) }
    if (!Number.isInteger(parsed.fragments) || !Number.isInteger(parsed.fragment) || !Number.isInteger(parsed.fill)) return undefined
    if (parsed.fragment < 1 || parsed.fragment > parsed.fragments || parsed.fill < 0 || parsed.fill > 5) return undefined
    if (!/^[0-9:;<=>?@A-W`a-w]*$/.test(payload)) return undefined
    return { talker, sequence, channel, payload, ...parsed }
}

/** A payload's bits, six to a character, without the padding at its end. */
function bitsOf(payload: string, fill: number): Uint8Array {
    const bits = new Uint8Array(payload.length * 6)
    for (let index = 0; index < payload.length; index++) {
        let value = payload.charCodeAt(index) - 48
        if (value > 40) value -= 8
        for (let bit = 0; bit < 6; bit++) bits[index * 6 + bit] = (value >> (5 - bit)) & 1
    }
    return bits.subarray(0, Math.max(0, bits.length - fill))
}

/** Reads fields out of a payload's bits; a field running past the end reads the bits that are there. */
class Bits {
    constructor(readonly bits: Uint8Array) {}

    get length(): number {
        return this.bits.length
    }

    unsigned(start: number, width: number): number {
        let value = 0
        for (let at = start; at < start + width; at++) value = value * 2 + (this.bits[at] ?? 0)
        return value
    }

    signed(start: number, width: number): number {
        const value = this.unsigned(start, width)
        return value >= 2 ** (width - 1) ? value - 2 ** width : value
    }

    /** Six-bit text, with the `@` padding and trailing spaces dropped. */
    text(start: number, width: number): string {
        let out = ''
        for (let at = start; at + 6 <= Math.min(start + width, this.bits.length); at += 6) {
            const code = this.unsigned(at, 6)
            out += String.fromCharCode(code < 32 ? code + 64 : code)
        }
        return out.replace(/@.*$/, '').trimEnd()
    }
}

/** The speed, course and heading of a report, each undefined at its "not available" value. */
function motion(bits: Bits, speedAt: number, positionAt: number, courseAt: number, headingAt: number) {
    const speed = bits.unsigned(speedAt, 10)
    const lon = bits.signed(positionAt, 28) / 600000
    const lat = bits.signed(positionAt + 28, 27) / 600000
    const course = bits.unsigned(courseAt, 12)
    const heading = bits.unsigned(headingAt, 9)
    const located = Math.abs(lon) <= 180 && Math.abs(lat) <= 90
    return {
        speed: speed === 1023 ? undefined : speed / 10,
        lon: located ? lon : undefined,
        lat: located ? lat : undefined,
        course: course >= 3600 ? undefined : course / 10,
        heading: heading >= 360 ? undefined : heading,
    }
}

const defined = <T extends object>(value: T): T =>
    Object.fromEntries(Object.entries(value).filter(([, inner]) => inner !== undefined && inner !== '')) as T

/**
 * Decodes the payload of a complete message. The result is undefined when the payload is too short to contain
 * its type and MMSI.
 */
export function decodeAisPayload(payload: string, fill = 0): AisMessage | undefined {
    const bits = new Bits(bitsOf(payload, fill))
    if (bits.length < 38) return undefined
    const type = bits.unsigned(0, 6)
    const mmsi = bits.unsigned(8, 30)
    if ((type === 1 || type === 2 || type === 3) && bits.length >= 149) {
        return defined<AisPosition>({
            type,
            mmsi,
            status: bits.unsigned(38, 4),
            ...motion(bits, 50, 61, 116, 128),
            accurate: bits.unsigned(60, 1) === 1,
            second: bits.unsigned(137, 6),
        })
    }
    if (type === 18 && bits.length >= 139) {
        return defined<AisPosition>({
            type,
            mmsi,
            ...motion(bits, 46, 57, 112, 124),
            accurate: bits.unsigned(56, 1) === 1,
            second: bits.unsigned(133, 6),
        })
    }
    if (type === 5 && bits.length >= 420) {
        const imo = bits.unsigned(40, 30)
        const draught = bits.unsigned(294, 8)
        return defined<AisStatic>({
            type,
            mmsi,
            imo: imo === 0 ? undefined : imo,
            callsign: bits.text(70, 42),
            name: bits.text(112, 120),
            shipType: bits.unsigned(232, 8),
            ...dimensions(bits, 240),
            draught: draught === 0 ? undefined : draught / 10,
            destination: bits.text(302, 120),
        })
    }
    if (type === 24 && bits.length >= 40) {
        const part = bits.unsigned(38, 2)
        if (part === 0) return defined<AisStatic>({ type, mmsi, part, name: bits.text(40, 120) })
        if (part === 1) {
            // An auxiliary craft (MMSI 98XXXYYYY) gives its mother ship's MMSI where others give their size.
            const auxiliary = Math.floor(mmsi / 10000000) === 98
            return defined<AisStatic>({
                type,
                mmsi,
                part,
                shipType: bits.unsigned(40, 8),
                callsign: bits.text(90, 42),
                ...(auxiliary ? {} : dimensions(bits, 132)),
            })
        }
    }
    return { type, mmsi }
}

/** Length and beam from the distances to bow, stern, port and starboard, each zero when not known. */
function dimensions(bits: Bits, at: number): { length?: number; beam?: number } {
    const bow = bits.unsigned(at, 9)
    const stern = bits.unsigned(at + 9, 9)
    const port = bits.unsigned(at + 18, 6)
    const starboard = bits.unsigned(at + 24, 6)
    return { length: bow + stern || undefined, beam: port + starboard || undefined }
}

const isPosition = (message: AisMessage): message is AisPosition => [1, 2, 3, 18].includes(message.type)
const isStatic = (message: AisMessage): message is AisStatic => message.type === 5 || message.type === 24

/** The data that the decoder has about one vessel, from all messages with its MMSI. */
export interface AisVessel {
    mmsi: number
    name?: string
    callsign?: string
    shipType?: number
    imo?: number
    destination?: string
    draught?: number
    length?: number
    beam?: number
    /** The class of the vessel's transponder, from the messages that it sends. */
    class?: 'A' | 'B'
    /** Whether this is the receiving vessel itself, from a `VDO` sentence. */
    own?: boolean
    lon?: number
    lat?: number
    speed?: number
    course?: number
    heading?: number
    status?: number
    trail: LonLat[]
    updatedAt?: number
}

export interface AisDecoderOptions {
    /**
     * Gives the affiliation of each vessel from its MMSI, name, ship type and other data. When it gives none,
     * the affiliation is `unknown`.
     */
    classify?: TrackClassifier
    /** The number of past positions in the trail of a track. With 0, there is no trail. The default is 20. */
    trail?: number
    /** The time that the fragments of a message wait for the other fragments, in milliseconds. The default is 10 seconds. */
    fragmentTimeout?: number
    /** The `source` of the tracks. The default is `ais`. */
    source?: string
}

export interface AisDecoder {
    /**
     * Reads one line, or many lines with newlines between them, and gives the tracks that changed. A position
     * moves a vessel, and static data gives a new name to a vessel that already has a position. `at` is the
     * time when the line was received, in milliseconds since the epoch. The default is now.
     */
    push(lines: string, at?: number): Track[]
    /** All vessels that the decoder knows, by MMSI, with or without a position. */
    vessels(): ReadonlyMap<number, AisVessel>
    /** All vessels with a position, as tracks. */
    tracks(): Track[]
    /** Removes all vessels, and all fragments that wait for the other parts of their message. */
    clear(): void
}

/** The track of a placed vessel. */
function trackOf(vessel: AisVessel, options: AisDecoderOptions): Track | undefined {
    if (vessel.lon === undefined || vessel.lat === undefined) return undefined
    const heading = vessel.heading ?? vessel.course
    const properties: Record<string, string | number | boolean | undefined> = {
        mmsi: vessel.mmsi,
        name: vessel.name,
        callsign: vessel.callsign,
        shipType: vessel.shipType,
        imo: vessel.imo,
        destination: vessel.destination,
        draught: vessel.draught,
        length: vessel.length,
        beam: vessel.beam,
        class: vessel.class,
        own: vessel.own,
        course: vessel.course,
        status: vessel.status,
    }
    const track: Track = {
        id: String(vessel.mmsi),
        lon: vessel.lon,
        lat: vessel.lat,
        affiliation: 'unknown',
        kind: 'vessel',
        label: vessel.name ?? vessel.callsign ?? String(vessel.mmsi),
        source: options.source ?? 'ais',
        properties: Object.fromEntries(Object.entries(properties).filter(([, value]) => value !== undefined)) as TrackProperties,
    }
    if (heading !== undefined) track.heading = heading
    if (vessel.speed !== undefined) track.speed = vessel.speed * KNOT
    if (vessel.trail.length > 0) track.trail = vessel.trail.map(([lon, lat]) => [lon, lat])
    if (vessel.updatedAt !== undefined) track.updatedAt = vessel.updatedAt
    const affiliation = options.classify?.(track)
    return affiliation === undefined ? track : { ...track, affiliation }
}

/**
 * Makes a decoder that reads AIS lines when they arrive. It stores every vessel by MMSI, and gives the tracks
 * that each line changes. It keeps the data that it has read, so use one decoder for each feed.
 */
export function createAisDecoder(options: AisDecoderOptions = {}): AisDecoder {
    const keep = Math.max(0, options.trail ?? 20)
    const timeout = options.fragmentTimeout ?? 10_000
    const registry = new Map<number, AisVessel>()
    const pending = new Map<string, { parts: string[]; fill: number; started: number }>()

    const vesselOf = (mmsi: number): AisVessel => {
        let vessel = registry.get(mmsi)
        if (vessel === undefined) {
            vessel = { mmsi, trail: [] }
            registry.set(mmsi, vessel)
        }
        return vessel
    }

    /** The message a sentence completes, or undefined while its message waits for more fragments. */
    const assemble = (sentence: AisSentence, at: number): { payload: string; fill: number } | undefined => {
        for (const [key, waiting] of pending) if (at - waiting.started > timeout) pending.delete(key)
        if (sentence.fragments === 1) return { payload: sentence.payload, fill: sentence.fill }
        const key = `${sentence.talker}:${sentence.channel}:${sentence.sequence}:${String(sentence.fragments)}`
        if (sentence.fragment === 1) {
            pending.set(key, { parts: [sentence.payload], fill: sentence.fill, started: at })
            return undefined
        }
        const waiting = pending.get(key)
        // A fragment out of order, or one whose start was missed, drops the message.
        if (waiting === undefined || waiting.parts.length !== sentence.fragment - 1) {
            pending.delete(key)
            return undefined
        }
        waiting.parts.push(sentence.payload)
        waiting.fill = sentence.fill
        if (sentence.fragment < sentence.fragments) return undefined
        pending.delete(key)
        return { payload: waiting.parts.join(''), fill: waiting.fill }
    }

    const read = (line: string, at: number): Track | undefined => {
        const sentence = parseAisSentence(line)
        if (sentence === undefined) return undefined
        const whole = assemble(sentence, at)
        if (whole === undefined) return undefined
        const message = decodeAisPayload(whole.payload, whole.fill)
        if (message === undefined || message.mmsi === 0) return undefined
        const vessel = vesselOf(message.mmsi)
        if (sentence.talker.endsWith('VDO')) vessel.own = true
        if (isPosition(message)) {
            vessel.class = message.type === 18 ? 'B' : 'A'
            vessel.speed = message.speed
            vessel.course = message.course
            vessel.heading = message.heading
            if (message.status !== undefined) vessel.status = message.status
            if (message.lon !== undefined && message.lat !== undefined) {
                if (vessel.lon !== undefined && vessel.lat !== undefined && keep > 0) {
                    vessel.trail.push([vessel.lon, vessel.lat])
                    if (vessel.trail.length > keep) vessel.trail.splice(0, vessel.trail.length - keep)
                }
                vessel.lon = message.lon
                vessel.lat = message.lat
                vessel.updatedAt = at
            }
            return trackOf(vessel, options)
        }
        if (isStatic(message)) {
            vessel.class = message.type === 5 ? 'A' : 'B'
            for (const key of ['name', 'callsign', 'shipType', 'imo', 'destination', 'draught', 'length', 'beam'] as const) {
                const value = message[key]
                if (value !== undefined) (vessel as unknown as Record<string, unknown>)[key] = value
            }
            return trackOf(vessel, options)
        }
        return undefined
    }

    return {
        push(lines, at = Date.now()) {
            const changed = new Map<string, Track>()
            for (const line of lines.split(/\r?\n/)) {
                if (line.trim() === '') continue
                const track = read(line, at)
                if (track !== undefined) changed.set(track.id, track)
            }
            return [...changed.values()]
        },
        vessels: () => registry,
        tracks: () => [...registry.values()].flatMap((vessel) => trackOf(vessel, options) ?? []),
        clear() {
            registry.clear()
            pending.clear()
        },
    }
}

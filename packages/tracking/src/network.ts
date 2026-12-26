/**
 * Network connections as flows and tracks: the records an app reads from its host (a process, its
 * local and remote ends, the bytes moved) gathered by remote host or by process, or each on its own,
 * with byte rates over a sliding window, and the located ones as tracks and links a map draws from home to each remote end.
 *
 * Where an address is comes from the app: `locate` is its lookup, and this package ships no database
 * and calls none. Loopback, private, link-local and other addresses that name no place on the
 * internet are never located.
 */
import type { LonLat, Track, TrackClassifier, TrackProperties } from './track'

/** One connection at one moment, as the app reads it from its host. */
export interface ConnectionRecord {
    /** The name of the process. */
    process?: string
    pid?: number
    /** The protocol: `tcp`, `udp`, `tcp6` and others. */
    protocol: string
    localAddress: string
    localPort: number
    remoteAddress: string
    remotePort: number
    /** The state of the socket, such as `ESTABLISHED`. */
    state?: string
    /** The received bytes. It is the total of the connection, or the number since its last record with `counters: 'delta'`. */
    bytesIn?: number
    /** The sent bytes, counted in the same way as `bytesIn`. */
    bytesOut?: number
    /** The time when the app read the record, in milliseconds since the epoch. */
    at: number
}

/** The scope of an address. Only `public` addresses get a location. */
export type AddressScope = 'public' | 'private' | 'loopback' | 'link-local' | 'multicast' | 'unspecified'

/** The location of an address, from the lookup of the app. */
export interface Location {
    lon: number
    lat: number
    /** The text for the place on a map: a city, a country, the name of a network. */
    label: string
}

/** The app's lookup for the location of an address. It returns undefined when the location is not known. */
export type Locate = (address: string) => Location | undefined

/** The connections to one remote host, or of one process, in the window. */
export interface FlowGroup {
    /** The key of the group: the remote address, or the name of the process. */
    key: string
    /** The number of connections in the group. Each counts one time in the window. */
    connections: number
    /** The remote addresses of the group, sorted. */
    remoteAddresses: string[]
    /** The names of the processes in the group, sorted. They do not include a connection without a process. */
    processes: string[]
    /** The protocols of the group, sorted. */
    protocols: string[]
    /** The remote ports of the group, sorted. */
    remotePorts: number[]
    /** The received and sent bytes in the window. */
    bytesIn: number
    bytesOut: number
    /** The received and sent bytes per second, in the window. */
    rateIn: number
    rateOut: number
    /** The time of the last record of the group. */
    lastSeen: number
}

/** The connections to one remote host, with its location. */
export interface RemoteFlow extends FlowGroup {
    address: string
    scope: AddressScope
    /** The location of the address, when the address is public and the app's lookup knows it. */
    location?: Location
}

/** One connection in the window, from its latest record, with its bytes and their rates. */
export interface ConnectionFlow {
    /** The key of the connection, from its process (or pid), its protocol and both ends. */
    key: string
    process?: string
    pid?: number
    /** The protocol, in lower case. */
    protocol: string
    localAddress: string
    localPort: number
    remoteAddress: string
    remotePort: number
    /** The state of the socket, from its latest record. */
    state?: string
    /** The scope of the remote address. */
    scope: AddressScope
    /** The location of the remote address, when it is public and the app's lookup knows it. */
    location?: Location
    /** The received and sent bytes in the window. */
    bytesIn: number
    bytesOut: number
    /** The received and sent bytes per second, in the window. */
    rateIn: number
    rateOut: number
    /** The received and sent bytes since the first record: the last totals of the connection, or the sum of every delta. */
    totalIn: number
    totalOut: number
    /**
     * Whether the records have byte counts. Some hosts give none, such as with `lsof`, which lists sockets
     * and no traffic. The bytes and rates of the connections are then 0 and have no meaning.
     */
    metered: boolean
    /** The times of the first and the latest record. */
    firstSeen: number
    lastSeen: number
}

/** A line on a map from home to a remote host. */
export interface FlowLink {
    /** The id of the track of the remote host. */
    id: string
    from: LonLat
    to: LonLat
    rateIn: number
    rateOut: number
}

export interface FlowTrackerOptions {
    /** The length of the window for rates and totals, in milliseconds. The default is 10 seconds. */
    window?: number
    /** Whether the byte counts are the totals of each connection (the default) or the bytes since its last record. */
    counters?: 'cumulative' | 'delta'
    /** The app's lookup for the location of an address. The tracker looks up each address one time, and stores the answer. */
    locate?: Locate
}

export interface FlowTracker {
    /** Reads records. When the counts are totals, the bytes of a connection count from its second record. */
    add(records: ConnectionRecord | readonly ConnectionRecord[]): void
    /**
     * The connections by remote host, with the busiest first, in the window that ends at `now`. The default
     * is the time of the latest record.
     */
    byRemote(now?: number): RemoteFlow[]
    /** The connections by process, with the busiest first. Connections without a process are in the group `''`. */
    byProcess(now?: number): FlowGroup[]
    /** Each connection separately, with the busiest first, and then the newest. */
    byConnection(now?: number): ConnectionFlow[]
    /** Removes all records and all stored locations. */
    clear(): void
}

/** The parts of an IPv4 address, or undefined when it is not one. */
function ipv4(address: string): number[] | undefined {
    const parts = address.split('.')
    if (parts.length !== 4 || parts.some((part) => !/^\d{1,3}$/.test(part))) return undefined
    const numbers = parts.map(Number)
    return numbers.every((part) => part <= 255) ? numbers : undefined
}

/** The eight 16-bit groups of an IPv6 address, or undefined when it is not one. */
function ipv6(address: string): number[] | undefined {
    if (!address.includes(':') || !/^[0-9a-fA-F:]+$/.test(address)) return undefined
    const halves = address.split('::')
    if (halves.length > 2) return undefined
    const groups = (half: string) => (half === '' ? [] : half.split(':'))
    const head = groups(halves[0])
    const tail = halves.length === 2 ? groups(halves[1]) : []
    const missing = 8 - head.length - tail.length
    if ((halves.length === 2 && missing < 1) || (halves.length === 1 && missing !== 0)) return undefined
    const all = [...head, ...Array<string>(halves.length === 2 ? missing : 0).fill('0'), ...tail]
    if (all.some((group) => !/^[0-9a-fA-F]{1,4}$/.test(group))) return undefined
    return all.map((group) => parseInt(group, 16))
}

/**
 * Gives one form of an address for all ways to write it. The function removes brackets, a zone (`%en0`), and
 * a port after an IPv6 address in brackets. It writes an IPv4 address that is mapped into IPv6
 * (`::ffff:203.0.113.5`) as IPv4, and IPv6 in lower case.
 */
export function normalizeAddress(address: string): string {
    let plain = address.trim()
    const bracketed = /^\[([^\]]+)\](?::\d+)?$/.exec(plain)
    if (bracketed !== null) plain = bracketed[1]
    const zone = plain.indexOf('%')
    plain = (zone < 0 ? plain : plain.slice(0, zone)).toLowerCase()
    const mapped = /^(?:::|(?:0{1,4}:){5})ffff:(\d{1,3}(?:\.\d{1,3}){3})$/.exec(plain)
    if (mapped !== null && ipv4(mapped[1]) !== undefined) return mapped[1]
    return plain
}

/** The scope of an address. Text that is not an address gives `unspecified`. */
export function addressScope(address: string): AddressScope {
    const plain = normalizeAddress(address)
    const four = ipv4(plain)
    if (four !== undefined) {
        const [a, b] = four
        if (a === 0) return 'unspecified'
        if (a === 127) return 'loopback'
        if (a === 169 && b === 254) return 'link-local'
        if (a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127))
            return 'private'
        if (a >= 224) return 'multicast'
        return 'public'
    }
    const six = ipv6(plain)
    if (six === undefined) return 'unspecified'
    if (six.every((group) => group === 0)) return 'unspecified'
    if (six.slice(0, 7).every((group) => group === 0) && six[7] === 1) return 'loopback'
    if ((six[0] & 0xffc0) === 0xfe80) return 'link-local'
    if ((six[0] & 0xfe00) === 0xfc00) return 'private'
    if ((six[0] & 0xff00) === 0xff00) return 'multicast'
    return 'public'
}

/** Whether an address is on the public internet, so that a lookup can give its location. */
export const isPublicAddress = (address: string): boolean => addressScope(address) === 'public'
/** Whether an address is that of the host itself: 127.0.0.0/8 or ::1. */
export const isLoopback = (address: string): boolean => addressScope(address) === 'loopback'
/** Whether an address is on a private network: 10/8, 172.16/12, 192.168/16, 100.64/10 or fc00::/7. */
export const isPrivateAddress = (address: string): boolean => addressScope(address) === 'private'
/** Whether an address is link-local: 169.254/16 or fe80::/10. */
export const isLinkLocal = (address: string): boolean => addressScope(address) === 'link-local'

/** One reading of bytes moved on a connection. */
interface Sample {
    at: number
    bytesIn: number
    bytesOut: number
}

/** A connection, known by its process, protocol and both ends. */
interface Connection {
    key: string
    process?: string
    pid?: number
    protocol: string
    localAddress: string
    localPort: number
    remoteAddress: string
    remotePort: number
    state?: string
    firstSeen: number
    lastSeen: number
    /** The running totals of the last record, when the counts are running totals. */
    totals?: { bytesIn: number; bytesOut: number }
    /** Every byte counted since its first record. */
    total: { bytesIn: number; bytesOut: number }
    metered: boolean
    samples: Sample[]
}

/**
 * Makes a tracker that reads connection records while the app polls its host. It puts them in groups by
 * remote host or by process, or lists each connection. Each has its bytes and their rates in a moving window.
 */
export function createFlowTracker(options: FlowTrackerOptions = {}): FlowTracker {
    const span = options.window ?? 10_000
    const cumulative = (options.counters ?? 'cumulative') === 'cumulative'
    const connections = new Map<string, Connection>()
    const located = new Map<string, Location | undefined>()
    let latest = 0

    const locate = (address: string): Location | undefined => {
        if (options.locate === undefined || addressScope(address) !== 'public') return undefined
        if (!located.has(address)) located.set(address, options.locate(address))
        return located.get(address)
    }

    const add = (record: ConnectionRecord) => {
        const remoteAddress = normalizeAddress(record.remoteAddress)
        const localAddress = normalizeAddress(record.localAddress)
        const key = [
            record.pid ?? record.process ?? '',
            record.protocol.toLowerCase(),
            localAddress,
            record.localPort,
            remoteAddress,
            record.remotePort,
        ].join(' ')
        let connection = connections.get(key)
        if (connection === undefined) {
            connection = {
                key,
                process: record.process,
                pid: record.pid,
                protocol: record.protocol.toLowerCase(),
                localAddress,
                localPort: record.localPort,
                remoteAddress,
                remotePort: record.remotePort,
                firstSeen: record.at,
                lastSeen: record.at,
                total: { bytesIn: 0, bytesOut: 0 },
                metered: false,
                samples: [],
            }
            connections.set(key, connection)
        }
        // The latest record says the state; an older one arriving late does not undo it.
        if (record.at >= connection.lastSeen && record.state !== undefined) connection.state = record.state
        connection.firstSeen = Math.min(connection.firstSeen, record.at)
        connection.lastSeen = Math.max(connection.lastSeen, record.at)
        if (record.process !== undefined) connection.process = record.process
        if (record.pid !== undefined) connection.pid = record.pid
        latest = Math.max(latest, record.at)
        if (record.bytesIn !== undefined || record.bytesOut !== undefined) connection.metered = true
        const bytesIn = record.bytesIn ?? 0
        const bytesOut = record.bytesOut ?? 0
        if (cumulative) {
            const before = connection.totals
            connection.totals = { bytesIn, bytesOut }
            // A first record has nothing to count from, and a total that fell means the counter started again.
            if (before === undefined) {
                connection.total = { bytesIn, bytesOut }
                return
            }
            const sample = {
                at: record.at,
                bytesIn: bytesIn >= before.bytesIn ? bytesIn - before.bytesIn : bytesIn,
                bytesOut: bytesOut >= before.bytesOut ? bytesOut - before.bytesOut : bytesOut,
            }
            connection.samples.push(sample)
            connection.total = { bytesIn: connection.total.bytesIn + sample.bytesIn, bytesOut: connection.total.bytesOut + sample.bytesOut }
        } else {
            connection.samples.push({ at: record.at, bytesIn, bytesOut })
            connection.total = { bytesIn: connection.total.bytesIn + bytesIn, bytesOut: connection.total.bytesOut + bytesOut }
        }
    }

    /** Drops what fell out of the window, and connections not seen within it. */
    const prune = (now: number) => {
        for (const [key, connection] of connections) {
            connection.samples = connection.samples.filter((sample) => sample.at > now - span)
            if (connection.lastSeen <= now - span) connections.delete(key)
        }
    }

    const gather = (now: number, keyOf: (connection: Connection) => string): Map<string, FlowGroup> => {
        prune(now)
        const groups = new Map<
            string,
            FlowGroup & { sets: { remotes: Set<string>; processes: Set<string>; protocols: Set<string>; ports: Set<number> } }
        >()
        for (const connection of connections.values()) {
            const key = keyOf(connection)
            let group = groups.get(key)
            if (group === undefined) {
                group = {
                    key,
                    connections: 0,
                    remoteAddresses: [],
                    processes: [],
                    protocols: [],
                    remotePorts: [],
                    bytesIn: 0,
                    bytesOut: 0,
                    rateIn: 0,
                    rateOut: 0,
                    lastSeen: 0,
                    sets: { remotes: new Set(), processes: new Set(), protocols: new Set(), ports: new Set() },
                }
                groups.set(key, group)
            }
            group.connections += 1
            group.lastSeen = Math.max(group.lastSeen, connection.lastSeen)
            group.sets.remotes.add(connection.remoteAddress)
            if (connection.process !== undefined) group.sets.processes.add(connection.process)
            group.sets.protocols.add(connection.protocol)
            group.sets.ports.add(connection.remotePort)
            for (const sample of connection.samples) {
                group.bytesIn += sample.bytesIn
                group.bytesOut += sample.bytesOut
            }
        }
        const seconds = span / 1000
        return new Map(
            [...groups].map(([key, { sets, ...group }]) => [
                key,
                {
                    ...group,
                    remoteAddresses: [...sets.remotes].sort(),
                    processes: [...sets.processes].sort(),
                    protocols: [...sets.protocols].sort(),
                    remotePorts: [...sets.ports].sort((a, b) => a - b),
                    rateIn: group.bytesIn / seconds,
                    rateOut: group.bytesOut / seconds,
                },
            ]),
        )
    }

    const busiest = (a: FlowGroup, b: FlowGroup) => b.rateIn + b.rateOut - (a.rateIn + a.rateOut) || a.key.localeCompare(b.key)

    return {
        add(records) {
            for (const record of Array.isArray(records) ? records : [records as ConnectionRecord]) add(record)
        },
        byRemote(now = latest) {
            return [...gather(now, (connection) => connection.remoteAddress).values()]
                .map((group): RemoteFlow => {
                    const location = locate(group.key)
                    const flow: RemoteFlow = { ...group, address: group.key, scope: addressScope(group.key) }
                    if (location !== undefined) flow.location = location
                    return flow
                })
                .sort(busiest)
        },
        byProcess(now = latest) {
            return [...gather(now, (connection) => connection.process ?? '').values()].sort(busiest)
        },
        byConnection(now = latest) {
            prune(now)
            const seconds = span / 1000
            return [...connections.values()]
                .map((connection): ConnectionFlow => {
                    let bytesIn = 0
                    let bytesOut = 0
                    for (const sample of connection.samples) {
                        bytesIn += sample.bytesIn
                        bytesOut += sample.bytesOut
                    }
                    const flow: ConnectionFlow = {
                        key: connection.key,
                        protocol: connection.protocol,
                        localAddress: connection.localAddress,
                        localPort: connection.localPort,
                        remoteAddress: connection.remoteAddress,
                        remotePort: connection.remotePort,
                        scope: addressScope(connection.remoteAddress),
                        bytesIn,
                        bytesOut,
                        rateIn: bytesIn / seconds,
                        rateOut: bytesOut / seconds,
                        totalIn: connection.total.bytesIn,
                        totalOut: connection.total.bytesOut,
                        metered: connection.metered,
                        firstSeen: connection.firstSeen,
                        lastSeen: connection.lastSeen,
                    }
                    if (connection.process !== undefined) flow.process = connection.process
                    if (connection.pid !== undefined) flow.pid = connection.pid
                    if (connection.state !== undefined) flow.state = connection.state
                    const location = locate(connection.remoteAddress)
                    if (location !== undefined) flow.location = location
                    return flow
                })
                .sort((a, b) => b.rateIn + b.rateOut - (a.rateIn + a.rateOut) || b.firstSeen - a.firstSeen || a.key.localeCompare(b.key))
        },
        clear() {
            connections.clear()
            located.clear()
            latest = 0
        },
    }
}

export interface FlowTrackOptions {
    /** The start of the links: the location of the host of the connections. */
    home: LonLat
    /** Gives the affiliation of each remote host. When it gives none, the affiliation is `unknown`. */
    classify?: TrackClassifier
    /** The `source` of the tracks. The default is `network`. */
    source?: string
}

/**
 * The remote hosts with a location as tracks (kind `other`), and a link from home to each, for a line on a
 * map. The result does not include a flow without a location. Such an address is not public, or the lookup
 * did not know it.
 */
export function flowTracks(flows: readonly RemoteFlow[], options: FlowTrackOptions): { tracks: Track[]; links: FlowLink[] } {
    const tracks: Track[] = []
    const links: FlowLink[] = []
    for (const flow of flows) {
        if (flow.location === undefined) continue
        const properties: TrackProperties = {
            address: flow.address,
            place: flow.location.label,
            connections: flow.connections,
            processes: flow.processes.join(', '),
            protocols: flow.protocols.join(', '),
            remotePorts: flow.remotePorts.join(', '),
            bytesIn: flow.bytesIn,
            bytesOut: flow.bytesOut,
            rateIn: flow.rateIn,
            rateOut: flow.rateOut,
        }
        const track: Track = {
            id: `flow:${flow.address}`,
            lon: flow.location.lon,
            lat: flow.location.lat,
            affiliation: 'unknown',
            kind: 'other',
            label: flow.address,
            updatedAt: flow.lastSeen,
            source: options.source ?? 'network',
            properties,
        }
        const affiliation = options.classify?.(track)
        tracks.push(affiliation === undefined ? track : { ...track, affiliation })
        links.push({
            id: track.id,
            from: [options.home[0], options.home[1]],
            to: [flow.location.lon, flow.location.lat],
            rateIn: flow.rateIn,
            rateOut: flow.rateOut,
        })
    }
    return { tracks, links }
}

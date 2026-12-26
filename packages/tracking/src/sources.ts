/**
 * Sources as plugins, and the one engine that runs them. A source is a plain object: what it is
 * called, how often it is read, the checks its answers must pass, how to read it live and what
 * stands in for it when it cannot be read. The engine reads each source when it is due, judges what
 * came back with the source's checks, holds a steady status for it with a status monitor, and raises
 * an alert when that status changes. A source whose live read fails shows its simulation, and says so.
 *
 * The engine asks nothing of a server itself: the app's `read` does, and hands over what came back.
 * It holds no timer either: the app calls `poll` as often as it likes, and only what is due is read.
 * What it holds is plain data, so one window can run it and hand its snapshot to others, which
 * `adopt` it and can run on from it. Times are milliseconds: instants since the epoch, the rest spans.
 */
import {
    combineResults,
    createStatusMonitor,
    evaluateCheck,
    type Check,
    type CheckResponse,
    type CheckResult,
    type CheckStatus,
    type StatusChange,
    type StatusMonitor,
    type StatusMonitorOptions,
    type StatusState,
    type StatusSummary,
} from './checks'

/** The result of one read of a source. */
export interface SourceReading<T = unknown> {
    /** The answer for each check of the source, by the id of the check. A check without an answer counts as unanswered. */
    responses: Readonly<Record<string, CheckResponse>>
    /** The data of the read. Without it, the engine keeps the earlier data. */
    data?: T
}

/** The argument of a read. */
export interface SourceContext {
    /** The time of the read, in milliseconds since the epoch. */
    at: number
}

/** One source: a feed, a stream or a server, with its checks. */
export interface Source<T = unknown> {
    /** The id of the source. It is unique among the sources of the engine. */
    id: string
    /** The text for the source in a list. */
    label: string
    /** The kind of data from the source, in the words of the app: `incidents`, `tracks`, `server`. */
    kind: string
    /** The time between two reads, in milliseconds. Never make it shorter than the limit of the source. */
    interval: number
    /** The checks that the answers of a read must pass. */
    checks: readonly Check[]
    /** Reads the source live. Without it, the source has only its simulation. */
    read?: (context: SourceContext) => SourceReading<T> | Promise<SourceReading<T>>
    /**
     * The simulation of the source. The engine reads it when there is no live read, when live is off, and
     * when a live read gives the status down.
     */
    simulate?: (context: SourceContext) => SourceReading<T>
    /** Whether the engine skips the source while the page is hidden. Use this for a source with a limit on its requests. */
    pauseHidden?: boolean
}

/** The origin of the data that a source shows: its live read, its simulation, or none while the source is off. */
export type SourceMode = 'live' | 'simulated' | 'off'

/** The state of one source, as plain data. */
export interface SourceState {
    id: string
    label: string
    kind: string
    interval: number
    /** Whether the engine reads the source. */
    enabled: boolean
    /** Whether the engine uses the live read of the source. With false, it reads only the simulation. */
    live: boolean
    mode: SourceMode
    /** Whether the simulation replaces a live read that failed. */
    fallback: boolean
    status: CheckStatus
    /** The time when the status started. */
    since?: number
    /** The result of each check in the last read. */
    results: CheckResult[]
    /** The latency of the slowest answer in each of the last reads, oldest first. It is null for a read without an answer. */
    latency: (number | null)[]
    /** The time of the last read, and the time of the next one. */
    readAt?: number
    nextAt?: number
    /** Whether a read is in progress. */
    reading: boolean
    /** The error of the last read, when the read threw. */
    error?: string
    /** The changes of the status, oldest first. */
    transitions: StatusChange[]
    /** The uptime and the latency in the window of the monitor. */
    summary: StatusSummary
    /** The state of the monitor, from which an app can start a monitor again. */
    monitor: StatusState
    /** A number that increases with each change of the data. With it, a reader knows when to get the data again. */
    version: number
}

/** An alert for a change of a source's status. The engine makes it one time for each change. */
export interface SourceAlert {
    /** The id of the alert. It is unique among the alerts of the engine. */
    id: string
    /** The id and the label of the source. */
    source: string
    label: string
    from: CheckStatus
    to: CheckStatus
    at: number
    /** The reason that the source is not up, from the check that failed, if there is one. */
    reason?: string
}

/** The full state of the engine, without the data of the sources. */
export interface EngineState {
    sources: SourceState[]
    /** The alerts, newest first. */
    alerts: SourceAlert[]
}

/** The state of the engine with the data of every source, for example to send to another window. */
export interface EngineSnapshot {
    state: EngineState
    data: Record<string, unknown>
}

export interface SourceEngineOptions extends Pick<StatusMonitorOptions, 'failures' | 'recoveries' | 'window'> {
    sources: readonly Source[]
    /** The number of reads for which each source stores the latency. The default is 40. */
    history?: number
    /** The maximum number of stored alerts. The default is 100. */
    alerts?: number
    /** The ids of the sources that are off at the start. */
    disabled?: readonly string[]
    /** The ids of the sources that use only their simulation at the start. */
    simulated?: readonly string[]
}

export interface PollOptions {
    /** Whether the page is hidden. The engine then does not read the sources with `pauseHidden`. */
    hidden?: boolean
}

export interface SourceEngine {
    /**
     * Reads every source that is due at `now`. If a read answers immediately, the engine uses its result
     * before this function returns.
     */
    poll(now: number, options?: PollOptions): void
    /** Reads one source now, also when it is not due. It does nothing while a read of the source is in progress. */
    refresh(id: string, now: number): void
    /** Turns a source on or off. Off removes its data and its status. */
    setEnabled(id: string, enabled: boolean): void
    /** Sets whether the engine uses the live read of a source. With false, it reads only the simulation. */
    setLive(id: string, live: boolean): void
    /** The state of the engine. It is the same object until something changes. */
    state(): EngineState
    /** The data from the last read of a source. */
    data<T = unknown>(id: string): T | undefined
    /** Calls `listener` after each change, and returns the function that stops this. */
    subscribe(listener: () => void): () => void
    /**
     * The state and the data of the sources, as plain data. `known` gives the version of each source that a
     * reader already has. The result then does not include the data of a source with the same version, so the
     * app sends only the changes.
     */
    snapshot(known?: Readonly<Record<string, number>>): EngineSnapshot
    /**
     * Replaces the state with the snapshot of another engine, with its monitors, so that this engine can
     * continue from it. When the snapshot has no data for a source, the source keeps its own data if its
     * version is the same.
     */
    adopt(snapshot: EngineSnapshot): void
}

const EMPTY: StatusSummary = { status: 'unknown', count: 0 }

/** What a failed check says of itself, for an alert. */
function reasonOf(results: readonly CheckResult[]): string | undefined {
    const failed = results.find((result) => result.status === 'down') ?? results.find((result) => result.status !== 'up')
    if (failed?.failure === undefined) return undefined
    const { reason, actual, expected } = failed.failure
    return [reason, actual ?? expected].filter((part) => part !== undefined).join(': ')
}

/**
 * Makes an engine for a list of sources. `poll` reads the sources that are due. The answers of each read go
 * through the checks of the source. The worst result is one observation for the monitor of the source.
 *
 * A change of the status goes into the `transitions` of the source, and causes an alert. When the first
 * status of a source is up, it causes no alert. When a live read throws or gives the status down, the source
 * shows its simulation until a later read is better.
 */
export function createSourceEngine(options: SourceEngineOptions): SourceEngine {
    const history = Math.max(1, options.history ?? 40)
    const most = Math.max(1, options.alerts ?? 100)
    const monitorOptions = { failures: options.failures, recoveries: options.recoveries, window: options.window }
    const sources = new Map(options.sources.map((source) => [source.id, source]))
    const monitors = new Map<string, StatusMonitor>()
    const states = new Map<string, SourceState>()
    const data = new Map<string, unknown>()
    const listeners = new Set<() => void>()
    /** Counts the reads started of each source, so an answer that comes after a newer read, or after the source was switched, is dropped. */
    const rounds = new Map<string, number>()
    let alerts: SourceAlert[] = []
    let cached: EngineState | undefined
    let serial = 0

    for (const source of options.sources) {
        const enabled = !(options.disabled ?? []).includes(source.id)
        const live = source.read !== undefined && !(options.simulated ?? []).includes(source.id)
        monitors.set(source.id, createStatusMonitor(monitorOptions))
        states.set(source.id, {
            id: source.id,
            label: source.label,
            kind: source.kind,
            interval: source.interval,
            enabled,
            live,
            mode: enabled ? (live ? 'live' : 'simulated') : 'off',
            fallback: false,
            status: 'unknown',
            results: [],
            latency: [],
            reading: false,
            transitions: [],
            summary: EMPTY,
            monitor: { status: 'unknown', observations: [] },
            version: 0,
        })
    }

    const changed = () => {
        cached = undefined
        for (const listener of listeners) listener()
    }
    const patch = (id: string, change: Partial<SourceState>) => {
        const state = states.get(id)
        if (state !== undefined) states.set(id, { ...state, ...change })
    }

    /** Takes what a read gave: judges it, moves the monitor, and falls back to the simulation when it came back down. */
    const take = (source: Source, at: number, reading: SourceReading | undefined, error?: string) => {
        const state = states.get(source.id)
        const monitor = monitors.get(source.id)
        if (state === undefined || monitor === undefined) return
        const results = source.checks.map((check) =>
            evaluateCheck(check, reading?.responses[check.id] ?? { at, error: error ?? 'No answer came.' }),
        )
        const observation = combineResults(results) ?? { status: reading === undefined ? ('down' as const) : ('up' as const), at }
        const change = monitor.push(observation)
        const wasLive = state.live && source.read !== undefined
        // A live read that came back down gives way to the simulation, which is read for its data alone.
        const failed = wasLive && observation.status === 'down'
        const stand = failed && source.simulate !== undefined ? source.simulate({ at }) : undefined
        const read = failed ? stand?.data : reading?.data
        if (read !== undefined) data.set(source.id, read)
        const next: Partial<SourceState> = {
            mode: wasLive && !failed ? 'live' : 'simulated',
            fallback: failed,
            status: monitor.status(),
            since: monitor.state().since,
            results,
            latency: [...state.latency, observation.latency ?? null].slice(-history),
            readAt: at,
            nextAt: at + source.interval,
            reading: false,
            error,
            summary: monitor.summary(),
            monitor: monitor.state(),
            version: read === undefined ? state.version : state.version + 1,
        }
        if (change !== undefined) {
            next.transitions = [...state.transitions, change].slice(-50)
            if (!(change.from === 'unknown' && change.to === 'up')) {
                serial += 1
                const alert: SourceAlert = {
                    id: `${source.id}-${String(change.at)}-${String(serial)}`,
                    source: source.id,
                    label: source.label,
                    from: change.from,
                    to: change.to,
                    at: change.at,
                }
                const reason = change.to === 'up' ? undefined : reasonOf(results)
                if (reason !== undefined) alert.reason = reason
                alerts = [alert, ...alerts].slice(0, most)
            }
        }
        patch(source.id, next)
        changed()
    }

    const read = (source: Source, at: number) => {
        const state = states.get(source.id)
        if (state === undefined || !state.enabled || state.reading) return
        const round = (rounds.get(source.id) ?? 0) + 1
        rounds.set(source.id, round)
        const current = () => rounds.get(source.id) === round
        const reader = state.live && source.read !== undefined ? source.read : source.simulate
        if (reader === undefined) {
            take(source, at, undefined, 'The source has nothing to read.')
            return
        }
        let answer: SourceReading | Promise<SourceReading>
        try {
            answer = reader({ at })
        } catch (error) {
            take(source, at, undefined, error instanceof Error ? error.message : String(error))
            return
        }
        if (!(answer instanceof Promise)) {
            take(source, at, answer)
            return
        }
        patch(source.id, { reading: true })
        changed()
        answer.then(
            (reading) => {
                if (current()) take(source, at, reading)
            },
            (error: unknown) => {
                if (current()) take(source, at, undefined, error instanceof Error ? error.message : String(error))
            },
        )
    }

    /** Forgets what a source read and how it stood, as when it is switched. */
    const forget = (id: string, change: Partial<SourceState>) => {
        rounds.set(id, (rounds.get(id) ?? 0) + 1)
        monitors.get(id)?.clear()
        data.delete(id)
        const state = states.get(id)
        patch(id, {
            fallback: false,
            status: 'unknown',
            since: undefined,
            results: [],
            latency: [],
            readAt: undefined,
            nextAt: undefined,
            reading: false,
            error: undefined,
            summary: EMPTY,
            monitor: { status: 'unknown', observations: [] },
            version: (state?.version ?? 0) + 1,
            ...change,
        })
        changed()
    }

    return {
        poll(now, { hidden = false } = {}) {
            for (const source of sources.values()) {
                const state = states.get(source.id)
                if (state === undefined || !state.enabled || state.reading) continue
                // By whether the live read is wanted, not by what is shown: a source fallen back to its simulation still reads live.
                if (hidden && source.pauseHidden === true && state.live && source.read !== undefined) continue
                if (state.nextAt === undefined || now >= state.nextAt) read(source, now)
            }
        },
        refresh(id, now) {
            const source = sources.get(id)
            if (source !== undefined) read(source, now)
        },
        setEnabled(id, enabled) {
            const state = states.get(id)
            if (state === undefined || state.enabled === enabled) return
            forget(id, { enabled, mode: enabled ? (state.live ? 'live' : 'simulated') : 'off' })
        },
        setLive(id, live) {
            const state = states.get(id)
            const wanted = live && sources.get(id)?.read !== undefined
            if (state === undefined || state.live === wanted) return
            forget(id, { live: wanted, mode: state.enabled ? (wanted ? 'live' : 'simulated') : 'off' })
        },
        state() {
            cached ??= { sources: [...states.values()], alerts }
            return cached
        },
        data<T = unknown>(id: string) {
            return data.get(id) as T | undefined
        },
        subscribe(listener) {
            listeners.add(listener)
            return () => {
                listeners.delete(listener)
            }
        },
        snapshot(known = {}) {
            const changed = [...data].filter(([id]) => known[id] === undefined || known[id] !== states.get(id)?.version)
            return { state: { sources: [...states.values()], alerts }, data: Object.fromEntries(changed) }
        },
        adopt(snapshot) {
            alerts = snapshot.state.alerts.slice(0, most)
            for (const given of snapshot.state.sources) {
                if (!sources.has(given.id)) continue
                rounds.set(given.id, (rounds.get(given.id) ?? 0) + 1)
                monitors.set(given.id, createStatusMonitor({ ...monitorOptions, initial: given.monitor }))
                if (Object.hasOwn(snapshot.data, given.id)) data.set(given.id, snapshot.data[given.id])
                else if (states.get(given.id)?.version !== given.version) data.delete(given.id)
                states.set(given.id, { ...given, reading: false })
            }
            changed()
        },
    }
}

/**
 * Server health checks as data. A check is a plain object: which path to request, what to expect of
 * the answer (its status, text in its body, values in its JSON) and how to judge how long it took.
 * The app performs the request and hands what came back to `evaluateCheck`, which says whether the
 * server is up, degraded or down, and why. A status monitor then holds a status steady over a run of
 * results, so an app raises an alert when the status changes and not at every slow answer, and gives
 * the uptime and the latency over a window.
 *
 * A kind names the checks a kind of server takes; `HTTP_KIND` is any server that answers over HTTP,
 * and a domain add-on gives its own. Times are milliseconds: instants since the epoch, the rest spans.
 */
import type { WordsPart } from '@winterop-com/sokkel-ui/lib/words'

/** A JSON value that is not an object or a list. */
export type JsonScalar = string | number | boolean | null

/** A range of HTTP statuses. It includes both ends. */
export interface StatusRange {
    from: number
    to: number
}

/** The necessary value at a path in the JSON body. */
export interface JsonExpectation {
    /**
     * The path to the value, with dots between the keys, and brackets for a position in a list
     * (`databaseInfo.name`, `features[0].id`).
     */
    path: string
    /** The value must equal this. Without this and `matches`, the value must only be present. */
    equals?: JsonScalar
    /** A regular expression. The value, written as text, must match it. */
    matches?: string
}

/** The conditions for an answer to pass its check. */
export interface CheckExpectation {
    /** The statuses that pass: one, a range, or a list of these. The default is 200 to 299. */
    status?: number | StatusRange | readonly (number | StatusRange)[]
    /** Text that must be in the body. */
    body?: string
    /** Values that must be in the JSON body. All of them are necessary. */
    json?: readonly JsonExpectation[]
}

/** The limits for the latency of an answer. */
export interface LatencyRule {
    /** The server is degraded when its answer takes longer than this many milliseconds. */
    degraded?: number
    /**
     * An answer that takes longer than this many milliseconds counts as no answer, and the server is down. An
     * app stops the request at this time.
     */
    down?: number
}

/** One request to a server, and the necessary answer. */
export interface Check {
    /** The id of the check. It is unique among the checks of a server. */
    id: string
    /** The text for the check in a list. */
    label: string
    /** The path of the request, below the server's base URL. An empty path is the base URL itself. */
    path: string
    /** The HTTP method. The default is `GET`. */
    method?: 'GET' | 'HEAD'
    /** The headers of the request. */
    headers?: Readonly<Record<string, string>>
    /** Whether the request includes the credentials that the app has for the server. */
    credentials?: boolean
    expect?: CheckExpectation
    latency?: LatencyRule
    /**
     * Values to read from the JSON body and show beside the result. Each entry gives the path to its value:
     * `{ version: 'version' }`.
     */
    capture?: Readonly<Record<string, string>>
}

/** The answer to the request of a check, as the app gives it. */
export interface CheckResponse {
    /** The time of the request, in milliseconds since the epoch. */
    at: number
    /** The HTTP status. Leave it out when there was no answer. */
    status?: number
    /** The body as text. */
    body?: string
    /** The body as JSON, if the app has already read it. Without it, the check reads the JSON from `body`. */
    json?: unknown
    /** The time until the answer, in milliseconds. */
    latency?: number
    /** The reason that there was no answer: a refused connection, a name that did not resolve, a timeout. */
    error?: string
}

/** The status of a server. It is `unknown` until there is sufficient data. */
export type CheckStatus = 'up' | 'degraded' | 'down' | 'unknown'

/** All statuses, with the best first. */
export const CHECK_STATUSES: readonly CheckStatus[] = ['up', 'degraded', 'down', 'unknown']

/** The part of a check that an answer failed. */
export type CheckFailureReason = 'unreachable' | 'status' | 'body' | 'json' | 'latency'

/** The reason that a check did not pass. */
export interface CheckFailure {
    reason: CheckFailureReason
    /** The value that the check expected, as text. */
    expected?: string
    /** The value in the answer, as text. */
    actual?: string
    /** The path of the JSON value, when a JSON value was wrong. */
    path?: string
}

/** One observation of a server: its status at a time, and the latency of its answer. */
export interface Observation {
    status: Exclude<CheckStatus, 'unknown'>
    /** The time, in milliseconds since the epoch. */
    at: number
    /** The latency, in milliseconds. */
    latency?: number
}

/** The result of a check for one answer. */
export interface CheckResult extends Observation {
    /** The id of the check. */
    check: string
    /** The HTTP status of the answer. */
    httpStatus?: number
    /** The reason that the server is not up. It is absent when the server is up. */
    failure?: CheckFailure
    /** The values that the check captured from the body, by name. */
    values?: Record<string, JsonScalar>
}

export interface CheckWords {
    statuses: Record<CheckStatus, string>
    reasons: Record<CheckFailureReason, string>
    /** The label of the generic HTTP check. */
    answers: string
}

export const CHECK_WORDS: CheckWords = {
    statuses: { up: 'Up', degraded: 'Degraded', down: 'Down', unknown: 'Unknown' },
    reasons: {
        unreachable: 'No answer',
        status: 'Unexpected status',
        body: 'Unexpected body',
        json: 'Unexpected value',
        latency: 'Slow answer',
    },
    answers: 'Answers',
}

export const CHECK_PART: WordsPart<CheckWords> = { id: 'check', words: CHECK_WORDS }

const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)
const scalar = (value: unknown): value is JsonScalar =>
    value === null || typeof value === 'string' || typeof value === 'boolean' || finite(value)

/** The statuses with which a check passes when it gives none. */
export const OK_STATUSES: StatusRange = { from: 200, to: 299 }

const ranges = (status: CheckExpectation['status']): (number | StatusRange)[] =>
    status === undefined ? [OK_STATUSES] : typeof status === 'number' || 'from' in status ? [status] : [...status]

/** Whether a check passes with an HTTP status. */
export function statusPasses(status: number, expected?: CheckExpectation['status']): boolean {
    return ranges(expected).some((range) => (typeof range === 'number' ? status === range : status >= range.from && status <= range.to))
}

/** The statuses a check passes on as text: `200-299`, `200, 204`. */
const statusText = (expected: CheckExpectation['status']): string =>
    ranges(expected)
        .map((range) => (typeof range === 'number' ? String(range) : `${String(range.from)}-${String(range.to)}`))
        .join(', ')

/**
 * The value at a path in a JSON value, or undefined when there is no value at the path. The path has dots
 * between the keys. A position in a list is in brackets or is a key (`databaseInfo.name`, `features[0].id`,
 * `features.0.id`). The path can start with `$`.
 */
export function readPath(value: unknown, path: string): unknown {
    let at: unknown = value
    for (const key of path.replace(/^\$/, '').match(/[^.[\]]+/g) ?? []) {
        if (Array.isArray(at)) {
            if (!/^\d+$/.test(key)) return undefined
            at = at[Number(key)]
        } else if (typeof at === 'object' && at !== null && Object.hasOwn(at, key)) at = (at as Record<string, unknown>)[key]
        else return undefined
    }
    return at
}

/** A value as a failure says it. */
const written = (value: unknown): string => (value === undefined ? 'nothing' : typeof value === 'string' ? value : JSON.stringify(value))

/** The JSON of a response: what the app read, or its body read here; undefined when the body is not JSON. */
function jsonOf(response: CheckResponse): unknown {
    if (response.json !== undefined) return response.json
    if (typeof response.body !== 'string') return undefined
    try {
        return JSON.parse(response.body) as unknown
    } catch {
        return undefined
    }
}

/** The first JSON expectation an answer does not meet. */
function jsonFailure(expectations: readonly JsonExpectation[], json: unknown): CheckFailure | undefined {
    for (const { path, equals, matches } of expectations) {
        const value = readPath(json, path)
        if (equals !== undefined) {
            if (value !== equals) return { reason: 'json', path, expected: written(equals), actual: written(value) }
            continue
        }
        if (matches !== undefined) {
            let pattern: RegExp | undefined
            try {
                pattern = new RegExp(matches)
            } catch {
                pattern = undefined
            }
            if (pattern === undefined || !scalar(value) || !pattern.test(String(value)))
                return { reason: 'json', path, expected: `/${matches}/`, actual: written(value) }
            continue
        }
        if (value === undefined) return { reason: 'json', path, actual: written(value) }
    }
    return undefined
}

/**
 * The result of a check for the answer to its request. The server is down in these cases:
 *
 * - there is no answer
 * - the check does not pass with the status
 * - the body does not contain the necessary text, or a JSON value is wrong
 * - the answer takes longer than the `latency.down` of the check
 *
 * An answer that takes longer than `latency.degraded` gives a degraded server.
 */
export function evaluateCheck(check: Check, response: CheckResponse): CheckResult {
    const result: CheckResult = { check: check.id, status: 'up', at: response.at }
    if (finite(response.latency)) result.latency = response.latency
    const fail = (status: 'degraded' | 'down', failure: CheckFailure): CheckResult => ({ ...result, status, failure })
    if (!finite(response.status)) {
        const failure: CheckFailure = { reason: 'unreachable' }
        if (response.error !== undefined && response.error !== '') failure.actual = response.error
        return fail('down', failure)
    }
    result.httpStatus = response.status
    const expect = check.expect ?? {}
    if (!statusPasses(response.status, expect.status))
        return fail('down', { reason: 'status', expected: statusText(expect.status), actual: String(response.status) })
    if (expect.body !== undefined && !(response.body ?? '').includes(expect.body))
        return fail('down', { reason: 'body', expected: expect.body })
    const reads = (expect.json?.length ?? 0) > 0 || check.capture !== undefined
    const json = reads ? jsonOf(response) : undefined
    const wrong = jsonFailure(expect.json ?? [], json)
    if (wrong !== undefined) return fail('down', wrong)
    const values = Object.entries(check.capture ?? {})
        .map(([name, path]) => [name, readPath(json, path)] as const)
        .filter((entry): entry is readonly [string, JsonScalar] => scalar(entry[1]))
    if (values.length > 0) result.values = Object.fromEntries(values)
    const { degraded, down } = check.latency ?? {}
    if (finite(response.latency)) {
        if (finite(down) && response.latency > down)
            return fail('down', { reason: 'latency', expected: `${String(down)} ms`, actual: `${String(Math.round(response.latency))} ms` })
        if (finite(degraded) && response.latency > degraded)
            return fail('degraded', {
                reason: 'latency',
                expected: `${String(degraded)} ms`,
                actual: `${String(Math.round(response.latency))} ms`,
            })
    }
    return result
}

/**
 * The URL of a check's request: its path below the base URL of the server. The slashes at the end of the base
 * URL and the start of the path do not matter.
 */
export function checkUrl(base: string, check: Pick<Check, 'path'> | string): string {
    const path = typeof check === 'string' ? check : check.path
    if (/^[a-z][a-z0-9+.-]*:\/\//i.test(path)) return path
    let end = base.length
    while (base[end - 1] === '/') end -= 1
    const root = base.slice(0, end)
    if (path === '') return root
    return path.startsWith('?') || path.startsWith('#') ? `${root}${path}` : `${root}/${path.replace(/^\/+/, '')}`
}

/** How bad each status is; what is not known yet stands between up and degraded. */
const BADNESS: Readonly<Record<CheckStatus, number>> = { up: 0, unknown: 1, degraded: 2, down: 3 }

/** The worst of the given statuses, for a server with more than one check. It is `unknown` when there are none. */
export function worstStatus(statuses: readonly CheckStatus[]): CheckStatus {
    return (
        statuses.reduce<CheckStatus | undefined>(
            (worst, status) => (worst === undefined || BADNESS[status] > BADNESS[worst] ? status : worst),
            undefined,
        ) ?? 'unknown'
    )
}

/**
 * Combines observations that were made together into one, with the worst status, the latest time and the
 * highest latency. One round of a server's checks is one observation for its monitor. The result is undefined
 * when there are none.
 */
export function combineResults(results: readonly Observation[]): Observation | undefined {
    if (results.length === 0) return undefined
    const combined: Observation = {
        status: worstStatus(results.map((result) => result.status)) as Observation['status'],
        at: Math.max(...results.map((result) => result.at)),
    }
    const latencies = results.map((result) => result.latency).filter(finite)
    if (latencies.length > 0) combined.latency = Math.max(...latencies)
    return combined
}

/** The latency limits of the generic check, for a slow answer and for no answer. */
export const DEFAULT_LATENCY: Readonly<Required<LatencyRule>> = { degraded: 1000, down: 10_000 }

export interface HttpCheckOptions extends Partial<Omit<Check, 'expect'>>, CheckExpectation {}

/**
 * A check for any server that answers through HTTP. It requests the base URL, or the given path. By default,
 * it passes with a status from 200 to 399. The server is slow after one second, and down after ten seconds.
 */
export function httpCheck(options: HttpCheckOptions = {}): Check {
    const { status, body, json, ...rest } = options
    const expect: CheckExpectation = { status: status ?? { from: 200, to: 399 } }
    if (body !== undefined) expect.body = body
    if (json !== undefined) expect.json = json
    return { id: 'http', label: CHECK_WORDS.answers, path: '', latency: DEFAULT_LATENCY, ...rest, expect }
}

export interface CheckKindOptions {
    /** Whether the app has credentials for the server, so that the checks that need them can run. */
    credentials?: boolean
}

/** A kind of server: its entry in a list of kinds, and the checks for a server of that kind. */
export interface CheckKind {
    id: string
    label: string
    checks: (options?: CheckKindOptions) => Check[]
}

/** Any server that answers through HTTP. */
export const HTTP_KIND: CheckKind = { id: 'http', label: 'HTTP', checks: () => [httpCheck()] }

/** A server to monitor. An app stores it, and a quick-add list offers it. */
export interface CheckTarget {
    id: string
    label: string
    /** The id of the kind of server. */
    kind: string
    /** The base URL of the server. */
    url: string
}

/** A change of status, for an alert. */
export interface StatusChange {
    from: CheckStatus
    to: CheckStatus
    /** The time of the observation that caused the change, in milliseconds since the epoch. */
    at: number
}

/** The state of a monitor, as plain data. An app can store it, and start a monitor from it again. */
export interface StatusState {
    status: CheckStatus
    /** The time when the status started, in milliseconds since the epoch. */
    since?: number
    /** The stored observations, oldest first. */
    observations: Observation[]
}

/** The latency of the answers in a window, in milliseconds. */
export interface LatencySummary {
    mean: number
    median: number
    /** The latency that 95 of 100 answers do not exceed. */
    p95: number
    min: number
    max: number
}

/** The status of a server in a window. */
export interface StatusSummary {
    status: CheckStatus
    /** The time when the status started, in milliseconds since the epoch. */
    since?: number
    /** The latest observation, as the monitor got it. */
    last?: Observation
    /** The number of observations in the window. */
    count: number
    /** The share of the observations in the window that were not down, from 0 to 1. It is absent for an empty window. */
    uptime?: number
    /** The latency of the observations in the window that have one. It is absent when none has one. */
    latency?: LatencySummary
}

export interface StatusMonitorOptions {
    /** The number of observations in sequence that must be worse than the status before it gets worse. The default is 3. */
    failures?: number
    /** The number of observations in sequence that must be better than the status before it gets better. The default is 1. */
    recoveries?: number
    /** The length of the window for the uptime and the latency, in milliseconds. The default is one hour. */
    window?: number
    /** A stored state from which the monitor continues. */
    initial?: StatusState
}

export interface StatusMonitor {
    /**
     * Adds one observation. Add them in the order in which they were made. The result is the change, when the
     * observation causes a new status. It is undefined while the status stays the same.
     */
    push(observation: Observation): StatusChange | undefined
    status(): CheckStatus
    /** The status of the server in the window that ends at `now`. The default is the time of the latest observation. */
    summary(now?: number): StatusSummary
    /** The state of the monitor, as plain data. */
    state(): StatusState
    /** Removes all observations. The status is `unknown` again. */
    clear(): void
}

/** How many of the latest observations in a row a test holds for. */
function run(observations: readonly Observation[], holds: (status: Observation['status']) => boolean): number {
    let count = 0
    for (let index = observations.length - 1; index >= 0 && holds(observations[index].status); index -= 1) count += 1
    return count
}

/** The median of sorted values: the central one, or the mean of the two central ones for an even count. */
const middle = (sorted: readonly number[]): number => {
    const half = Math.floor(sorted.length / 2)
    return sorted.length % 2 === 1 ? sorted[half] : (sorted[half - 1] + sorted[half]) / 2
}

/** The value a share of the sorted values are no greater than, by the nearest rank. */
const rank = (sorted: readonly number[], share: number): number => sorted[Math.max(0, Math.ceil(share * sorted.length) - 1)]

/**
 * Makes a monitor for one server, or for one of its checks. It gets each observation, and keeps the status
 * stable between them. Thus one slow or lost answer causes no alert, and one good answer ends an alert.
 *
 * - The status becomes `down` after `failures` observations in sequence that were down.
 * - It becomes `degraded` after the same number that were not up.
 * - It gets better after `recoveries` observations in sequence that were better.
 */
export function createStatusMonitor(options: StatusMonitorOptions = {}): StatusMonitor {
    const failures = Math.max(1, Math.floor(options.failures ?? 3))
    const recoveries = Math.max(1, Math.floor(options.recoveries ?? 1))
    const window = Math.max(0, options.window ?? 3_600_000)
    // The runs are counted over the latest observations, which are kept even when the window has passed them.
    const fewest = Math.max(failures, recoveries)
    let status: CheckStatus = options.initial?.status ?? 'unknown'
    let since = options.initial?.since
    let observations: Observation[] = (options.initial?.observations ?? []).map((observation) => ({ ...observation }))

    const settled = (): CheckStatus => {
        if (run(observations, (each) => each === 'down') >= failures) return 'down'
        if (run(observations, (each) => each === 'up') >= recoveries) return 'up'
        if (status === 'down') return run(observations, (each) => each !== 'down') >= recoveries ? 'degraded' : 'down'
        return run(observations, (each) => each !== 'up') >= failures ? 'degraded' : status
    }

    return {
        push(observation) {
            // Only what an observation is, so a check's result leaves its failure and its values behind.
            const kept: Observation = { status: observation.status, at: observation.at }
            if (finite(observation.latency)) kept.latency = observation.latency
            observations.push(kept)
            const oldest = observation.at - window
            const firstKept = observations.findIndex((each) => each.at > oldest)
            const drop = Math.min(firstKept === -1 ? observations.length : firstKept, Math.max(0, observations.length - fewest))
            if (drop > 0) observations = observations.slice(drop)
            const next = settled()
            if (next === status) return undefined
            const change: StatusChange = { from: status, to: next, at: observation.at }
            status = next
            since = observation.at
            return change
        },
        status: () => status,
        summary(now) {
            const last = observations[observations.length - 1]
            const end = now ?? last?.at
            const summary: StatusSummary = { status, count: 0 }
            if (since !== undefined) summary.since = since
            if (last !== undefined) summary.last = { ...last }
            if (end === undefined) return summary
            const within = observations.filter((each) => each.at > end - window && each.at <= end)
            summary.count = within.length
            if (within.length === 0) return summary
            summary.uptime = within.filter((each) => each.status !== 'down').length / within.length
            const latencies = within
                .map((each) => each.latency)
                .filter(finite)
                .sort((a, b) => a - b)
            if (latencies.length > 0)
                summary.latency = {
                    mean: latencies.reduce((sum, each) => sum + each, 0) / latencies.length,
                    median: middle(latencies),
                    p95: rank(latencies, 0.95),
                    min: latencies[0],
                    max: latencies[latencies.length - 1],
                }
            return summary
        },
        state: () => {
            const state: StatusState = { status, observations: observations.map((observation) => ({ ...observation })) }
            if (since !== undefined) state.since = since
            return state
        },
        clear() {
            observations = []
            status = 'unknown'
            since = undefined
        },
    }
}

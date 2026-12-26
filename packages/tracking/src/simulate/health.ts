/**
 * A simulated server, for health checks with no server at hand: it answers each check's request
 * with a status and a body the app names, after a latency that drifts and now and then runs slow,
 * and falls silent for a spell now and then. What it answers at a moment follows from the moment,
 * the server's name and the seed alone, so a status wall drawn at a moment is the same every time.
 */
import type { CheckResponse } from '../checks'

const MINUTE = 60_000

export interface ServerSimOptions {
    /** The id of the simulated server. Its latency and its bad periods come from the id. */
    id: string
    /** The seed for the bad periods. The same seed gives the same history. The default is 0. */
    seed?: number
    /** The approximate latency of the answers, in milliseconds. The default is 180. */
    latency?: number
    /** The share of ten-minute periods in which the server is slow, from 0 to 1. The default is 0.08. */
    slow?: number
    /** The share of ten-minute periods in which the server does not answer, from 0 to 1. The default is 0.02. */
    silent?: number
}

/** The answer of a simulated server to a request in a good period. */
export interface ServerAnswer {
    /** The HTTP status. The default is 200. */
    status?: number
    /** The body, as text or as a value to write as JSON. */
    body?: unknown
}

/** A number from 0 to 1 that is the same every time for the same key and seed. */
function hash(key: string, seed: number): number {
    let value = (2166136261 ^ seed) >>> 0
    for (let index = 0; index < key.length; index += 1) {
        value ^= key.charCodeAt(index)
        value = Math.imul(value, 16777619) >>> 0
    }
    value ^= value >>> 15
    value = Math.imul(value, 2246822519) >>> 0
    value ^= value >>> 13
    return (value >>> 0) / 4294967296
}

/** How long one spell of a simulated server lasts: it is well, slow or silent for the whole of it. */
const SPELL = 10 * MINUTE

/** The state of a simulated server at a time: `well`, `slow` or `silent`. */
export function serverSpell(at: number, options: ServerSimOptions): 'well' | 'slow' | 'silent' {
    const draw = hash(`${options.id}-spell-${String(Math.floor(at / SPELL))}`, options.seed ?? 0)
    const silent = options.silent ?? 0.02
    if (draw < silent) return 'silent'
    return draw < silent + (options.slow ?? 0.08) ? 'slow' : 'well'
}

/**
 * The answer of a simulated server to one request at a time, in milliseconds since the epoch, in the shape
 * for `evaluateCheck`. It is the answer that the app gives, with a latency near that of the server. In a slow
 * period, the latency is several times higher. In a silent period, there is no answer.
 *
 * `path` identifies one request of a round, so two checks at the same time have different latencies.
 */
export function simulateAnswer(at: number, options: ServerSimOptions, answer: ServerAnswer = {}, path = ''): CheckResponse {
    const seed = options.seed ?? 0
    const spell = serverSpell(at, options)
    if (spell === 'silent') return { at, error: 'The simulated server gave no answer.' }
    const usual = options.latency ?? 180
    // A slow drift over half an hour, and a jitter that differs from one request to the next.
    const drift = 1 + 0.25 * Math.sin((at / (30 * MINUTE)) * 2 * Math.PI + hash(options.id, seed) * 2 * Math.PI)
    const jitter = 0.8 + 0.4 * hash(`${options.id}-${path}-${String(Math.floor(at / 1000))}`, seed)
    const slowed = spell === 'slow' ? 6 + 6 * hash(`${options.id}-slow-${String(Math.floor(at / SPELL))}`, seed) : 1
    const response: CheckResponse = { at, status: answer.status ?? 200, latency: Math.round(usual * drift * jitter * slowed) }
    if (answer.body !== undefined) response.body = typeof answer.body === 'string' ? answer.body : JSON.stringify(answer.body)
    return response
}

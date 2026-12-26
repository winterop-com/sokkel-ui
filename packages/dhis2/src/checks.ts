/**
 * Health checks for a DHIS2 server, as data. This module asks nothing of a server: it says which
 * paths to request and what each answer must hold, and the app performs the requests. A check has the
 * shape `evaluateCheck` of `@winterop-com/sokkel-ui-tracking/checks` takes, written out here since an
 * add-on stands on the core alone.
 *
 * Three questions are asked of a server:
 *
 * - whether its base URL answers, with or without a redirect to its sign-in page;
 * - which version it runs: `/api/system/info` gives the version, the revision and the build time to a
 *   signed-in user, and `/api/loginConfig` (DHIS2 2.41 and later) gives the version to anyone;
 * - whether the credentials the app holds sign in: `/api/me`.
 *
 * Every API request is marked as a script's (`X-Requested-With`), so a server answers one it does not
 * let in with 401 and not with its sign-in page. A server answers a script on an origin it does not
 * allow with an empty 200, so each check past the first also expects a value in the body.
 */
import type { WordsPart } from '@winterop-com/sokkel-ui/lib/words'

/** A range of HTTP statuses. It includes both ends. */
export interface Dhis2StatusRange {
    from: number
    to: number
}

/** The necessary value at a path in the JSON body. */
export interface Dhis2JsonExpectation {
    /** The path to the value, with dots between the keys. */
    path: string
    /** The value must equal this. Without this and `matches`, the value must only be present. */
    equals?: string | number | boolean | null
    /** A regular expression. The value, written as text, must match it. */
    matches?: string
}

/** One request to a DHIS2 server, and the necessary answer. */
export interface Dhis2Check {
    /** The id of the check. It is unique among the checks of a server. */
    id: string
    /** The text for the check in a list. */
    label: string
    /** The path of the request, below the server's base URL. An empty path is the base URL itself. */
    path: string
    /** The headers of the request. */
    headers?: Readonly<Record<string, string>>
    /** Whether the request includes the credentials that the app has for the server. */
    credentials?: boolean
    expect: {
        /** The statuses that pass. */
        status: number | Dhis2StatusRange
        /** Values that must be in the JSON body. All of them are necessary. */
        json?: readonly Dhis2JsonExpectation[]
    }
    latency: {
        /** The server is degraded when its answer takes longer than this many milliseconds. */
        degraded: number
        /** An answer that takes longer than this many milliseconds counts as no answer. */
        down: number
    }
    /** Values to read from the JSON body and show beside the result. Each entry gives the path to its value. */
    capture?: Readonly<Record<string, string>>
}

export interface Dhis2CheckWords {
    /** The label of the check that the base URL answers. */
    reachable: string
    /** The label of the `/api/loginConfig` check. */
    loginConfig: string
    /** The label of the `/api/system/info` check. */
    systemInfo: string
    /** The label of the `/api/me` check. */
    me: string
    /** The public demo server, in a list of servers to add. */
    demo: string
}

export const DHIS2_CHECK_WORDS: Dhis2CheckWords = {
    reachable: 'Server answers',
    loginConfig: 'Sign-in settings',
    systemInfo: 'System info',
    me: 'Signed in',
    demo: 'DHIS2 demo',
}

export const DHIS2_CHECK_PART: WordsPart<Dhis2CheckWords> = { id: 'dhis2Check', words: DHIS2_CHECK_WORDS }

/** The time limits for a DHIS2 server: slow after two seconds, and no answer after fifteen seconds. */
export const DHIS2_LATENCY: Dhis2Check['latency'] = { degraded: 2000, down: 15_000 }

/** What every API request carries: JSON asked for, and the mark of a script, which turns a redirect to the sign-in page into a 401. */
const API_HEADERS: Readonly<Record<string, string>> = { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' }

/** A version as a server writes it: `2.43.2.1`, `2.42-SNAPSHOT`. */
const VERSION = '^\\d+\\.\\d+'

export interface Dhis2CheckOptions {
    /**
     * Whether the app has credentials for the server. With credentials, the checks read `/api/system/info`
     * and `/api/me`. Without them, the checks read the version from `/api/loginConfig`.
     */
    credentials?: boolean
    /** The labels of the checks, in place of the English labels. */
    words?: Partial<Dhis2CheckWords>
}

/**
 * The checks of one DHIS2 server. The first check is always that its base URL answers.
 *
 * - With credentials, there are two more checks: the system info and the signed-in user. The system info
 *   captures `version`, `revision`, `buildTime`, `serverDate` and `systemName`. The user check captures
 *   `username` and `name`.
 * - Without credentials, there is one more check: the public sign-in settings. It captures the `version` and
 *   the server's `title`. Only DHIS2 2.41 and later answer it.
 */
export function dhis2Checks(options: Dhis2CheckOptions = {}): Dhis2Check[] {
    const words = { ...DHIS2_CHECK_WORDS, ...options.words }
    const reachable: Dhis2Check = {
        id: 'dhis2-reachable',
        label: words.reachable,
        path: '',
        expect: { status: { from: 200, to: 399 } },
        latency: DHIS2_LATENCY,
    }
    if (options.credentials !== true)
        return [
            reachable,
            {
                id: 'dhis2-login-config',
                label: words.loginConfig,
                path: '/api/loginConfig',
                headers: API_HEADERS,
                expect: { status: 200, json: [{ path: 'apiVersion', matches: VERSION }] },
                latency: DHIS2_LATENCY,
                capture: { version: 'apiVersion', title: 'applicationTitle' },
            },
        ]
    return [
        reachable,
        {
            id: 'dhis2-system-info',
            label: words.systemInfo,
            path: '/api/system/info',
            headers: API_HEADERS,
            credentials: true,
            expect: { status: 200, json: [{ path: 'version', matches: VERSION }] },
            latency: DHIS2_LATENCY,
            capture: {
                version: 'version',
                revision: 'revision',
                buildTime: 'buildTime',
                serverDate: 'serverDate',
                systemName: 'systemName',
            },
        },
        {
            id: 'dhis2-me',
            label: words.me,
            path: '/api/me?fields=id,username,displayName',
            headers: API_HEADERS,
            credentials: true,
            expect: { status: 200, json: [{ path: 'username' }] },
            latency: DHIS2_LATENCY,
            capture: { username: 'username', name: 'displayName' },
        },
    ]
}

/** DHIS2 as a kind of server to monitor: its id, its name and its checks. */
export const DHIS2_KIND: { id: string; label: string; checks: (options?: Dhis2CheckOptions) => Dhis2Check[] } = {
    id: 'dhis2',
    label: 'DHIS2',
    checks: dhis2Checks,
}

/** A DHIS2 server to monitor. An app stores it, and a quick-add list offers it. */
export interface Dhis2Target {
    id: string
    label: string
    /** The id of the kind of server, `dhis2`. */
    kind: string
    /** The base URL of the server. */
    url: string
}

/**
 * The public demo server, for a list of servers to add.
 *
 * Its address redirects to the stable release of the day, on a different host. A client removes credentials
 * on such a redirect. Follow the redirect one time, and check the address that it leads to. This target
 * contains no credentials, so the app must ask for them.
 */
export const DHIS2_DEMO: Dhis2Target = {
    id: 'dhis2-demo',
    label: DHIS2_CHECK_WORDS.demo,
    kind: DHIS2_KIND.id,
    url: 'https://play.dhis2.org/demo',
}

/** The answer of a server to one check: its status and its body. The body is text, or a value to write as JSON. */
export interface Dhis2SampleAnswer {
    status: number
    body?: unknown
}

/**
 * The answers of a healthy DHIS2 server, by the id of the check. Use them for an example, a story or a test
 * without a server. Every check of `dhis2Checks` passes on its answer here, with or without credentials.
 */
export const DHIS2_SAMPLE_ANSWERS: Readonly<Record<string, Dhis2SampleAnswer>> = {
    'dhis2-reachable': { status: 200, body: '<!doctype html><html><head><title>DHIS2</title></head><body></body></html>' },
    'dhis2-login-config': { status: 200, body: { apiVersion: '2.42.2', applicationTitle: 'DHIS2 Demo', selfRegistrationEnabled: false } },
    'dhis2-system-info': {
        status: 200,
        body: {
            version: '2.42.2',
            revision: '7a1c2e9',
            buildTime: '2026-10-28T09:14:00.000',
            serverDate: '2026-11-20T17:00:00.000',
            systemName: 'DHIS2 Demo',
        },
    },
    'dhis2-me': { status: 200, body: { id: 'xE7jOejl9FI', username: 'ada', displayName: 'Ada' } },
}

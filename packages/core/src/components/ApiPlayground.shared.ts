import type { WordsPart, WordMessages } from '../lib/words'
import type { ApiPlaygroundWords, ApiRequest } from './ApiPlayground'

export const API_PLAYGROUND_WORDS: ApiPlaygroundWords = {
    request: 'Request',
    method: 'Method',
    path: 'Path',
    send: 'Send',
    sending: 'Sending',
    params: 'Query parameters',
    answers: 'This path answers',
    addParam: 'Add a parameter',
    removeParam: (name) => (name === undefined ? 'Remove the parameter' : `Remove ${name}`),
    paramName: 'Name',
    paramValue: 'Value',
    body: 'Request body',
    copyCurl: 'Copy as curl',
    copied: 'Copied',
    answer: 'Answer',
    nothingSent: 'Send a request to read what the server answers.',
    noAnswer: 'Nothing answered this request.',
    emptyBody: '(the server answered with no body)',
    took: (ms) => `${Math.round(ms).toLocaleString('en-US')} ms`,
    presets: 'Presets',
    fold: 'Fold',
    unfold: 'Unfold',
    resize: 'Resize the presets',
    history: 'Sent requests',
    historyNote: 'Newest first. Choosing one puts it back in the builder.',
}

/** Where a catalog holds an API playground's words. */
export const API_PLAYGROUND_PART: WordsPart<ApiPlaygroundWords> = {
    id: 'apiPlayground',
    words: API_PLAYGROUND_WORDS,
    args: { removeParam: 'name', took: 'ms' },
}

/** An API playground's phrases as ICU messages in English, for the catalog. */
export const API_PLAYGROUND_MESSAGES: WordMessages<ApiPlaygroundWords> = {
    removeParam: '{name, select, undefined {Remove the parameter} other {Remove {name}}}',
    took: '{ms, number, ::integer} ms',
}

/**
 * The path with its parameters as a query, with each name and value encoded. It always starts with
 * `/`, so that after a base it stays below the base. Thus a path such as `@host/x` cannot name
 * another host.
 */
export function requestTarget(request: ApiRequest): string {
    const path = request.path.startsWith('/') ? request.path : `/${request.path}`
    const query = request.params
        .filter((param) => param.name.trim() !== '')
        .map((param) => `${encodeURIComponent(param.name.trim())}=${encodeURIComponent(param.value)}`)
        .join('&')
    if (query === '') return path
    return `${path}${path.includes('?') ? '&' : '?'}${query}`
}

/** The full address of a request: the base, then the request's target. */
export function requestAddress(base: string, request: ApiRequest): string {
    let end = base.length
    while (end > 0 && base[end - 1] === '/') end -= 1
    return `${base.slice(0, end)}${requestTarget(request)}`
}

const quoted = (text: string) => `'${text.replaceAll("'", "'\\''")}'`

/**
 * The request as a curl command, with the headers that every request has and with its body. The
 * command sends the body as written, so a leading `@` names no file.
 */
export function curlOf(base: string, request: ApiRequest, headers: Readonly<Record<string, string>> = {}): string {
    // A method that is not a plain word is quoted too, so a preset's method cannot run as a second command.
    const method = /^[A-Za-z]+$/.test(request.method) ? request.method : quoted(request.method)
    const parts = [`curl -X ${method}`, quoted(requestAddress(base, request))]
    for (const [name, value] of Object.entries(headers)) parts.push(`-H ${quoted(`${name}: ${value}`)}`)
    if (request.body !== undefined && request.body.trim() !== '' && request.method !== 'GET')
        parts.push(`--data-raw ${quoted(request.body)}`)
    return parts.join(' ')
}

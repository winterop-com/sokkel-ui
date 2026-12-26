/** A route kept in the location's hash, `#/tasks/today?state=open`: its path's parts and its params. */
export interface HashLocation {
    /** The path's parts: `#/tasks/today` is `['tasks', 'today']`, and `#/` or no hash is none. */
    path: string[]
    /** The params after the path's `?`, each by its name, decoded. */
    params: Record<string, string>
}

/** Params to write after a path: a value left out, or undefined, is not written. */
export type HashParams = Record<string, string | number | boolean | undefined>

/** A part of a path decoded. A part with a percent escape that cannot be read stays as written. */
function decoded(part: string): string {
    try {
        return decodeURIComponent(part)
    } catch {
        return part
    }
}

/** A hash read as a route; given no hash, the location's own, or none on a server. */
export function readHash(hash: string = typeof window === 'undefined' ? '' : window.location.hash): HashLocation {
    const [path = '', query = ''] = hash.replace(/^#\/?/, '').split('?', 2)
    return {
        path: path
            .split('/')
            .filter((part) => part !== '')
            .map(decoded),
        params: Object.fromEntries(new URLSearchParams(query)),
    }
}

/** The href of a route, such as `#/tasks/today?state=open`, for a link's `href`. A path is written with or without its leading `/`. */
export function hashHref(path: string, params: HashParams = {}): string {
    const written = Object.entries(params).filter((entry): entry is [string, string | number | boolean] => entry[1] !== undefined)
    const query = new URLSearchParams(written.map(([name, value]) => [name, String(value)])).toString()
    return `#/${path.replace(/^#?\/?/, '')}${query === '' ? '' : `?${query}`}`
}

/**
 * Goes to a route. With `replace` it takes the current entry's place in the history instead of
 * adding one, so Back skips it, and still says `hashchange`, as a new entry does.
 */
export function navigate(path: string, params?: HashParams, options: { replace?: boolean } = {}): void {
    const href = hashHref(path, params)
    if (options.replace !== true) {
        window.location.hash = href
        return
    }
    if (window.location.hash === href) return
    const old = window.location.href
    window.history.replaceState(window.history.state, '', href)
    window.dispatchEvent(new HashChangeEvent('hashchange', { oldURL: old, newURL: window.location.href }))
}

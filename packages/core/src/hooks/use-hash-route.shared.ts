/** A route in the hash of the location, `#/tasks/today?state=open`: the parts of its path and its params. */
export interface HashLocation {
    /** The parts of the path. `#/tasks/today` is `['tasks', 'today']`, and `#/` or no hash gives an empty list. */
    path: string[]
    /** The params after the `?` of the path, by name and decoded. */
    params: Record<string, string>
}

/** The params to write after a path. A param that is missing or undefined is not written. */
export type HashParams = Record<string, string | number | boolean | undefined>

/** A part of a path decoded. A part with a percent escape that cannot be read stays as written. */
function decoded(part: string): string {
    try {
        return decodeURIComponent(part)
    } catch {
        return part
    }
}

/** Reads a hash as a route. The default is the hash of the location. On a server, the route is empty. */
export function readHash(hash: string = typeof window === 'undefined' ? '' : window.location.hash): HashLocation {
    const route = hash.replace(/^#\/?/, '')
    // Only the first `?` starts the query. A later one is part of a value.
    const mark = route.indexOf('?')
    const [path, query] = mark < 0 ? [route, ''] : [route.slice(0, mark), route.slice(mark + 1)]
    return {
        path: path
            .split('/')
            .filter((part) => part !== '')
            .map(decoded),
        params: Object.fromEntries(new URLSearchParams(query)),
    }
}

/**
 * The href of a route, such as `#/tasks/today?state=open`, for the `href` of a link. The path can
 * start with `/` or not.
 */
export function hashHref(path: string, params: HashParams = {}): string {
    const written = Object.entries(params).filter((entry): entry is [string, string | number | boolean] => entry[1] !== undefined)
    const query = new URLSearchParams(written.map(([name, value]) => [name, String(value)])).toString()
    return `#/${path.replace(/^#?\/?/, '')}${query === '' ? '' : `?${query}`}`
}

/**
 * Goes to a route. With `replace`, the route replaces the current entry in the history and adds
 * none, so Back skips the old one. The page gets a `hashchange` event in both cases.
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

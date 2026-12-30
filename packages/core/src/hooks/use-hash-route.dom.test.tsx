// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeAll, describe, expect, it } from 'vitest'

import { hashHref, readHash, useHashRoute, type HashRoute } from './use-hash-route'

declare global {
    var IS_REACT_ACT_ENVIRONMENT: boolean | undefined
}

let root: Root | undefined
let host: HTMLElement | undefined
let route: HashRoute | undefined

beforeAll(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true
})

afterEach(() => {
    act(() => root?.unmount())
    host?.remove()
    root = undefined
    host = undefined
    route = undefined
    window.history.replaceState(null, '', '#')
})

function Probe() {
    route = useHashRoute()
    return null
}

function mount() {
    host = document.createElement('div')
    document.body.append(host)
    root = createRoot(host)
    act(() => root?.render(<Probe />))
}

describe('readHash', () => {
    it('reads the path and the params', () => {
        expect(readHash('#/tasks/today?state=open&n=2')).toEqual({ path: ['tasks', 'today'], params: { state: 'open', n: '2' } })
    })
    it('starts the query at the first `?` only', () => {
        expect(readHash('#/search?q=what?&state=open')).toEqual({ path: ['search'], params: { q: 'what?', state: 'open' } })
    })
    it('reads no hash, and #/, as no route', () => {
        expect(readHash('')).toEqual({ path: [], params: {} })
        expect(readHash('#/')).toEqual({ path: [], params: {} })
    })
    it('decodes the parts and the params', () => {
        expect(readHash('#/people/ada%20berg?q=a%26b')).toEqual({ path: ['people', 'ada berg'], params: { q: 'a&b' } })
    })
    it('keeps a part with a percent sign that is not an escape as written', () => {
        expect(readHash('#/reports/100%')).toEqual({ path: ['reports', '100%'], params: {} })
        expect(readHash('#/a%20b/%E0%A4%A')).toEqual({ path: ['a b', '%E0%A4%A'], params: {} })
    })
})

describe('hashHref', () => {
    it('writes a path with or without its leading slash', () => {
        expect(hashHref('/tasks/today')).toBe('#/tasks/today')
        expect(hashHref('tasks')).toBe('#/tasks')
        expect(hashHref('')).toBe('#/')
    })
    it('writes the params given, leaving out an undefined one', () => {
        expect(hashHref('/tasks', { state: 'open', page: 2, all: true, gone: undefined })).toBe('#/tasks?state=open&page=2&all=true')
    })
})

describe('useHashRoute', () => {
    it('follows the hash as it changes', () => {
        mount()
        expect(route?.path).toEqual([])
        act(() => {
            window.location.hash = '#/tasks/today?state=open'
            window.dispatchEvent(new HashChangeEvent('hashchange'))
        })
        expect(route?.path).toEqual(['tasks', 'today'])
        expect(route?.params).toEqual({ state: 'open' })
        expect(route?.href('/tasks')).toBe('#/tasks')
    })
    it('draws a hash with a percent sign that is not an escape', () => {
        mount()
        act(() => route?.navigate('/reports/100%'))
        act(() => window.dispatchEvent(new HashChangeEvent('hashchange')))
        expect(route?.path).toEqual(['reports', '100%'])
    })
    it('takes the entry with replace, and still says the change', () => {
        mount()
        const length = window.history.length
        act(() => route?.navigate('/runs', { tab: 'logs' }, { replace: true }))
        expect(window.history.length).toBe(length)
        expect(route?.path).toEqual(['runs'])
        expect(route?.params).toEqual({ tab: 'logs' })
    })
})

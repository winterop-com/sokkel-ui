import { existsSync } from 'node:fs'

import { describe, expect, test } from 'vitest'

import { mapsVite } from './vite'

type Resolved = { id: string; external: boolean } | null
type ResolveId = (id: string, importer?: string) => Resolved

/** The resolver the plugin gives the dev server's dependency prebundling. */
function prebundleResolver(): ResolveId {
    const config = mapsVite().config as unknown as () => {
        optimizeDeps: { rolldownOptions: { plugins: { resolveId: ResolveId }[] } }
    }
    return config().optimizeDeps.rolldownOptions.plugins[0].resolveId
}

describe('mapsVite', () => {
    const WORKER = 'maplibre-gl/dist/maplibre-gl-worker.mjs'

    test('leaves the worker import to the dev server as a file of the maps package', () => {
        // Under isolated installs maplibre-gl is the maps package's alone, so a bare name left for
        // the dev server would be looked up from the app's root and not found there.
        const resolved = prebundleResolver()(`${WORKER}?worker&url`)
        expect(resolved?.external).toBe(true)
        expect(resolved?.id).toMatch(/^\/@fs\/.*\/maplibre-gl\/dist\/maplibre-gl-worker\.mjs\?worker&url$/)
        const path = resolved!.id.slice('/@fs'.length).replace(/\?.*$/, '')
        expect(existsSync(/^\/[A-Za-z]:\//.test(path) ? path.slice(1) : path)).toBe(true)
    })

    test('resolves nothing else', () => {
        const resolve = prebundleResolver()
        expect(resolve('maplibre-gl')).toBeNull()
        expect(resolve(WORKER)).toBeNull()
        expect(resolve('react?worker&url')).toBeNull()
    })
})

/**
 * What an app that draws maps adds to its Vite config, so the dev server serves the maps package.
 * The build needs nothing from it.
 */
import { createRequire } from 'node:module'

import type { Plugin } from 'vite'

/** maplibre's worker as the maps package imports it, with Vite's `?worker&url` query. */
const WORKER_IMPORT = /^(maplibre-gl\/[^?]*)(\?(?:worker|url)\b.*)$/

/**
 * The worker as a file of the maps package, in the dev server's `/@fs/` form: under isolated
 * installs maplibre-gl is only the maps package's dependency, so the bare name is not found from
 * the app's root.
 */
function packageFile(id: string): string | null {
    const match = WORKER_IMPORT.exec(id)
    if (!match) return null
    const path = createRequire(import.meta.url)
        .resolve(match[1])
        .replaceAll('\\', '/')
    return `/@fs/${path.replace(/^\/+/, '')}${match[2]}`
}

/**
 * A Vite plugin for an app that draws maps: it leaves the maps package's `?worker&url` import of
 * maplibre's worker to the dev server, which the dev server's dependency prebundling cannot load.
 * Add it beside the app's other plugins: `plugins: [react(), tailwindcss(), mapsVite()]`.
 */
export function mapsVite(): Plugin {
    return {
        name: 'sokkel-ui-maps',
        config: () => ({
            optimizeDeps: {
                rolldownOptions: {
                    plugins: [
                        {
                            name: 'sokkel-ui-maps:worker-import',
                            resolveId: (id: string) => {
                                const file = packageFile(id)
                                return file ? { id: file, external: true } : null
                            },
                        },
                    ],
                },
            },
        }),
    }
}

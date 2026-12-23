import { fileURLToPath } from 'node:url'

import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const packages = fileURLToPath(new URL('./packages', import.meta.url))

/**
 * Each package's modules by the names an app imports them by, read from their sources, so Storybook
 * runs the code as written without a build (the tests resolve the same names from tsconfig.json's
 * `paths`). The same names as each package's `exports` gives them; a private module resolves here
 * too, and `src/rules.test.ts` fails an import of one.
 */
export const alias = [
    { find: /^@winterop-com\/sokkel-ui\/primitives\/(.+)$/, replacement: `${packages}/core/src/components/ui/$1` },
    { find: /^@winterop-com\/sokkel-ui\/hooks\/(.+)$/, replacement: `${packages}/core/src/hooks/$1` },
    { find: /^@winterop-com\/sokkel-ui\/lib\/(.+)$/, replacement: `${packages}/core/src/lib/$1` },
    { find: /^@winterop-com\/sokkel-ui\/vite$/, replacement: `${packages}/core/src/lib/vite` },
    { find: /^@winterop-com\/sokkel-ui\/([^.]+(?:\.shared)?)$/, replacement: `${packages}/core/src/components/$1` },
    { find: /^@winterop-com\/sokkel-ui-([a-z0-9]+)\/([^.]+(?:\.shared)?)$/, replacement: `${packages}/$1/src/$2` },
    { find: '@', replacement: `${packages}/core/src` },
]

export default defineConfig({
    plugins: [react(), tailwindcss()],
    resolve: { alias },
})

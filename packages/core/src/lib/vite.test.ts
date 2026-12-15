import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

import tailwindcss from '@tailwindcss/vite'
import { createServer } from 'vite'
import { afterEach, describe, expect, it } from 'vitest'

import { importedModules, leanStylesheet, sokkelStyles } from './vite'

describe('leanStylesheet', () => {
    it("puts styles-base.css and the lists in the core's styles.css place and takes the add-ons' out", () => {
        const css = [
            "@import '@winterop-com/sokkel-ui/styles.css';",
            "@import '@winterop-com/sokkel-ui-charts/styles.css';",
            "@import '@winterop-com/sokkel-ui/themes/paper.css';",
            '',
        ].join('\n')
        expect(leanStylesheet(css, ['@winterop-com/sokkel-ui/sources/Rail.css'])).toBe(
            [
                "@import '@winterop-com/sokkel-ui/styles-base.css';",
                "@import '@winterop-com/sokkel-ui/sources/Rail.css';",
                "@import '@winterop-com/sokkel-ui/themes/paper.css';",
                '',
            ].join('\n'),
        )
    })

    it("leaves a stylesheet without the core's styles.css as it is", () => {
        expect(
            leanStylesheet("@import '@winterop-com/sokkel-ui/tokens.css';\n@import '@winterop-com/sokkel-ui-charts/styles.css';\n", []),
        ).toBe(undefined)
    })
})

describe('importedModules', () => {
    let root = ''
    const write = (path: string, text: string) => {
        mkdirSync(dirname(join(root, path)), { recursive: true })
        writeFileSync(join(root, path), text)
    }
    afterEach(() => rmSync(root, { recursive: true, force: true }))

    it('reads the app, the files its relative imports reach and the packages it imports that use the library', () => {
        root = mkdtempSync(join(tmpdir(), 'sokkel-styles-'))
        write(
            'app/src/main.tsx',
            "import '@winterop-com/sokkel-ui/styles.css'\nimport './app.css'\nimport { App } from '../../shared/app'\nimport 'kit'\nimport 'other'\n",
        )
        write(
            'shared/app.tsx',
            "import { Rail } from '@winterop-com/sokkel-ui/Rail'\nexport { Chart } from '@winterop-com/sokkel-ui-charts/Chart'\n",
        )
        write('app/node_modules/kit/package.json', JSON.stringify({ dependencies: { '@winterop-com/sokkel-ui': '1' } }))
        write('app/node_modules/kit/dist/index.js', "import { TopBar } from '@winterop-com/sokkel-ui/TopBar'\n")
        write('app/node_modules/other/package.json', JSON.stringify({ dependencies: {} }))
        write('app/node_modules/other/index.js', "import { Shell } from '@winterop-com/sokkel-ui/Shell'\n")
        // A workspace around the app, which a relative import must never be taken for.
        write('package.json', JSON.stringify({ devDependencies: { '@winterop-com/sokkel-ui': '1' } }))
        write('elsewhere/page.tsx', "import { Dock } from '@winterop-com/sokkel-ui/Dock'\n")
        write('app/dist/assets/index.js', "import { Dock } from '@winterop-com/sokkel-ui/Dock'\n")
        expect(importedModules([join(root, 'app')])).toEqual([
            '@winterop-com/sokkel-ui-charts/Chart',
            '@winterop-com/sokkel-ui/Rail',
            '@winterop-com/sokkel-ui/TopBar',
        ])
    })
})

describe('sokkelStyles in the dev server', () => {
    let root = ''
    const write = (path: string, text: string) => {
        mkdirSync(dirname(join(root, path)), { recursive: true })
        writeFileSync(join(root, path), text)
    }
    afterEach(() => rmSync(root, { recursive: true, force: true }))

    it('takes in the styles of a module that a file added while it runs is the first to import', async () => {
        root = realpathSync(mkdtempSync(join(tmpdir(), 'sokkel-styles-')))
        const library = 'node_modules/@winterop-com/sokkel-ui'
        write(
            `${library}/package.json`,
            JSON.stringify({
                name: '@winterop-com/sokkel-ui',
                exports: { './styles.css': './styles.css', './styles-base.css': './styles-base.css', './sources/*.css': './sources/*.css' },
            }),
        )
        write(`${library}/styles.css`, '')
        write(`${library}/styles-base.css`, '')
        write(`${library}/sources/Rail.css`, '.rail { color: red }\n')
        write(`${library}/sources/TopBar.css`, '.top-bar { color: red }\n')
        write('src/app.css', "@import '@winterop-com/sokkel-ui/styles.css';\n")
        write('src/main.ts', "import './app.css'\nimport { Rail } from '@winterop-com/sokkel-ui/Rail'\n")
        const server = await createServer({ root, configFile: false, logLevel: 'silent', plugins: [sokkelStyles()], server: { port: 0 } })
        try {
            await server.listen()
            const stylesheet = async () => (await server.transformRequest('/src/app.css'))?.code ?? ''
            expect(await stylesheet()).toContain('.rail')
            expect(await stylesheet()).not.toContain('.top-bar')
            write('src/figures.ts', "import { TopBar } from '@winterop-com/sokkel-ui/TopBar'\n")
            await expect.poll(stylesheet, { timeout: 4000, interval: 100 }).toContain('.top-bar')
        } finally {
            await server.close()
        }
    })

    it('draws a part an existing file starts to import, through Tailwind, once the page loads again', async () => {
        root = realpathSync(mkdtempSync(join(tmpdir(), 'sokkel-styles-')))
        const library = 'node_modules/@winterop-com/sokkel-ui'
        write(
            `${library}/package.json`,
            JSON.stringify({
                name: '@winterop-com/sokkel-ui',
                exports: { './styles.css': './styles.css', './styles-base.css': './styles-base.css', './sources/*.css': './sources/*.css' },
            }),
        )
        write(`${library}/styles.css`, '')
        // Tailwind's utilities, drawn only for the candidates the lists name.
        write(`${library}/styles-base.css`, '@tailwind utilities source(none);\n')
        write(`${library}/sources/Rail.css`, '@source inline("italic");\n')
        write(`${library}/sources/BarList.css`, '@source inline("underline");\n')
        write('src/app.css', "@import '@winterop-com/sokkel-ui/styles.css';\n")
        write('src/main.ts', "import './app.css'\nimport { Rail } from '@winterop-com/sokkel-ui/Rail'\n")
        const server = await createServer({
            root,
            configFile: false,
            logLevel: 'silent',
            plugins: [sokkelStyles(), tailwindcss()],
            server: { port: 0 },
        })
        try {
            await server.listen()
            // The page loading again: the stylesheet as the dev server sends it now.
            const stylesheet = async () => (await server.transformRequest('/src/app.css'))?.code ?? ''
            expect(await stylesheet()).toContain('font-style: italic')
            expect(await stylesheet()).not.toContain('text-decoration-line: underline')
            write(
                'src/main.ts',
                "import './app.css'\nimport { Rail } from '@winterop-com/sokkel-ui/Rail'\nimport { BarList } from '@winterop-com/sokkel-ui/BarList'\n",
            )
            await expect.poll(stylesheet, { timeout: 4000, interval: 100 }).toContain('text-decoration-line: underline')
        } finally {
            await server.close()
        }
    })
})

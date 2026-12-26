import { expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { LEFT_OUT, PARTS } from './design-system/parts'

/** The core's modules in `docs/components.md`: the first name and the file of each. */
function rows(): { name: string; module: string }[] {
    const doc = readFileSync(join(import.meta.dirname, '../docs/components.md'), 'utf8')
    const section = doc.split('\n## @winterop-com/sokkel-ui\n')[1].split('\n## ')[0]
    return [...section.matchAll(/^\| \*{0,2}([A-Za-z]+).*? \| `@winterop-com\/sokkel-ui\/([^`]+)` \|/gm)].map(([, name, path]) => ({
        name,
        module: path.replace(/^primitives\//, 'ui/'),
    }))
}

it('each component of the core has a card in the design system, or a reason for none', () => {
    const carded = new Set(PARTS.map((part) => part.module))
    const all = rows()
    expect(all.length).toBeGreaterThan(100)
    expect(all.filter(({ name, module }) => !carded.has(module) && !(name in LEFT_OUT))).toEqual([])
    const modules = new Set(all.map(({ module }) => module))
    expect(PARTS.filter((part) => !modules.has(part.module)).map((part) => part.name)).toEqual([])
})

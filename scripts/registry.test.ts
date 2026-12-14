import { describe, expect, it } from 'vitest'

import type { Entry } from './components-index'
import { build, exportedHooks, itemName, REGISTRY_SCHEMA, toItem } from './registry'

const TABLE: Entry = {
    pkg: '@winterop-com/sokkel-ui',
    area: 'Data display',
    module: 'core:components/DataTable',
    path: '@winterop-com/sokkel-ui/DataTable',
    names: ['DataTable', 'DataTableGroup'],
    description: 'A table for rows of any number.',
    story: 'https://winterop-com.github.io/sokkel-ui/?path=/story/patterns-data-table--short-list',
}
const BUTTON: Entry = {
    pkg: '@winterop-com/sokkel-ui',
    area: 'Primitives: Actions',
    module: 'core:components/ui/button',
    path: '@winterop-com/sokkel-ui/primitives/button',
    names: ['Button'],
    description: '',
}
const CHART: Entry = {
    pkg: '@winterop-com/sokkel-ui-charts',
    area: 'Charts',
    module: 'charts:Chart',
    path: '@winterop-com/sokkel-ui-charts/Chart',
    names: ['Chart'],
    description: 'A chart drawn from rows.',
}
const COPY = {
    pkg: '@winterop-com/sokkel-ui',
    module: 'core:hooks/use-copy',
    path: '@winterop-com/sokkel-ui/hooks/use-copy',
    names: ['useCopy'],
    description: 'Copies text to the clipboard.',
}

describe('itemName', () => {
    it('names a module by its import path in kebab case', () => {
        expect(itemName('@winterop-com/sokkel-ui/DataTable')).toBe('data-table')
        expect(itemName('@winterop-com/sokkel-ui/primitives/button-group')).toBe('primitives-button-group')
        expect(itemName('@winterop-com/sokkel-ui/hooks/use-copy')).toBe('use-copy')
        expect(itemName('@winterop-com/sokkel-ui/dashboard/StatPanel')).toBe('dashboard-stat-panel')
    })

    it('drops a folder or an add-on the next part starts with', () => {
        expect(itemName('@winterop-com/sokkel-ui-charts/Chart')).toBe('chart')
        expect(itemName('@winterop-com/sokkel-ui-maps/MapView')).toBe('map-view')
        expect(itemName('@winterop-com/sokkel-ui-maps/PointLayer')).toBe('maps-point-layer')
        expect(itemName('@winterop-com/sokkel-ui-media/MediaBar')).toBe('media-bar')
        expect(itemName('@winterop-com/sokkel-ui/board/BoardCard')).toBe('board-card')
        expect(itemName('@winterop-com/sokkel-ui-charts/dashboard/BarPanel')).toBe('charts-dashboard-bar-panel')
    })
})

describe('exportedHooks', () => {
    it('finds the exported hooks with their doc comments, in source order', () => {
        const source = `/** Copies text. */
export function useCopy() {}

function useHidden() {}

export const useLater = () => {}
export function helper() {}
`
        expect(exportedHooks(source)).toEqual([{ name: 'useCopy', doc: '/** Copies text. */' }, { name: 'useLater' }])
    })
})

describe('toItem', () => {
    it('points at the package and the import path, and carries no files', () => {
        const item = toItem(TABLE, 'registry:component', '1.2.3')
        expect(item).toMatchObject({
            name: 'data-table',
            type: 'registry:component',
            title: 'DataTable',
            description: 'A table for rows of any number.',
            dependencies: ['@winterop-com/sokkel-ui@1.2.3'],
            categories: ['Data display'],
            meta: {
                package: '@winterop-com/sokkel-ui',
                import: '@winterop-com/sokkel-ui/DataTable',
                exports: ['DataTable', 'DataTableGroup'],
                story: TABLE.story,
            },
        })
        expect(item.docs).toContain("import { DataTable, DataTableGroup } from '@winterop-com/sokkel-ui/DataTable'")
        expect(item).not.toHaveProperty('files')
    })

    it('names the core beside an add-on, and says what an undocumented part is', () => {
        expect(toItem(CHART, 'registry:component', '1.2.3').dependencies).toEqual([
            '@winterop-com/sokkel-ui@1.2.3',
            '@winterop-com/sokkel-ui-charts@1.2.3',
        ])
        expect(toItem(BUTTON, 'registry:ui', '1.2.3').description).toBe('Button, from `@winterop-com/sokkel-ui/primitives/button`.')
    })
})

describe('build', () => {
    it('makes a shadcn registry of primitives, components and hooks, sorted by name', () => {
        const registry = build([TABLE, BUTTON, CHART], [COPY], '1.2.3')
        expect(registry.$schema).toBe(REGISTRY_SCHEMA)
        expect(registry.name).toBe('sokkel-ui')
        expect(registry.items.map((item) => [item.name, item.type])).toEqual([
            ['chart', 'registry:component'],
            ['data-table', 'registry:component'],
            ['primitives-button', 'registry:ui'],
            ['use-copy', 'registry:hook'],
        ])
    })

    it('fails two modules that would share a name', () => {
        expect(() => build([TABLE, { ...TABLE, path: '@winterop-com/sokkel-ui/Data-Table' }], [], '1.2.3')).toThrow(/data-table/)
    })
})

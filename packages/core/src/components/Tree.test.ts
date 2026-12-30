import { describe, expect, test } from 'vitest'

import {
    canMoveTo,
    dropPart,
    isBranch,
    labelTail,
    tailStarts,
    moveTreeNode,
    staleLoads,
    tabStop,
    treeAncestors,
    treeHolding,
    treeKeyTarget,
    treeLevel,
    treeMatches,
    treePlace,
    treeTarget,
    visibleRows,
    type TreeLoad,
    type TreeNode,
} from './Tree'

const NODES: TreeNode[] = [
    {
        id: 'larkspur',
        label: 'Larkspur',
        children: [
            { id: 'exports', label: 'Exports folder', children: [{ id: 'orders', label: 'Orders file' }] },
            { id: 'imports', label: 'Imports folder' },
        ],
    },
    { id: 'harbor', label: 'Harbor', children: [{ id: 'reports', label: 'Reports folder' }] },
]

describe('a tree', () => {
    test('finds the levels above a node, to open the tree down to it', () => {
        expect(treeAncestors(NODES, 'orders')).toEqual(['larkspur', 'exports'])
        expect(treeAncestors(NODES, 'harbor')).toEqual([])
        expect(treeAncestors(NODES, 'missing')).toBeNull()
    })

    test('shows the top level until a node is opened', () => {
        expect(visibleRows(NODES, new Set(), null).map((row) => row.node.id)).toEqual(['larkspur', 'harbor'])
        expect(visibleRows(NODES, new Set(['larkspur']), null).map((row) => row.node.id)).toEqual([
            'larkspur',
            'exports',
            'imports',
            'harbor',
        ])
    })

    test('keeps each match with its ancestors while searching, whatever is open', () => {
        const matches = treeMatches(NODES, 'file')
        expect([...matches].sort()).toEqual(['exports', 'larkspur', 'orders'])
        expect(visibleRows(NODES, new Set(), matches).map((row) => [row.node.id, row.level])).toEqual([
            ['larkspur', 1],
            ['exports', 2],
            ['orders', 3],
        ])
    })

    test('matches without regard to case and keeps a matching parent', () => {
        expect([...treeMatches(NODES, 'HARBOR')]).toEqual(['harbor'])
    })

    test('shows a loading row under an open lazy node, then its children once loaded', () => {
        const lazy: TreeNode[] = [{ id: 'harbor', label: 'Harbor', hasChildren: true }]
        expect(visibleRows(lazy, new Set(['harbor']), null).map((row) => [row.node.id, row.level, row.status])).toEqual([
            ['harbor', 1, undefined],
            ['harbor', 2, 'loading'],
        ])
        const failed = new Map<string, TreeLoad>([['harbor', { state: 'failed' }]])
        expect(visibleRows(lazy, new Set(['harbor']), null, failed)[1].status).toBe('failed')
        const done = new Map<string, TreeLoad>([['harbor', { state: 'done', children: [{ id: 'reports', label: 'Reports' }] }]])
        expect(visibleRows(lazy, new Set(['harbor']), null, done).map((row) => row.node.id)).toEqual(['harbor', 'reports'])
    })

    test('counts a node given a list of children as a branch, an empty list too, and one with neither as a leaf', () => {
        expect(isBranch({ id: 'juniper', label: 'Juniper', children: [] })).toBe(true)
        expect(isBranch({ id: 'readme', label: 'Readme' })).toBe(false)
        const lazy: TreeNode = { id: 'juniper', label: 'Juniper', hasChildren: true }
        expect(isBranch(lazy)).toBe(true)
        expect(isBranch(lazy, new Map([['juniper', { state: 'done', children: [] }]]))).toBe(true)
    })

    test('shows an empty row under an open branch with nothing in it, and none while searching', () => {
        const nodes: TreeNode[] = [{ id: 'juniper', label: 'Juniper', children: [] }]
        expect(visibleRows(nodes, new Set(['juniper']), null).map((row) => [row.node.id, row.level, row.status])).toEqual([
            ['juniper', 1, undefined],
            ['juniper', 2, 'empty'],
        ])
        expect(visibleRows(nodes, new Set(), null)).toHaveLength(1)
        expect(visibleRows(nodes, new Set(['juniper']), new Set(['juniper']))).toHaveLength(1)
        const lazy: TreeNode[] = [{ id: 'juniper', label: 'Juniper', hasChildren: true }]
        const done = new Map<string, TreeLoad>([['juniper', { state: 'done', children: [] }]])
        expect(visibleRows(lazy, new Set(['juniper']), null, done)[1].status).toBe('empty')
    })

    test('marks the ancestors of a choice among loaded children', () => {
        const lazy: TreeNode[] = [{ id: 'harbor', label: 'Harbor', hasChildren: true }]
        const done = new Map<string, TreeLoad>([['harbor', { state: 'done', children: [{ id: 'reports', label: 'Reports' }] }]])
        expect([...treeHolding(lazy, new Set(['reports']), done)]).toEqual(['harbor'])
    })
})

describe('moving a node', () => {
    test('finds its level and its place in it', () => {
        expect(treeLevel(NODES, null)?.map((node) => node.id)).toEqual(['larkspur', 'harbor'])
        expect(treeLevel(NODES, 'larkspur')?.map((node) => node.id)).toEqual(['exports', 'imports'])
        expect(treeLevel(NODES, 'imports')).toEqual([])
        expect(treeLevel([{ id: 'lazy', label: 'Lazy', hasChildren: true }], 'lazy')).toBeUndefined()
        expect(treePlace(NODES, 'imports')).toEqual({ parent: 'larkspur', index: 1 })
        expect(treePlace(NODES, 'harbor')).toEqual({ parent: null, index: 1 })
        expect(treePlace(NODES, 'missing')).toBeNull()
    })

    test('splits a branch row into before, inside and after, and a leaf at its middle', () => {
        expect(dropPart(2, 0, 32, true)).toBe('before')
        expect(dropPart(16, 0, 32, true)).toBe('inside')
        expect(dropPart(30, 0, 32, true)).toBe('after')
        expect(dropPart(10, 0, 32, false)).toBe('before')
        expect(dropPart(20, 0, 32, false)).toBe('after')
    })

    test("lands inside a branch at its end, or beside a row in the row's level, counted without itself", () => {
        const harbor = { node: NODES[1], parent: null }
        const imports = { node: { id: 'imports', label: 'Imports folder' }, parent: 'larkspur' }
        expect(treeTarget(NODES, 'orders', harbor, 'inside')).toEqual({ into: 'harbor', index: 1 })
        expect(treeTarget(NODES, 'orders', harbor, 'before')).toEqual({ into: null, index: 1 })
        expect(treeTarget(NODES, 'larkspur', harbor, 'after')).toEqual({ into: null, index: 1 })
        expect(treeTarget(NODES, 'exports', imports, 'after')).toEqual({ into: 'larkspur', index: 1 })
        expect(treeTarget(NODES, null, imports, 'before')).toEqual({ into: 'larkspur', index: 1 })
    })

    test('reorders within a level and moves between branches', () => {
        expect(canMoveTo(NODES, 'exports', { into: 'larkspur', index: 1 })).toBe(true)
        expect(canMoveTo(NODES, 'orders', { into: 'harbor', index: 0 })).toBe(true)
        expect(canMoveTo(NODES, 'orders', { into: null, index: 2 })).toBe(true)
    })

    test('never into itself, below itself, or where it already is', () => {
        expect(canMoveTo(NODES, 'larkspur', { into: 'larkspur', index: 0 })).toBe(false)
        expect(canMoveTo(NODES, 'larkspur', { into: 'exports', index: 0 })).toBe(false)
        expect(canMoveTo(NODES, 'exports', { into: 'larkspur', index: 0 })).toBe(false)
        expect(canMoveTo(NODES, 'harbor', { into: null, index: 1 })).toBe(false)
        expect(canMoveTo(NODES, 'missing', { into: null, index: 0 })).toBe(false)
    })

    test('moves by a key: up and down its level, into the branch above, and out beside its parent', () => {
        expect(treeKeyTarget(NODES, 'imports', 'up')).toEqual({ into: 'larkspur', index: 0 })
        expect(treeKeyTarget(NODES, 'imports', 'down')).toBeUndefined()
        expect(treeKeyTarget(NODES, 'exports', 'up')).toBeUndefined()
        expect(treeKeyTarget(NODES, 'imports', 'in')).toEqual({ into: 'exports', index: 1 })
        expect(treeKeyTarget(NODES, 'exports', 'in')).toBeUndefined()
        expect(treeKeyTarget(NODES, 'orders', 'out')).toEqual({ into: 'larkspur', index: 1 })
        expect(treeKeyTarget(NODES, 'larkspur', 'out')).toBeUndefined()
    })

    describe('in an order the app keeps', () => {
        // Folders before files in every level, as a file tree keeps them.
        const VAULT: TreeNode[] = [
            {
                id: 'harbor',
                label: 'Harbor',
                children: [
                    { id: 'drafts', label: 'Drafts', children: [{ id: 'old', label: 'Old file' }] },
                    { id: 'plan', label: 'Plan file' },
                    { id: 'notes', label: 'Notes file' },
                ],
            },
            { id: 'juniper', label: 'Juniper', children: [] },
            { id: 'readme', label: 'Readme file' },
        ]
        const banded = { band: (node: TreeNode) => (node.children === undefined ? 'file' : 'folder') }
        const sorted = { ...banded, sorted: true }
        const row = (id: string, parent: string | null) => ({ node: { id, label: id }, parent })

        test('counts a place among the rows of its band', () => {
            expect(treeTarget(VAULT, 'readme', row('notes', 'harbor'), 'after', undefined, banded)).toEqual({ into: 'harbor', index: 2 })
            expect(treeTarget(VAULT, 'readme', row('plan', 'harbor'), 'before', undefined, banded)).toEqual({ into: 'harbor', index: 0 })
            expect(treeTarget(VAULT, 'readme', row('harbor', null), 'inside', undefined, banded)).toEqual({ into: 'harbor', index: 2 })
            expect(treeTarget(VAULT, 'notes', row('plan', 'harbor'), 'before', undefined, banded)).toEqual({ into: 'harbor', index: 0 })
        })

        test('takes a row inside a branch with nothing in it yet', () => {
            expect(dropPart(16, 0, 32, isBranch(VAULT[1]))).toBe('inside')
            expect(treeTarget(VAULT, 'readme', row('juniper', null), 'inside')).toEqual({ into: 'juniper', index: 0 })
            expect(treeTarget(VAULT, 'readme', row('juniper', null), 'inside', undefined, banded)).toEqual({ into: 'juniper', index: 0 })
        })

        test('never offers a place beside a row of another band', () => {
            expect(treeTarget(VAULT, 'readme', row('drafts', 'harbor'), 'after', undefined, banded)).toBeUndefined()
            expect(treeTarget(VAULT, 'juniper', row('readme', null), 'before', undefined, banded)).toBeUndefined()
        })

        test('in a sorted tree, goes only into a branch, never beside a row or back where it is', () => {
            expect(treeTarget(VAULT, 'readme', row('plan', 'harbor'), 'before', undefined, sorted)).toBeUndefined()
            expect(treeTarget(VAULT, 'readme', row('harbor', null), 'inside', undefined, sorted)).toEqual({ into: 'harbor', index: 2 })
            expect(canMoveTo(VAULT, 'plan', { into: 'harbor', index: 2 }, undefined, sorted)).toBe(false)
            expect(canMoveTo(VAULT, 'plan', { into: null, index: 1 }, undefined, sorted)).toBe(true)
        })

        test('knows where a node already is among its band', () => {
            expect(canMoveTo(VAULT, 'plan', { into: 'harbor', index: 0 }, undefined, banded)).toBe(false)
            expect(canMoveTo(VAULT, 'plan', { into: 'harbor', index: 1 }, undefined, banded)).toBe(true)
        })

        test('moves by a key among its band', () => {
            expect(treeKeyTarget(VAULT, 'plan', 'up', undefined, banded)).toBeUndefined()
            expect(treeKeyTarget(VAULT, 'plan', 'down', undefined, banded)).toEqual({ into: 'harbor', index: 1 })
            expect(treeKeyTarget(VAULT, 'plan', 'in', undefined, banded)).toEqual({ into: 'drafts', index: 1 })
            expect(treeKeyTarget(VAULT, 'plan', 'out', undefined, banded)).toEqual({ into: null, index: 0 })
            expect(treeKeyTarget(VAULT, 'drafts', 'out', undefined, banded)).toEqual({ into: null, index: 1 })
            expect(treeKeyTarget(VAULT, 'plan', 'down', undefined, sorted)).toBeUndefined()
            expect(treeKeyTarget(VAULT, 'plan', 'out', undefined, sorted)).toEqual({ into: null, index: 1 })
        })
    })

    test('applies a move to a tree held whole, without touching the tree given', () => {
        const ids = (nodes: readonly TreeNode[]): unknown[] =>
            nodes.map((node) => (node.children === undefined ? node.id : [node.id, ids(node.children)]))
        expect(ids(moveTreeNode(NODES, 'imports', { into: 'larkspur', index: 0 }))).toEqual([
            ['larkspur', ['imports', ['exports', ['orders']]]],
            ['harbor', ['reports']],
        ])
        expect(ids(moveTreeNode(NODES, 'orders', { into: 'harbor', index: 1 }))).toEqual([
            ['larkspur', [['exports', []], 'imports']],
            ['harbor', ['reports', 'orders']],
        ])
        expect(ids(moveTreeNode(NODES, 'reports', { into: 'imports', index: 0 }))).toEqual([
            [
                'larkspur',
                [
                    ['exports', ['orders']],
                    ['imports', ['reports']],
                ],
            ],
            ['harbor', []],
        ])
        expect(ids(moveTreeNode(NODES, 'harbor', { into: null, index: 0 }))[0]).toEqual(['harbor', ['reports']])
        expect(ids(NODES)[1]).toEqual(['harbor', ['reports']])
    })

    test('changes nothing for a target that is not in the tree, or is in the moved node', () => {
        expect(moveTreeNode(NODES, 'reports', { into: 'juniper', index: 0 })).toEqual(NODES)
        expect(moveTreeNode(NODES, 'larkspur', { into: 'exports', index: 0 })).toEqual(NODES)
        expect(moveTreeNode(NODES, 'larkspur', { into: 'larkspur', index: 0 })).toEqual(NODES)
    })
})

describe('a long tree’s tab stop', () => {
    const rows = visibleRows(NODES, new Set(['larkspur', 'exports']), null)

    test('stays on the current row while it is drawn', () => {
        expect(tabStop(rows.slice(1, 4), rows[2])?.node.id).toBe('orders')
    })

    test('moves to the first row drawn once the current one is scrolled out, so Tab still reaches the tree', () => {
        expect(tabStop(rows.slice(2, 4), rows[0])?.node.id).toBe('orders')
        expect(tabStop(rows.slice(2, 4), undefined)?.node.id).toBe('orders')
        expect(tabStop([], rows[0])).toBeUndefined()
    })
})

describe('children loaded at a version since moved on', () => {
    const lazy: TreeNode[] = [
        { id: 'juniper', label: 'Juniper', hasChildren: true },
        { id: 'larkspur', label: 'Larkspur', hasChildren: true },
    ]
    const loads = new Map<string, TreeLoad>([
        ['juniper', { state: 'done', children: [{ id: 'fetch', label: 'fetch' }], version: 2 }],
        ['larkspur', { state: 'failed', version: 1 }],
    ])

    test('drops the loads of nodes whose version moved on, and keeps the rest', () => {
        const rows = visibleRows(lazy, new Set(['juniper']), null, loads)
        expect(staleLoads(rows, loads, () => 2)).toEqual(['larkspur'])
        expect(staleLoads(rows, loads, (node) => (node.id === 'juniper' ? 3 : 1))).toEqual(['juniper'])
        expect(staleLoads(rows, loads, (node) => (node.id === 'juniper' ? 2 : 1))).toEqual([])
    })

    test('leaves a load still on its way', () => {
        const waiting = new Map<string, TreeLoad>([['juniper', { state: 'loading' }]])
        expect(staleLoads(visibleRows(lazy, new Set(), null, waiting), waiting, () => 9)).toEqual([])
    })
})

describe('labelTail', () => {
    test('keeps the part from the last separator when it is short', () => {
        const label = 'Harbor survey of the northern coast, Norway, west approaches: Sheet 170'
        expect(label.slice(labelTail(label))).toBe(': Sheet 170')
        expect('Meeting notes - 2026-11-22'.slice(labelTail('Meeting notes - 2026-11-22'))).toBe(' - 2026-11-22')
    })

    test('keeps the last words, never splitting one, when no separator leaves a short end', () => {
        for (const [label, tail] of [
            ['an unbroken label with no separator in it at all', ' in it at all'],
            ['The import that came in from the cold', ' from the cold'],
            ['The nightly export on the harbor', ' on the harbor'],
        ])
            expect(label.slice(labelTail(label))).toBe(tail)
    })

    test('keeps the end of a long last word by its characters', () => {
        const label = 'An export named nightly-export-of-the-harbor-inventory'
        expect(label.slice(labelTail(label))).toBe('or-inventory')
    })

    test("keeps a short label's last word, and one word whole", () => {
        expect(labelTail('Sync inventory')).toBe(4)
        expect(labelTail('The Sandpiper')).toBe(3)
        expect(labelTail('Bergen')).toBe(0)
        expect(labelTail('Oslo: 1')).toBe(4)
    })
})

describe('tailStarts', () => {
    test('offers the split, then each word after it, so a narrow row keeps the last word or two', () => {
        const label = 'Claude code hooks and automation in depth'
        expect(tailStarts(label, labelTail(label)).map((at) => label.slice(at))).toEqual([' automation in depth', ' in depth', ' depth'])
    })

    test("never starts a tail inside a word, and gives a one-word tail's split alone", () => {
        expect(tailStarts('Sync inventory', labelTail('Sync inventory')).map((at) => 'Sync inventory'.slice(at))).toEqual([' inventory'])
    })
})

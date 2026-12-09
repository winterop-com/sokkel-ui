import { describe, expect, it } from 'vitest'

import { dockLayout, dockLayoutReduce, dockPlace, isDockLayout, parseDockLayout } from './DockLayout.shared'

const IDS = ['chat', 'hierarchy', 'tweaks', 'inspector', 'scene', 'project', 'console']

const start = () =>
    dockLayout(
        {
            left: { panels: ['hierarchy', 'chat', 'tweaks'], active: 'hierarchy', size: 240 },
            right: { panels: ['inspector', 'scene'] },
            bottom: { panels: ['project', 'console'], active: 'console' },
        },
        IDS,
    )

describe('dockLayout', () => {
    it('makes a layout whole: defaults, unknown panels dropped, unplaced ones in the left pane', () => {
        const layout = dockLayout({ left: { panels: ['chat', 'gone', 'chat'] }, right: { panels: ['scene'], active: 'nope' } }, [
            'chat',
            'scene',
            'console',
        ])
        expect(layout.left).toEqual({ panels: ['chat', 'console'], active: 'chat', size: 280, folded: false })
        expect(layout.right.active).toBe('scene')
        expect(layout.bottom).toEqual({ panels: [], active: null, size: 200, folded: false })
        expect(layout.maximized).toBeNull()
        expect(layout.closed).toEqual([])
    })

    it('puts every panel in the left pane when given nothing', () => {
        expect(dockLayout(undefined, ['a', 'b']).left.panels).toEqual(['a', 'b'])
    })

    it('never maximizes an empty pane and keeps a closed panel closed', () => {
        const layout = dockLayout({ maximized: 'bottom', closed: ['b'] }, ['a', 'b'])
        expect(layout.maximized).toBeNull()
        expect(layout.left.panels).toEqual(['a'])
        expect(layout.closed).toEqual(['b'])
    })
})

describe('dockLayoutReduce', () => {
    it('moves a panel to another pane, shows it there and opens that pane', () => {
        const folded = dockLayoutReduce(start(), { type: 'fold', side: 'right' })
        const next = dockLayoutReduce(folded, { type: 'move', panel: 'chat', to: 'right', at: 1 })
        expect(next.left.panels).toEqual(['hierarchy', 'tweaks'])
        expect(next.left.active).toBe('hierarchy')
        expect(next.right).toMatchObject({ panels: ['inspector', 'chat', 'scene'], active: 'chat', folded: false })
        expect(dockPlace(next, 'chat')).toEqual({ side: 'right', at: 1 })
    })

    it('moves within a pane to the place given, counted among the panels drawn there', () => {
        const later = dockLayoutReduce(start(), { type: 'move', panel: 'hierarchy', to: 'left', at: 3 })
        expect(later.left.panels).toEqual(['chat', 'tweaks', 'hierarchy'])
        const earlier = dockLayoutReduce(start(), { type: 'move', panel: 'tweaks', to: 'left', at: 0 })
        expect(earlier.left.panels).toEqual(['tweaks', 'hierarchy', 'chat'])
        const same = dockLayoutReduce(start(), { type: 'move', panel: 'chat', to: 'left', at: 2 })
        expect(same.left.panels).toEqual(['hierarchy', 'chat', 'tweaks'])
        expect(same.left.active).toBe('chat')
    })

    it('shows the panel before a moved shown one in its place', () => {
        const shown = dockLayoutReduce(start(), { type: 'show', panel: 'tweaks' })
        const next = dockLayoutReduce(shown, { type: 'move', panel: 'tweaks', to: 'bottom' })
        expect(next.left.active).toBe('chat')
        expect(next.bottom.panels).toEqual(['project', 'console', 'tweaks'])
    })

    it('folds and opens a pane, at a panel when one is given', () => {
        const folded = dockLayoutReduce(start(), { type: 'fold', side: 'left' })
        expect(folded.left.folded).toBe(true)
        expect(dockLayoutReduce(folded, { type: 'fold', side: 'left' })).toBe(folded)
        const opened = dockLayoutReduce(folded, { type: 'open', side: 'left', panel: 'tweaks' })
        expect(opened.left).toMatchObject({ folded: false, active: 'tweaks' })
        expect(dockLayoutReduce(folded, { type: 'show', panel: 'chat' }).left).toMatchObject({ folded: false, active: 'chat' })
    })

    it('maximizes a pane and restores it, folding or moving out of it restoring too', () => {
        const big = dockLayoutReduce(start(), { type: 'maximize', side: 'bottom' })
        expect(big.maximized).toBe('bottom')
        expect(dockLayoutReduce(big, { type: 'maximize', side: null }).maximized).toBeNull()
        expect(dockLayoutReduce(big, { type: 'fold', side: 'bottom' })).toMatchObject({ maximized: null, bottom: { folded: true } })
        expect(dockLayoutReduce(big, { type: 'move', panel: 'console', to: 'left' }).maximized).toBeNull()
        expect(dockLayoutReduce(big, { type: 'move', panel: 'chat', to: 'bottom' }).maximized).toBe('bottom')
        const empty = dockLayout({ left: { panels: ['a'] } }, ['a'])
        expect(dockLayoutReduce(empty, { type: 'maximize', side: 'right' })).toBe(empty)
    })

    it('closes a panel and reopens it into a pane', () => {
        const closed = dockLayoutReduce(start(), { type: 'close', panel: 'console' })
        expect(closed.bottom).toMatchObject({ panels: ['project'], active: 'project' })
        expect(closed.closed).toEqual(['console'])
        expect(dockLayoutReduce(closed, { type: 'close', panel: 'console' })).toBe(closed)
        const back = dockLayoutReduce(closed, { type: 'reopen', panel: 'console', to: 'right' })
        expect(back.closed).toEqual([])
        expect(back.right).toMatchObject({ panels: ['inspector', 'scene', 'console'], active: 'console' })
    })

    it('restores a maximized pane once its last panel closes', () => {
        let layout = dockLayout({ right: { panels: ['scene'] }, left: { panels: ['chat'] }, maximized: 'right' }, ['chat', 'scene'])
        layout = dockLayoutReduce(layout, { type: 'close', panel: 'scene' })
        expect(layout.maximized).toBeNull()
        expect(layout.right.active).toBeNull()
    })

    it('resizes a pane no smaller than its least', () => {
        expect(dockLayoutReduce(start(), { type: 'resize', side: 'left', size: 312.4 }).left.size).toBe(312)
        expect(dockLayoutReduce(start(), { type: 'resize', side: 'bottom', size: 10 }).bottom.size).toBe(80)
    })

    it('gives back the layout it was given for a change that changes nothing', () => {
        const layout = start()
        expect(dockLayoutReduce(layout, { type: 'show', panel: 'hierarchy' })).toBe(layout)
        expect(dockLayoutReduce(layout, { type: 'move', panel: 'unknown', to: 'left' })).toBe(layout)
        expect(dockLayoutReduce(layout, { type: 'resize', side: 'left', size: 240 })).toBe(layout)
    })
})

describe('parseDockLayout', () => {
    it('reads back a kept layout and refuses what is not one', () => {
        const layout = start()
        expect(parseDockLayout(JSON.stringify(layout))).toEqual(layout)
        expect(parseDockLayout('{"left":{"panels":[1]}}')).toBeUndefined()
        expect(parseDockLayout('not json')).toBeUndefined()
        expect(parseDockLayout(null)).toBeUndefined()
        expect(isDockLayout({})).toBe(true)
    })
})

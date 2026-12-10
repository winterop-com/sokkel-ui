import { describe, expect, it } from 'vitest'

import { gizmoEnds, lookOrientation, rotate, viewOf, VIEW_DIRECTIONS } from './AxisGizmo.shared'
import { sameTransform, thinTorus } from './SceneCanvas.shared'
import { toolOfKey } from './TransformTools.shared'
import { placeViewportOverlay, OVERLAY_INSET } from './ViewportOverlay.shared'

const close = (a: readonly number[], b: readonly number[]) => a.every((value, index) => Math.abs(value - b[index]) < 1e-6)

describe('placeViewportOverlay', () => {
    it('pins a corner to both its edges and runs its pieces down', () => {
        expect(placeViewportOverlay('top-left')).toMatchObject({
            top: OVERLAY_INSET,
            left: OVERLAY_INSET,
            orientation: 'vertical',
            align: 'start',
            inward: 'right',
        })
        const corner = placeViewportOverlay('bottom-right')
        expect(corner).toMatchObject({ bottom: OVERLAY_INSET, right: OVERLAY_INSET, align: 'end', inward: 'left' })
        expect(corner.top).toBeUndefined()
        expect(corner.translate).toBeUndefined()
    })

    it('centers on an edge, running across the top and bottom and down the sides', () => {
        expect(placeViewportOverlay('bottom')).toMatchObject({
            bottom: OVERLAY_INSET,
            left: '50%',
            translate: '-50% 0',
            orientation: 'horizontal',
            inward: 'top',
        })
        expect(placeViewportOverlay('top')).toMatchObject({ top: OVERLAY_INSET, inward: 'bottom' })
        expect(placeViewportOverlay('right')).toMatchObject({
            right: OVERLAY_INSET,
            top: '50%',
            translate: '0 -50%',
            orientation: 'vertical',
            inward: 'left',
        })
    })

    it('never takes more room than the viewport less the inset on both sides', () => {
        const place = placeViewportOverlay('top')
        expect(place.maxWidth).toBe(`calc(100% - ${OVERLAY_INSET} * 2)`)
        expect(place.maxHeight).toBe(`calc(100% - ${OVERLAY_INSET} * 2)`)
    })
})

describe('the axis gizmo', () => {
    it('turns a camera to look at its target from a direction', () => {
        // Looking from the front, the camera is not turned.
        expect(close(lookOrientation([0, 0, 1]), [0, 0, 0, 1])).toBe(true)
        // From the right, its back points along X.
        expect(close(rotate([0, 0, 1], lookOrientation([1, 0, 0])), [1, 0, 0])).toBe(true)
        const persp = lookOrientation(VIEW_DIRECTIONS.persp)
        const back = rotate([0, 0, 1], persp)
        const length = Math.hypot(...VIEW_DIRECTIONS.persp)
        expect(
            close(
                back,
                VIEW_DIRECTIONS.persp.map((value) => value / length),
            ),
        ).toBe(true)
        // Its right stays level.
        expect(Math.abs(rotate([1, 0, 0], persp)[1])).toBeLessThan(1e-9)
    })

    it('draws the axes as the camera sees them, farthest first', () => {
        const ends = gizmoEnds(lookOrientation([0, 0, 1]), 26)
        const at = (view: string) => ends.find((end) => end.view === view)
        expect(at('right')).toMatchObject({ axis: 'x', sign: 1 })
        expect(close([at('right')?.x ?? 0, at('right')?.y ?? 0], [26, 0])).toBe(true)
        // Up on the screen is minus y.
        expect(close([at('top')?.x ?? 0, at('top')?.y ?? 0], [0, -26])).toBe(true)
        // Front faces the viewer, so it is drawn last; back is drawn first.
        expect(ends[0].view).toBe('back')
        expect(ends.at(-1)?.view).toBe('front')
    })

    it('names the view a direction looks down, or persp off the axes', () => {
        expect(viewOf([0, 5, 0.001])).toBe('top')
        expect(viewOf([-3, 0, 0])).toBe('left')
        expect(viewOf([0, 0, -1])).toBe('back')
        expect(viewOf(VIEW_DIRECTIONS.persp)).toBe('persp')
    })
})

describe('the tools', () => {
    it('are picked by Q, W, E and R in either case', () => {
        expect(['q', 'W', 'e', 'R'].map(toolOfKey)).toEqual(['select', 'move', 'rotate', 'scale'])
        expect(toolOfKey('t')).toBeUndefined()
        expect(toolOfKey('Escape')).toBeUndefined()
    })
})

describe('sameTransform', () => {
    const at = { position: [1, 2, 3], rotation: [0, 90, 0], scale: [1, 1, 1] } as const
    it('holds a drag that ends where it began as no change', () => {
        expect(sameTransform(at, { ...at, position: [1.0001, 2, 3] })).toBe(true)
        expect(sameTransform(at, { ...at, rotation: [0, 91, 0] })).toBe(false)
    })
})

describe('thinTorus', () => {
    it('moves each vertex toward the middle of its tube, wherever the torus is turned', async () => {
        const { TorusGeometry } = await import('three')
        const geometry = new TorusGeometry(0.5, 0.02, 3, 16).rotateY(Math.PI / 2).rotateX(Math.PI / 2)
        const positions = geometry.getAttribute('position').array as Float32Array
        const before = Float32Array.from(positions)
        thinTorus(positions, 3, 16, 0.5)
        const row = 17
        for (let i = 0; i < row; i++) {
            const middle = [0, 1, 2].map((axis) => [0, 1, 2].reduce((sum, j) => sum + before[(j * row + i) * 3 + axis], 0) / 3)
            for (let j = 0; j <= 3; j++) {
                const at = (j * row + i) * 3
                const was = Math.hypot(...[0, 1, 2].map((axis) => before[at + axis] - middle[axis]))
                const now = Math.hypot(...[0, 1, 2].map((axis) => positions[at + axis] - middle[axis]))
                expect(was).toBeCloseTo(0.02, 4)
                expect(now).toBeCloseTo(0.01, 4)
            }
        }
    })
})

import type { WordsPart } from '@winterop-com/sokkel-ui/lib/words'

import type { AxisGizmoWords } from './AxisGizmo'

/** The view of a viewport on its scene: in perspective from any direction, or along one of the six axes. */
export type SceneView = 'persp' | 'top' | 'bottom' | 'front' | 'back' | 'right' | 'left'

export const SCENE_VIEWS: readonly SceneView[] = ['persp', 'top', 'bottom', 'front', 'back', 'right', 'left']

/** A turn as a unit quaternion, `[x, y, z, w]`, in the order of three.js. */
export type Orientation = readonly [number, number, number, number]

type Vector = readonly [number, number, number]

/** The view from each end of an axis, back toward the target. */
export const AXIS_VIEWS: Record<'x' | '-x' | 'y' | '-y' | 'z' | '-z', Exclude<SceneView, 'persp'>> = {
    x: 'right',
    '-x': 'left',
    y: 'top',
    '-y': 'bottom',
    z: 'front',
    '-z': 'back',
}

/**
 * The direction from the target to the camera in each view. The top and bottom views are at a very small
 * angle toward the front, so that up stays defined.
 */
export const VIEW_DIRECTIONS: Record<SceneView, Vector> = {
    persp: [0.6, 0.45, 0.66],
    right: [1, 0, 0],
    left: [-1, 0, 0],
    top: [0, 1, 0.001],
    bottom: [0, -1, 0.001],
    front: [0, 0, 1],
    back: [0, 0, -1],
}

export const AXIS_GIZMO_WORDS: AxisGizmoWords = {
    label: 'View axes',
    persp: 'Perspective',
    top: 'Top',
    bottom: 'Bottom',
    front: 'Front',
    back: 'Back',
    right: 'Right',
    left: 'Left',
}

/** Where a catalog holds an axis gizmo's words. */
export const AXIS_GIZMO_PART: WordsPart<AxisGizmoWords> = { id: 'axisGizmo', words: AXIS_GIZMO_WORDS }

const normalize = ([x, y, z]: Vector): Vector => {
    const length = Math.hypot(x, y, z) || 1
    return [x / length, y / length, z / length]
}

const cross = (a: Vector, b: Vector): Vector => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]

/** `vector`, turned by the given quaternion. */
export function rotate(vector: Vector, [qx, qy, qz, qw]: Orientation): Vector {
    const [x, y, z] = vector
    // t = 2 q × v; v' = v + w t + q × t
    const tx = 2 * (qy * z - qz * y)
    const ty = 2 * (qz * x - qx * z)
    const tz = 2 * (qx * y - qy * x)
    return [x + qw * tx + (qy * tz - qz * ty), y + qw * ty + (qz * tx - qx * tz), z + qw * tz + (qx * ty - qy * tx)]
}

/**
 * The turn of a camera that is in `direction` from its target and looks at it. Its up is the up of the world.
 * The result is that of `lookAt` in three.js.
 */
export function lookOrientation(direction: Vector): Orientation {
    const back = normalize(direction)
    const right = normalize(cross([0, 1, 0], back))
    const up = cross(back, right)
    // The rotation matrix's columns are right, up and back; its quaternion, by the largest diagonal.
    const [m00, m10, m20] = right
    const [m01, m11, m21] = up
    const [m02, m12, m22] = back
    const trace = m00 + m11 + m22
    if (trace > 0) {
        const s = 0.5 / Math.sqrt(trace + 1)
        return [(m21 - m12) * s, (m02 - m20) * s, (m10 - m01) * s, 0.25 / s]
    }
    if (m00 > m11 && m00 > m22) {
        const s = 2 * Math.sqrt(1 + m00 - m11 - m22)
        return [0.25 * s, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s]
    }
    if (m11 > m22) {
        const s = 2 * Math.sqrt(1 + m11 - m00 - m22)
        return [(m01 + m10) / s, 0.25 * s, (m12 + m21) / s, (m02 - m20) / s]
    }
    const s = 2 * Math.sqrt(1 + m22 - m00 - m11)
    return [(m02 + m20) / s, (m12 + m21) / s, 0.25 * s, (m10 - m01) / s]
}

/** One end of an axis in the gizmo: its position on the face, and its distance to the viewer. */
export interface GizmoEnd {
    axis: 'x' | 'y' | 'z'
    /** 1 for the positive end, which has its letter. -1 for the negative end, which is faint. */
    sign: 1 | -1
    /** The view after a press on this end. */
    view: Exclude<SceneView, 'persp'>
    /** The horizontal and vertical position on the face from its center, with a maximum of `radius`. */
    x: number
    y: number
    /** The nearness to the viewer. An end that is drawn later covers an earlier one. */
    depth: number
}

/**
 * The six ends of the axes of the world, as a camera with the turn `orientation` sees them. They are at
 * `radius` from the center of the gizmo. The farthest end is first. Thus the nearest end is on top when they
 * are drawn in this order.
 */
export function gizmoEnds(orientation: Orientation, radius: number): GizmoEnd[] {
    const [x, y, z, w] = orientation
    const inverse: Orientation = [-x, -y, -z, w]
    const ends: GizmoEnd[] = []
    for (const axis of ['x', 'y', 'z'] as const) {
        for (const sign of [1, -1] as const) {
            const unit: Vector = [axis === 'x' ? sign : 0, axis === 'y' ? sign : 0, axis === 'z' ? sign : 0]
            const [sx, sy, sz] = rotate(unit, inverse)
            const view = AXIS_VIEWS[sign === 1 ? axis : (`-${axis}` as const)]
            ends.push({ axis, sign, view, x: sx * radius, y: -sy * radius, depth: sz })
        }
    }
    return ends.sort((a, b) => a.depth - b.depth)
}

/** The view of a camera in `direction` from its target, or `persp` when it is not on an axis. */
export function viewOf(direction: Vector): SceneView {
    const [x, y, z] = normalize(direction)
    const near = 0.999
    if (x > near) return 'right'
    if (x < -near) return 'left'
    if (y > near) return 'top'
    if (y < -near) return 'bottom'
    if (z > near) return 'front'
    if (z < -near) return 'back'
    return 'persp'
}

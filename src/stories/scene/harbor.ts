import type { SceneCamera, SceneObject, SceneShape } from '@winterop-com/sokkel-ui-scene/SceneCanvas'

/**
 * The harbor scene of the Tidevann examples: a lighthouse on its rock, a pier, two buoys and a
 * trawler, each a group of primitives in plain CSS colors.
 */

const buoy = (color: string): SceneShape[] => [
    { kind: 'cylinder', position: [0, 0.15, 0], scale: [1, 0.3, 1], color: 'whitesmoke' },
    { kind: 'cone', position: [0, 0.8, 0], scale: [0.64, 1, 0.64], color },
]

const posts: SceneShape[] = [-4, -2, 0, 2, 4].flatMap((z) =>
    [-0.65, 0.65].map((x): SceneShape => ({ kind: 'cylinder', position: [x, 0.2, z], scale: [0.18, 1.2, 0.18], color: 'saddlebrown' })),
)

const bollards: SceneShape[] = [-3, 0, 3].map((z) => ({
    kind: 'cylinder',
    position: [0.6, 1.1, z],
    scale: [0.26, 0.35, 0.26],
    color: 'darkslategray',
}))

export const HARBOR: SceneObject[] = [
    {
        id: 'lighthouse',
        name: 'Lighthouse',
        kind: 'group',
        position: [5, 0, -3],
        children: [
            { kind: 'sphere', position: [0, -0.1, 0], scale: [4.6, 1.2, 4], color: 'slategray' },
            { kind: 'cylinder', position: [0, 2.4, 0], scale: [1.3, 4.2, 1.3], color: 'ivory' },
            { kind: 'cylinder', position: [0, 1.4, 0], scale: [1.5, 0.7, 1.5], color: 'firebrick' },
            { kind: 'cylinder', position: [0, 3.2, 0], scale: [1.4, 0.6, 1.4], color: 'firebrick' },
            { kind: 'cylinder', position: [0, 4.55, 0], scale: [1.56, 0.15, 1.56], color: 'darkslategray' },
            { kind: 'cylinder', position: [0, 5, 0], scale: [0.9, 0.7, 0.9], color: 'gold' },
            { kind: 'cone', position: [0, 5.7, 0], scale: [1.24, 0.7, 1.24], color: 'darkslategray' },
        ],
    },
    {
        id: 'pier',
        name: 'Pier',
        kind: 'group',
        position: [-4, 0, 1],
        rotation: [0, 28.6, 0],
        children: [{ kind: 'box', position: [0, 0.8, 0], scale: [1.6, 0.25, 9], color: 'peru' }, ...posts, ...bollards],
    },
    { id: 'buoy-red', name: 'Buoy red', kind: 'group', position: [1, 0, 4], children: buoy('firebrick') },
    { id: 'buoy-green', name: 'Buoy green', kind: 'group', position: [8, 0, 2], children: buoy('seagreen') },
    {
        id: 'trawler',
        name: 'Trawler',
        kind: 'group',
        position: [-1, 0, -5],
        rotation: [0, -17.2, 0],
        children: [
            { kind: 'box', position: [0, 0.35, 0], scale: [4.2, 0.9, 1.6], color: 'steelblue' },
            { kind: 'box', position: [0, 0.85, 0], scale: [4.3, 0.15, 1.7], color: 'whitesmoke' },
            { kind: 'box', position: [0.5, 1.35, 0], scale: [1.3, 0.9, 1.2], color: 'lightgray' },
            { kind: 'cylinder', position: [-1.2, 2, 0], scale: [0.1, 2.4, 0.1], color: 'darkslategray' },
        ],
    },
]

/** The camera every harbor story starts from, so each renders the same. */
export const HARBOR_CAMERA: SceneCamera = { position: [15, 11, 17], target: [1.5, 1, 0] }

/** The lighthouse's beam: a long thin box through the lantern, which a playing scene turns. */
export const BEAM: SceneObject = {
    id: 'beam',
    name: 'Beam',
    kind: 'box',
    position: [5, 5, -3],
    scale: [9, 0.12, 0.12],
    color: 'gold',
}

const PYRAMID = {
    positions: [-0.5, 0, -0.5, 0.5, 0, -0.5, 0.5, 0, 0.5, -0.5, 0, 0.5, 0, 1, 0],
    indices: [0, 2, 1, 0, 3, 2, 0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4],
}

/** One of every kind of shape in a row along X, at unit size. */
export const SHAPES: SceneObject[] = [
    { id: 'box', name: 'Box', kind: 'box', position: [-7, 0.5, 0], color: 'steelblue' },
    { id: 'sphere', name: 'Sphere', kind: 'sphere', position: [-5, 0.5, 0], color: 'seagreen' },
    { id: 'cylinder', name: 'Cylinder', kind: 'cylinder', position: [-3, 0.5, 0], color: 'ivory' },
    { id: 'cone', name: 'Cone', kind: 'cone', position: [-1, 0.5, 0], color: 'firebrick' },
    { id: 'plane', name: 'Plane', kind: 'plane', position: [1, 0.01, 0], scale: [1.4, 1, 1.4], color: 'peru' },
    {
        id: 'torus',
        name: 'Torus',
        kind: 'torus',
        position: [3, 0.15, 0],
        rotation: [90, 0, 0],
        scale: [1.4, 1.4, 1.4],
        color: 'darkorange',
    },
    { id: 'pyramid', name: 'Pyramid', kind: 'mesh', position: [5, 0, 0], mesh: PYRAMID, color: 'gold' },
    {
        id: 'buoy',
        name: 'Buoy',
        kind: 'group',
        position: [7, 0, 0],
        children: [
            { kind: 'cylinder', position: [0, 0.15, 0], scale: [1, 0.3, 1], color: 'whitesmoke' },
            { kind: 'cone', position: [0, 0.8, 0], scale: [0.64, 1, 0.64], color: 'seagreen' },
        ],
    },
]

/** The camera the shapes story starts from. */
export const SHAPES_CAMERA: SceneCamera = { position: [0, 6, 12], target: [0, 0.5, 0] }

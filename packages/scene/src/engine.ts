/**
 * three.js and the scene drawn on it: what `SceneCanvas` loads the first time a canvas is drawn. It
 * is reached only by a dynamic import, so a page that shows no scene fetches none of it, and a page
 * that does draws its frame before the engine arrives.
 */
import {
    Box3,
    BoxGeometry,
    BoxHelper,
    BufferGeometry,
    Color,
    ConeGeometry,
    CylinderGeometry,
    DirectionalLight,
    Float32BufferAttribute,
    Fog,
    GridHelper,
    Group,
    HemisphereLight,
    LineBasicMaterial,
    LineSegments,
    MathUtils,
    Mesh,
    MeshStandardMaterial,
    PerspectiveCamera,
    PlaneGeometry,
    Raycaster,
    Scene,
    SphereGeometry,
    TorusGeometry,
    Vector2,
    Vector3,
    WebGLRenderer,
    type Material,
    type Object3D,
} from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { TransformControls } from 'three/addons/controls/TransformControls.js'

import { VIEW_DIRECTIONS, type Orientation, type SceneView } from './AxisGizmo.shared'
import { CLICK_SLOP, RING_TUBE, SNAP_STEPS, sameTransform, thinTorus } from './SceneCanvas.shared'
import type { SceneCamera, SceneObject, SceneShape, SceneSnap, SceneTransform } from './SceneCanvas'
import type { TransformSpaceValue } from './TransformSpace.shared'
import type { SceneTool } from './TransformTools.shared'

/** What the scene tells the canvas around it. */
export interface SceneEvents {
    /** A click picked an object, or nothing (null). */
    select: (id: string | null) => void
    /** A handle moved an object, on every frame of a drag. */
    transform: (id: string, transform: SceneTransform) => void
    /** A drag ended with the object changed. */
    commit: (id: string, transform: SceneTransform) => void
    /** The camera left the view it was in, turned by a person. */
    view: (view: SceneView) => void
    /** The camera turned. */
    orientation: (orientation: Orientation) => void
    /** A frame is about to be drawn while playing, `seconds` after the one before. */
    frame: (seconds: number) => void
}

/** The theme's colors the scene paints with, read where the canvas stands. */
const PAINTS = {
    ground: 'var(--canvas)',
    grid: 'var(--border-strong)',
    axisX: 'var(--axis-x)',
    axisY: 'var(--axis-y)',
    axisZ: 'var(--axis-z)',
    selection: 'var(--primary)',
    active: 'var(--warning)',
    shape: 'var(--muted-foreground)',
} as const

/** Each primitive at unit size, shared by every shape of its kind: the object's scale sizes it. */
const PRIMITIVES = {
    box: () => new BoxGeometry(1, 1, 1),
    sphere: () => new SphereGeometry(0.5, 32, 16),
    cylinder: () => new CylinderGeometry(0.5, 0.5, 1, 24),
    cone: () => new ConeGeometry(0.5, 1, 24),
    plane: () => new PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    torus: () => new TorusGeometry(0.35, 0.15, 16, 32),
} as const

type Primitive = keyof typeof PRIMITIVES

const isPrimitive = (kind: string): kind is Primitive => kind in PRIMITIVES

let pixel: CanvasRenderingContext2D | null | undefined

/** A CSS color as a three.js color: painted on a pixel and read back, as Chromium keeps `oklch()` in a read of the style itself. */
function toColor(css: string, fallback: Color): Color {
    if (pixel === undefined) {
        const canvas = document.createElement('canvas')
        canvas.width = 1
        canvas.height = 1
        pixel = canvas.getContext('2d', { willReadFrequently: true })
    }
    if (pixel === null || css === '') return fallback.clone()
    pixel.clearRect(0, 0, 1, 1)
    pixel.fillStyle = 'transparent'
    pixel.fillStyle = css
    pixel.fillRect(0, 0, 1, 1)
    const [red, green, blue, alpha] = pixel.getImageData(0, 0, 1, 1).data
    if (alpha === 0) return fallback.clone()
    return new Color().setRGB(red / 255, green / 255, blue / 255, 'srgb')
}

/** Reads CSS colors, tokens included, in the scope of `host`, so a canvas in a themed box takes that box's colors. */
function colorReader(host: HTMLElement) {
    const probe = document.createElement('span')
    probe.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none'
    host.append(probe)
    const read = (css: string, fallback = new Color(0.5, 0.5, 0.5)) => {
        probe.style.color = ''
        probe.style.color = css
        return toColor(getComputedStyle(probe).color, fallback)
    }
    return { read, dispose: () => probe.remove() }
}

const round = (value: number) => Math.round(value * 10_000) / 10_000

function readTransform(object: Object3D): SceneTransform {
    return {
        position: [round(object.position.x), round(object.position.y), round(object.position.z)],
        rotation: [
            round(MathUtils.radToDeg(object.rotation.x)),
            round(MathUtils.radToDeg(object.rotation.y)),
            round(MathUtils.radToDeg(object.rotation.z)),
        ],
        scale: [round(object.scale.x), round(object.scale.y), round(object.scale.z)],
    }
}

function putTransform(object: Object3D, shape: SceneShape) {
    const [px, py, pz] = shape.position ?? [0, 0, 0]
    const [rx, ry, rz] = shape.rotation ?? [0, 0, 0]
    const [sx, sy, sz] = shape.scale ?? [1, 1, 1]
    object.position.set(px, py, pz)
    object.rotation.set(MathUtils.degToRad(rx), MathUtils.degToRad(ry), MathUtils.degToRad(rz))
    object.scale.set(sx, sy, sz)
}

/** What makes an object's look: its kind, color, mesh and children, but not its own transform. */
function lookKey(object: SceneObject): string {
    const { id: _id, name: _name, position: _position, rotation: _rotation, scale: _scale, ...look } = object
    return JSON.stringify(look)
}

function disposeTree(root: Object3D) {
    root.traverse((node) => {
        if (node instanceof Mesh || node instanceof LineSegments) {
            if (node.userData.shared !== true) (node.geometry as BufferGeometry).dispose()
            ;(node.material as Material).dispose()
        }
    })
}

interface Held {
    root: Object3D
    key: string
}

/** A scene drawn into `canvas`, kept in step with the app's objects by id. Throws when WebGL cannot start. */
export function createScene(canvas: HTMLCanvasElement, host: HTMLElement, events: SceneEvents, start: SceneCamera | undefined) {
    const renderer = new WebGLRenderer({ canvas, antialias: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    const colors = colorReader(host)

    const scene = new Scene()
    const camera = new PerspectiveCamera(start?.fov ?? 42, 1, 0.1, 1000)
    camera.position.set(...(start?.position ?? [15, 11, 17]))
    const orbit = new OrbitControls(camera, canvas)
    orbit.target.set(...(start?.target ?? [0, 0, 0]))
    orbit.update()

    scene.add(new HemisphereLight(0xffffff, 0x445566, 1.6))
    const sun = new DirectionalLight(0xffffff, 2.2)
    sun.position.set(-8, 14, 6)
    scene.add(sun)

    const geometries = new Map<Primitive, BufferGeometry>()
    const geometryOf = (kind: Primitive) => {
        let found = geometries.get(kind)
        if (found === undefined) {
            found = PRIMITIVES[kind]()
            geometries.set(kind, found)
        }
        return found
    }

    /** Every mesh with the CSS color it is painted in, so a theme change paints it again. */
    const painted = new Set<Mesh>()
    const paint = (mesh: Mesh) => {
        const material = mesh.material as MeshStandardMaterial
        material.color.copy(colors.read((mesh.userData.color as string | undefined) ?? PAINTS.shape))
    }

    function build(shape: SceneShape): Object3D {
        let node: Object3D
        if (shape.kind === 'group') {
            node = new Group()
            for (const child of shape.children ?? []) node.add(build(child))
        } else {
            let geometry: BufferGeometry
            let shared = false
            if (shape.kind === 'mesh' && shape.mesh !== undefined) {
                geometry = new BufferGeometry()
                geometry.setAttribute('position', new Float32BufferAttribute(shape.mesh.positions, 3))
                if (shape.mesh.indices !== undefined) geometry.setIndex([...shape.mesh.indices])
                geometry.computeVertexNormals()
            } else {
                geometry = geometryOf(isPrimitive(shape.kind) ? shape.kind : 'box')
                shared = true
            }
            const mesh = new Mesh(geometry, new MeshStandardMaterial({ roughness: 0.8, metalness: 0, flatShading: true }))
            mesh.userData = { color: shape.color, shared }
            paint(mesh)
            painted.add(mesh)
            node = mesh
        }
        putTransform(node, shape)
        return node
    }

    const held = new Map<string, Held>()
    const roots = () => [...held.values()].map((entry) => entry.root)
    const idOf = (root: Object3D) => [...held.entries()].find(([, entry]) => entry.root === root)?.[0] ?? null

    let selected: string | null = null
    let tool: SceneTool = 'move'

    const outline = new BoxHelper(new Group())
    outline.visible = false
    scene.add(outline)

    const handles = new TransformControls(camera, canvas)
    handles.setSize(0.9)
    const helper = handles.getHelper()
    // The rotate rings are three.js's tori with a 0.0075 tube, the only drawn tori in the handles;
    // the wide invisible tori it picks with keep their size, so a ring is as easy to grab.
    helper.traverse((node) => {
        if (!(node instanceof Mesh) || !(node.geometry instanceof TorusGeometry)) return
        const { tube, radialSegments, tubularSegments } = node.geometry.parameters
        if (tube !== 0.0075) return
        const position = node.geometry.getAttribute('position')
        thinTorus(position.array as Float32Array, radialSegments, tubularSegments, RING_TUBE)
        position.needsUpdate = true
    })
    scene.add(helper)

    let grid: Group | null = null
    let showGrid = true

    function paintTheme() {
        const ground = colors.read(PAINTS.ground)
        scene.background = ground
        scene.fog = new Fog(ground, 40, 90)
        if (grid !== null) {
            scene.remove(grid)
            disposeTree(grid)
        }
        grid = new Group()
        const line = colors.read(PAINTS.grid)
        const lines = new GridHelper(40, 40, line, line)
        const material = lines.material as LineBasicMaterial
        material.transparent = true
        material.opacity = 0.45
        grid.add(lines)
        const x = colors.read(PAINTS.axisX)
        const z = colors.read(PAINTS.axisZ)
        const axes = new BufferGeometry().setAttribute(
            'position',
            new Float32BufferAttribute([-20, 0, 0, 20, 0, 0, 0, 0, -20, 0, 0, 20], 3),
        )
        axes.setAttribute('color', new Float32BufferAttribute([x.r, x.g, x.b, x.r, x.g, x.b, z.r, z.g, z.b, z.r, z.g, z.b], 3))
        grid.add(new LineSegments(axes, new LineBasicMaterial({ vertexColors: true })))
        grid.position.y = 0.01
        grid.visible = showGrid
        scene.add(grid)
        ;(outline.material as LineBasicMaterial).color = colors.read(PAINTS.selection)
        handles.setColors(x, colors.read(PAINTS.axisY), z, colors.read(PAINTS.active))
        for (const mesh of painted) paint(mesh)
        render()
    }

    // Drawing on demand, or every frame while playing.
    let queued = 0
    let playing = false
    let last = 0
    let orientation: Orientation = [0, 0, 0, 1]
    function draw(now: number) {
        queued = 0
        if (playing) {
            events.frame(last === 0 ? 0 : (now - last) / 1000)
            last = now
            queued = requestAnimationFrame(draw)
        }
        renderer.render(scene, camera)
        const [qx, qy, qz, qw] = camera.quaternion.toArray() as [number, number, number, number]
        const [ox, oy, oz, ow] = orientation
        if (Math.abs(qx - ox) + Math.abs(qy - oy) + Math.abs(qz - oz) + Math.abs(qw - ow) > 1e-6) {
            orientation = [qx, qy, qz, qw]
            events.orientation(orientation)
        }
    }
    function render() {
        if (queued === 0) queued = requestAnimationFrame(draw)
    }

    // A person turning the camera leaves the view it was looking down.
    let turning = false
    let flying = 0
    orbit.addEventListener('start', () => {
        turning = true
    })
    orbit.addEventListener('end', () => {
        turning = false
    })
    orbit.addEventListener('change', () => {
        if (turning && flying === 0) events.view('persp')
        render()
    })

    function flyTo(position: Vector3, target: Vector3) {
        cancelAnimationFrame(flying)
        const fromPosition = camera.position.clone()
        const fromTarget = orbit.target.clone()
        const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 320
        const began = performance.now()
        const step = (now: number) => {
            const k = duration === 0 ? 1 : Math.min(1, (now - began) / duration)
            const eased = 1 - (1 - k) ** 3
            camera.position.lerpVectors(fromPosition, position, eased)
            orbit.target.lerpVectors(fromTarget, target, eased)
            orbit.update()
            render()
            flying = k < 1 ? requestAnimationFrame(step) : 0
        }
        if (duration === 0) step(began)
        else flying = requestAnimationFrame(step)
    }

    const resize = new ResizeObserver(() => {
        const width = host.clientWidth
        const height = host.clientHeight
        if (width === 0 || height === 0) return
        renderer.setSize(width, height, false)
        camera.aspect = width / height
        camera.updateProjectionMatrix()
        render()
    })
    resize.observe(host)

    const theme = new MutationObserver(paintTheme)
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme', 'style'] })
    const scheme = matchMedia('(prefers-color-scheme: dark)')
    scheme.addEventListener('change', paintTheme)

    // Handles: a drag tells the app on every frame and once at its end; the camera holds still meanwhile.
    let before: SceneTransform | null = null
    handles.addEventListener('dragging-changed', (event) => {
        orbit.enabled = !(event.value as boolean)
    })
    handles.addEventListener('change', render)
    handles.addEventListener('mouseDown', () => {
        const object = handles.object
        before = object === undefined ? null : readTransform(object)
    })
    handles.addEventListener('objectChange', () => {
        const object = handles.object
        if (object === undefined || selected === null) return
        outline.setFromObject(object)
        events.transform(selected, readTransform(object))
    })
    handles.addEventListener('mouseUp', () => {
        const object = handles.object
        if (object !== undefined && selected !== null && before !== null) {
            const after = readTransform(object)
            if (!sameTransform(before, after)) events.commit(selected, after)
        }
        before = null
    })

    function attach() {
        const entry = selected === null ? undefined : held.get(selected)
        outline.visible = entry !== undefined
        if (entry !== undefined) outline.setFromObject(entry.root)
        if (entry !== undefined && tool !== 'select' && tool !== 'rect') handles.attach(entry.root)
        else handles.detach()
        render()
    }

    // A click picks the object under it, or nothing; a press on a handle or a drag that turned the camera picks nothing.
    const ray = new Raycaster()
    const point = new Vector2()
    let down: { x: number; y: number; handle: boolean } | null = null
    const onDown = (event: PointerEvent) => {
        down = { x: event.clientX, y: event.clientY, handle: handles.axis !== null && handles.object !== undefined }
    }
    const onUp = (event: PointerEvent) => {
        const press = down
        down = null
        if (press === null || press.handle || handles.dragging || event.button !== 0) return
        if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > CLICK_SLOP) return
        const box = canvas.getBoundingClientRect()
        point.set(((event.clientX - box.left) / box.width) * 2 - 1, -((event.clientY - box.top) / box.height) * 2 + 1)
        ray.setFromCamera(point, camera)
        const all = roots()
        let hit: Object3D | null = ray.intersectObjects(all, true)[0]?.object ?? null
        while (hit !== null && !all.includes(hit)) hit = hit.parent
        events.select(hit === null ? null : idOf(hit))
    }
    canvas.addEventListener('pointerdown', onDown)
    canvas.addEventListener('pointerup', onUp)

    paintTheme()

    return {
        /** Adds, changes and removes objects to match `objects`, by id; the object under a drag keeps the drag's transform. */
        setObjects(objects: readonly SceneObject[]) {
            const seen = new Set<string>()
            for (const object of objects) {
                seen.add(object.id)
                const key = lookKey(object)
                let entry = held.get(object.id)
                if (entry === undefined || entry.key !== key) {
                    if (entry !== undefined) {
                        scene.remove(entry.root)
                        entry.root.traverse((node) => {
                            if (node instanceof Mesh) painted.delete(node)
                        })
                        disposeTree(entry.root)
                    }
                    entry = { root: build(object), key }
                    entry.root.name = object.name
                    held.set(object.id, entry)
                    scene.add(entry.root)
                } else if (!(handles.dragging && object.id === selected)) putTransform(entry.root, object)
                entry.root.name = object.name
            }
            for (const [id, entry] of held) {
                if (seen.has(id)) continue
                scene.remove(entry.root)
                entry.root.traverse((node) => {
                    if (node instanceof Mesh) painted.delete(node)
                })
                disposeTree(entry.root)
                held.delete(id)
            }
            attach()
        },
        setSelected(id: string | null) {
            selected = id
            attach()
        },
        setTool(next: SceneTool) {
            tool = next
            if (next === 'move' || next === 'rotate' || next === 'scale') handles.setMode(next === 'move' ? 'translate' : next)
            attach()
        },
        setSpace(space: TransformSpaceValue) {
            handles.setSpace(space)
            render()
        },
        setSnap(on: boolean, steps: SceneSnap | undefined) {
            const step = { ...SNAP_STEPS, ...steps }
            handles.setTranslationSnap(on ? step.move : null)
            handles.setRotationSnap(on ? MathUtils.degToRad(step.rotate) : null)
            handles.setScaleSnap(on ? step.scale : null)
        },
        setGrid(on: boolean) {
            showGrid = on
            if (grid !== null) grid.visible = on
            render()
        },
        /** Looks down an axis from where the camera is, at the same distance; persp leaves the camera be. */
        setView(view: SceneView) {
            if (view === 'persp') return
            const distance = camera.position.distanceTo(orbit.target)
            const direction = new Vector3(...VIEW_DIRECTIONS[view]).normalize()
            flyTo(orbit.target.clone().add(direction.multiplyScalar(distance)), orbit.target.clone())
        },
        setPlaying(on: boolean) {
            playing = on
            last = 0
            render()
        },
        /** Brings the selected object, or the whole scene, into view from the camera's side. */
        frame() {
            const entry = selected === null ? undefined : held.get(selected)
            const area = new Box3()
            for (const root of entry !== undefined ? [entry.root] : roots()) area.expandByObject(root)
            if (area.isEmpty()) return
            const target = area.getCenter(new Vector3())
            const radius = Math.max(area.getSize(new Vector3()).length() / 2, 0.5)
            const distance = (radius / Math.sin(MathUtils.degToRad(camera.fov / 2))) * 1.1
            const direction = camera.position.clone().sub(orbit.target).normalize()
            flyTo(target.clone().add(direction.multiplyScalar(distance)), target)
        },
        dispose() {
            cancelAnimationFrame(queued)
            cancelAnimationFrame(flying)
            resize.disconnect()
            theme.disconnect()
            scheme.removeEventListener('change', paintTheme)
            canvas.removeEventListener('pointerdown', onDown)
            canvas.removeEventListener('pointerup', onUp)
            handles.detach()
            handles.dispose()
            orbit.dispose()
            for (const entry of held.values()) disposeTree(entry.root)
            if (grid !== null) disposeTree(grid)
            for (const geometry of geometries.values()) geometry.dispose()
            colors.dispose()
            renderer.dispose()
            renderer.forceContextLoss()
        },
    }
}

export type SceneEngine = ReturnType<typeof createScene>

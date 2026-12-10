import type { Meta, StoryObj } from '@storybook/react-vite'
import { Focus, Magnet, Pause, Play } from 'lucide-react'
import { useRef, useState } from 'react'

import { AxisGizmo } from '@winterop-com/sokkel-ui-scene/AxisGizmo'
import {
    SceneCanvas,
    type SceneCanvasHandle,
    type SceneObject,
    type SceneTransform,
    type SceneView,
} from '@winterop-com/sokkel-ui-scene/SceneCanvas'
import { TransformSpace, type TransformSpaceValue } from '@winterop-com/sokkel-ui-scene/TransformSpace'
import { TransformTools, type SceneTool } from '@winterop-com/sokkel-ui-scene/TransformTools'
import { ViewportOverlay } from '@winterop-com/sokkel-ui-scene/ViewportOverlay'
import { IconButton } from '@winterop-com/sokkel-ui/IconButton'
import { Stack } from '@winterop-com/sokkel-ui/Layout'
import { LogView, type LogLine } from '@winterop-com/sokkel-ui/LogView'
import { SplitPane } from '@winterop-com/sokkel-ui/SplitPane'

import { BEAM, HARBOR, HARBOR_CAMERA, SHAPES, SHAPES_CAMERA } from './harbor'

/**
 * A 3D viewport on three.js. Every story starts from the same camera and draws only when something
 * changes, so it renders the same every time; where the browser has no WebGL the canvas says so.
 */
const meta: Meta = { title: 'Scene/Scene canvas' }
export default meta

function Ground({ children }: { children: React.ReactNode }) {
    return (
        <Stack gap="none" className="h-svh">
            {children}
        </Stack>
    )
}

/** No objects: the ground grid with the X axis and the Z axis drawn on it, in the theme's colors. */
export const Empty: StoryObj = {
    render: () => (
        <Ground>
            <SceneCanvas objects={[]} defaultCamera={HARBOR_CAMERA} />
        </Ground>
    ),
}

/** The harbor scene with nothing selected: a click picks an object, a drag turns the camera, the wheel zooms. */
export const Harbor: StoryObj = {
    render: () => (
        <Ground>
            <SceneCanvas objects={HARBOR} defaultCamera={HARBOR_CAMERA} />
        </Ground>
    ),
}

/** The harbor with the ground grid and its axes turned off by `grid={false}`. */
export const NoGrid: StoryObj = {
    name: 'No grid',
    render: () => (
        <Ground>
            <SceneCanvas objects={HARBOR} defaultCamera={HARBOR_CAMERA} grid={false} />
        </Ground>
    ),
}

/**
 * Every kind of shape, left to right: box, sphere, cylinder, cone, a plane lying flat, a torus, a
 * mesh the app gives as triangles (a pyramid) and a group of shapes.
 */
export const Shapes: StoryObj = {
    render: () => (
        <Ground>
            <SceneCanvas objects={SHAPES} defaultCamera={SHAPES_CAMERA} />
        </Ground>
    ),
}

/** The lighthouse selected, in its box and wearing the move handles; Q, W, E and R switch the tool. */
export const Selected: StoryObj = {
    render: () => (
        <Ground>
            <SceneCanvas objects={HARBOR} defaultCamera={HARBOR_CAMERA} defaultSelected="lighthouse" />
        </Ground>
    ),
}

/** Looking down from above (`defaultView`) with the trawler selected and the rotate tool picked (`defaultTool`). */
export const TopView: StoryObj = {
    name: 'Top view',
    render: () => (
        <Ground>
            <SceneCanvas objects={HARBOR} defaultCamera={HARBOR_CAMERA} defaultView="top" defaultSelected="trawler" defaultTool="rotate">
                <ViewportOverlay placement="top-right">
                    <AxisGizmo />
                </ViewportOverlay>
            </SceneCanvas>
        </Ground>
    ),
}

/** Snapping on, with steps of a whole unit for move and 45 degrees for rotate (`snapSteps`); drag the buoy's handles. */
export const Snapping: StoryObj = {
    render: () => (
        <Ground>
            <SceneCanvas
                objects={HARBOR}
                defaultCamera={HARBOR_CAMERA}
                defaultSelected="buoy-red"
                snap
                snapSteps={{ move: 1, rotate: 45, scale: 0.25 }}
            >
                <ViewportOverlay placement="top-left" bar>
                    <TransformTools />
                </ViewportOverlay>
            </SceneCanvas>
        </Ground>
    ),
}

function Playing() {
    const [playing, setPlaying] = useState(false)
    const [turn, setTurn] = useState(0)
    const objects: SceneObject[] = [...HARBOR, { ...BEAM, rotation: [0, turn, 0] }]
    return (
        <Ground>
            <SceneCanvas
                objects={objects}
                defaultCamera={HARBOR_CAMERA}
                playing={playing}
                onFrame={(seconds) => setTurn((before) => (before + seconds * 90) % 360)}
            >
                <ViewportOverlay placement="top" bar>
                    <IconButton label={playing ? 'Pause' : 'Play'} pressed={playing} onClick={() => setPlaying((on) => !on)}>
                        {playing ? <Pause /> : <Play />}
                    </IconButton>
                </ViewportOverlay>
            </SceneCanvas>
        </Ground>
    )
}

/** The beam turned by `onFrame` while `playing`; it starts paused, so the story renders the same, and Play runs it. */
export const Playing_: StoryObj = { name: 'Playing', render: () => <Playing /> }

const fixed = (values: readonly number[]) => values.map((value) => value.toFixed(2)).join(' ')

/** The canvas as an editor holds it: the scene, the selection and every event kept by the app, with an event list beside it. */
function Viewport() {
    const canvas = useRef<SceneCanvasHandle>(null)
    const [objects, setObjects] = useState<SceneObject[]>(HARBOR)
    const [selected, setSelected] = useState<string | null>('lighthouse')
    const [snap, setSnap] = useState(false)
    const [lines, setLines] = useState<LogLine[]>([])
    const nameOf = (id: string | null) => objects.find((object) => object.id === id)?.name ?? ''
    const tell = (source: string, text: string) => setLines((before) => [...before, { source, text }])
    const move = (id: string, transform: SceneTransform) =>
        setObjects((before) => before.map((object) => (object.id === id ? { ...object, ...transform } : object)))
    return (
        <Ground>
            <SplitPane
                defaultShare={0.72}
                minShare={0.4}
                first={
                    <SceneCanvas
                        ref={canvas}
                        objects={objects}
                        defaultCamera={HARBOR_CAMERA}
                        selected={selected}
                        onSelectedChange={(next) => {
                            setSelected(next)
                            tell('onSelectedChange', next === null ? '[]' : `[${nameOf(next)}]`)
                        }}
                        onInspect={(id) => tell('onInspect', nameOf(id))}
                        onToolChange={(tool: SceneTool) => tell('onToolChange', tool)}
                        onSpaceChange={(space: TransformSpaceValue) => tell('onSpaceChange', space)}
                        onViewChange={(view: SceneView) => tell('onViewChange', view)}
                        snap={snap}
                        onTransformChange={(id, transform) => {
                            move(id, transform)
                            tell('onTransformChange', nameOf(id))
                        }}
                        onTransformCommit={(id, transform) => {
                            move(id, transform)
                            tell('onTransformCommit', `${nameOf(id)} position ${fixed(transform.position)}`)
                        }}
                    >
                        <ViewportOverlay placement="top-left" bar>
                            <TransformTools />
                        </ViewportOverlay>
                        <ViewportOverlay placement="top-right">
                            <AxisGizmo />
                        </ViewportOverlay>
                        <ViewportOverlay placement="bottom" bar label="View">
                            <TransformSpace />
                            <IconButton label="Snap" pressed={snap} onClick={() => setSnap((on) => !on)}>
                                <Magnet />
                            </IconButton>
                            <IconButton label="Frame selection" shortcut="F" onClick={() => canvas.current?.frame()}>
                                <Focus />
                            </IconButton>
                        </ViewportOverlay>
                    </SceneCanvas>
                }
                second={
                    <LogView
                        lines={lines}
                        defaultCollapse
                        follow
                        onClear={() => setLines([])}
                        empty="What the canvas tells the app shows here."
                    />
                }
            />
        </Ground>
    )
}

/**
 * The fullest: the harbor in an editor's viewport, with the tool bar, the axis gizmo and a view bar
 * (space, snap, frame) over it, and beside it the events the canvas sends the app. Drag a handle to
 * see onTransformChange on every frame and onTransformCommit once at the end. From the keyboard, Tab
 * to the viewport, the arrows pick the objects in turn and Enter sends onInspect.
 */
export const Viewport_: StoryObj = { name: 'Viewport', render: () => <Viewport /> }

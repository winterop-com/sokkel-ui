import { AxisGizmo } from '@winterop-com/sokkel-ui-scene/AxisGizmo'
import {
    SceneCanvas,
    type SceneCanvasHandle,
    type SceneObject,
    type SceneSnap,
    type SceneTransform,
} from '@winterop-com/sokkel-ui-scene/SceneCanvas'
import { TransformSpace } from '@winterop-com/sokkel-ui-scene/TransformSpace'
import { TransformTools, type SceneTool } from '@winterop-com/sokkel-ui-scene/TransformTools'
import { ViewportOverlay } from '@winterop-com/sokkel-ui-scene/ViewportOverlay'
import { IconButton } from '@winterop-com/sokkel-ui/IconButton'
import { Focus, Grid3x3, Magnet } from 'lucide-react'
import type { RefObject } from 'react'

/** Where the camera starts: over the harbor from the south east. */
const CAMERA = { position: [16, 11, 18], target: [1.5, 1, 0] } as const

/** The scene's viewport: the handles' tools, the axes, and a bar for the space, snapping, the grid and framing. */
export function Viewport({
    canvas,
    objects,
    selected,
    onSelectedChange,
    tool,
    onToolChange,
    onTransform,
    snap,
    onSnapChange,
    snapSteps,
    grid,
    onGridChange,
    playing,
    onFrame,
    locked,
}: {
    canvas: RefObject<SceneCanvasHandle | null>
    objects: readonly SceneObject[]
    selected: string | null
    onSelectedChange: (id: string | null) => void
    tool: SceneTool
    onToolChange: (tool: SceneTool) => void
    /** Hears a handle move an object, on every frame of the drag and once at its end. */
    onTransform: (id: string, transform: SceneTransform, done: boolean) => void
    snap: boolean
    onSnapChange: (snap: boolean) => void
    snapSteps: SceneSnap
    grid: boolean
    onGridChange: (grid: boolean) => void
    playing: boolean
    onFrame: (seconds: number) => void
    /** While the scene plays the handles are put away: what play moves goes back on Stop. */
    locked: boolean
}) {
    return (
        <SceneCanvas
            ref={canvas}
            objects={objects}
            defaultCamera={CAMERA}
            selected={selected}
            onSelectedChange={onSelectedChange}
            tool={locked ? 'select' : tool}
            onToolChange={onToolChange}
            snap={snap}
            snapSteps={snapSteps}
            grid={grid}
            playing={playing}
            onFrame={onFrame}
            onTransformChange={(id, transform) => onTransform(id, transform, false)}
            onTransformCommit={(id, transform) => onTransform(id, transform, true)}
        >
            <ViewportOverlay placement="top-left" bar>
                <TransformTools tools={locked ? ['select'] : undefined} />
            </ViewportOverlay>
            <ViewportOverlay placement="top-right">
                <AxisGizmo />
            </ViewportOverlay>
            <ViewportOverlay placement="bottom" bar label="View">
                <TransformSpace />
                <IconButton label="Snap" pressed={snap} onClick={() => onSnapChange(!snap)}>
                    <Magnet />
                </IconButton>
                <IconButton label="Grid" pressed={grid} onClick={() => onGridChange(!grid)}>
                    <Grid3x3 />
                </IconButton>
                <IconButton label="Frame selection" shortcut="F" onClick={() => canvas.current?.frame()}>
                    <Focus />
                </IconButton>
            </ViewportOverlay>
        </SceneCanvas>
    )
}

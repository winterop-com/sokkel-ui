import type { Meta, StoryObj } from '@storybook/react-vite'
import { Box, Boxes, Focus, FolderOpen, ListTree, Magnet, Move3d, Pause, Play, ScrollText, SquareStack, StepForward } from 'lucide-react'
import { useRef, useState } from 'react'

import { AxisGizmo } from '@winterop-com/sokkel-ui-scene/AxisGizmo'
import { SceneCanvas, type SceneCanvasHandle, type SceneObject, type SceneTransform } from '@winterop-com/sokkel-ui-scene/SceneCanvas'
import { TransformSpace } from '@winterop-com/sokkel-ui-scene/TransformSpace'
import { TransformTools } from '@winterop-com/sokkel-ui-scene/TransformTools'
import { ViewportOverlay } from '@winterop-com/sokkel-ui-scene/ViewportOverlay'
import { AssetGrid } from '@winterop-com/sokkel-ui/AssetGrid'
import { DockLayout, useDockLayout, type DockLayoutInput, type DockPanel } from '@winterop-com/sokkel-ui/DockLayout'
import { IconButton } from '@winterop-com/sokkel-ui/IconButton'
import { ComponentSection } from '@winterop-com/sokkel-ui/Inspector'
import { Row, Stack } from '@winterop-com/sokkel-ui/Layout'
import { LogView, type LogLine } from '@winterop-com/sokkel-ui/LogView'
import { PropertyGroup, PropertyRow } from '@winterop-com/sokkel-ui/PropertyRow'
import { Shell } from '@winterop-com/sokkel-ui/Shell'
import { StatusItem, StatusLine } from '@winterop-com/sokkel-ui/StatusLine'
import { TopBar } from '@winterop-com/sokkel-ui/TopBar'
import { Tree, type TreeNode } from '@winterop-com/sokkel-ui/Tree'
import { VectorField } from '@winterop-com/sokkel-ui/VectorField'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@winterop-com/sokkel-ui/primitives/empty'
import { TooltipProvider } from '@winterop-com/sokkel-ui/primitives/tooltip'
import { SCENE_ASSETS } from '../fixtures/editorScene'
import { BEAM, HARBOR, HARBOR_CAMERA } from '../scene/harbor'

/**
 * A 3D scene editor put together from the library's parts: the scene add-on's viewport in the middle
 * of a dock layout, with the hierarchy, the inspector, the project and the console docked around it.
 * The selection, the objects and the console are held by the story, so a pick in the hierarchy or
 * the viewport shows in the inspector, and a drag on a handle or an edit in the inspector moves the
 * object in both. In the focused viewport the arrows pick the objects in the hierarchy's order, and
 * Enter moves focus to the inspector's Position, whose fields edit the transform. It starts paused, so it renders the same every time; Play turns the lighthouse's
 * beam. The working app is `examples/scene-editor`.
 */
const meta: Meta = { title: 'Editors/Scene' }
export default meta

const SCENE: SceneObject[] = [...HARBOR, BEAM]

const LAYOUT: DockLayoutInput = {
    left: { panels: ['hierarchy'] },
    right: { panels: ['inspector'], size: 320 },
    bottom: { panels: ['project', 'console'], active: 'console' },
}

/** How far the beam turns in a second while the scene plays, in degrees. */
const BEAM_SPEED = 90

/** One step of play, a thirtieth of a second. */
const STEP = 1 / 30

const NODES: TreeNode[] = [
    {
        id: 'pier-scene',
        label: 'Pier scene',
        icon: Boxes,
        children: SCENE.map((object) => ({ id: object.id, label: object.name, icon: Box })),
    },
]

const fixed = (values: readonly number[]) => values.map((value) => value.toFixed(2)).join(' ')

function TransformInspector({ object, onChange }: { object: SceneObject | undefined; onChange: (change: Partial<SceneObject>) => void }) {
    if (object === undefined)
        return (
            <Empty>
                <EmptyHeader>
                    <EmptyTitle>Nothing selected</EmptyTitle>
                    <EmptyDescription>Pick an object in the hierarchy or the viewport.</EmptyDescription>
                </EmptyHeader>
            </Empty>
        )
    return (
        <Stack gap="none">
            <ComponentSection title="Transform" icon={<Move3d aria-hidden />}>
                <PropertyGroup>
                    <PropertyRow label="Position" htmlFor="scene-position">
                        <VectorField
                            id="scene-position"
                            label="Position"
                            size="sm"
                            step={0.1}
                            precision={2}
                            value={object.position ?? [0, 0, 0]}
                            onValueChange={(position) => onChange({ position: position as [number, number, number] })}
                        />
                    </PropertyRow>
                    <PropertyRow label="Rotation" htmlFor="scene-rotation">
                        <VectorField
                            id="scene-rotation"
                            label="Rotation"
                            size="sm"
                            precision={1}
                            value={object.rotation ?? [0, 0, 0]}
                            onValueChange={(rotation) => onChange({ rotation: rotation as [number, number, number] })}
                        />
                    </PropertyRow>
                    <PropertyRow label="Scale" htmlFor="scene-scale">
                        <VectorField
                            id="scene-scale"
                            label="Scale"
                            size="sm"
                            step={0.1}
                            precision={2}
                            value={object.scale ?? [1, 1, 1]}
                            onValueChange={(scale) => onChange({ scale: scale as [number, number, number] })}
                        />
                    </PropertyRow>
                </PropertyGroup>
            </ComponentSection>
        </Stack>
    )
}

function SceneEditor() {
    const canvas = useRef<SceneCanvasHandle>(null)
    const dock = useDockLayout({ panels: ['hierarchy', 'inspector', 'project', 'console'], defaultValue: LAYOUT })
    const [objects, setObjects] = useState<SceneObject[]>(SCENE)
    const [selected, setSelected] = useState<string | null>('lighthouse')
    const [snap, setSnap] = useState(false)
    const [playing, setPlaying] = useState(false)
    const [lines, setLines] = useState<LogLine[]>([
        { level: 'info', source: 'scene', text: `Loaded Pier scene with ${String(SCENE.length)} objects` },
    ])

    const chosen = objects.find((object) => object.id === selected)
    const nameOf = (id: string) => objects.find((object) => object.id === id)?.name ?? id
    const tell = (source: string, text: string) => setLines((before) => [...before, { level: 'info', source, text }])
    const patch = (id: string, change: Partial<SceneObject>) =>
        setObjects((before) => before.map((object) => (object.id === id ? { ...object, ...change } : object)))
    const turnBeam = (seconds: number) =>
        setObjects((before) =>
            before.map((object) =>
                object.id === BEAM.id
                    ? { ...object, rotation: [0, ((object.rotation?.[1] ?? 0) + seconds * BEAM_SPEED) % 360, 0] }
                    : object,
            ),
        )
    const select = (next: string | null) => {
        setSelected(next)
        if (next !== null) tell('editor', `Selected ${nameOf(next)}`)
    }

    const panels: DockPanel[] = [
        {
            id: 'hierarchy',
            title: 'Hierarchy',
            icon: ListTree,
            content: (
                <Tree
                    label="Hierarchy"
                    nodes={NODES}
                    selected={selected === null ? [] : [selected]}
                    onSelectedChange={(ids) => select(ids[0] === undefined || ids[0] === 'pier-scene' ? null : ids[0])}
                    defaultExpanded={['pier-scene']}
                />
            ),
        },
        {
            id: 'inspector',
            title: 'Inspector',
            icon: SquareStack,
            content: <TransformInspector object={chosen} onChange={(change) => chosen !== undefined && patch(chosen.id, change)} />,
        },
        { id: 'project', title: 'Project', icon: FolderOpen, content: <AssetGrid label="Assets" items={SCENE_ASSETS} /> },
        {
            id: 'console',
            title: 'Console',
            icon: ScrollText,
            content: <LogView lines={lines} numbered={false} follow onClear={() => setLines([])} className="flex-1" />,
        },
    ]

    return (
        <TooltipProvider>
            <Shell
                rail={null}
                railMode="none"
                top={
                    <TopBar
                        sidebar={dock.toggle('left')}
                        trail={[{ label: 'harbor', href: '#' }, { label: 'Pier scene' }]}
                        palette={false}
                        center={
                            <Row gap="2xs">
                                <IconButton
                                    label={playing ? 'Pause' : 'Play'}
                                    pressed={playing}
                                    side="bottom"
                                    onClick={() => {
                                        setPlaying((on) => !on)
                                        tell('scene', playing ? 'Paused' : 'Playing')
                                    }}
                                >
                                    {playing ? <Pause /> : <Play />}
                                </IconButton>
                                <IconButton
                                    label="Step"
                                    side="bottom"
                                    onClick={() => turnBeam(STEP)}
                                    reason={playing ? 'Pause first to step a frame' : undefined}
                                >
                                    <StepForward />
                                </IconButton>
                            </Row>
                        }
                    />
                }
                foot={
                    <StatusLine>
                        <StatusItem label={objects.length === 1 ? 'object' : 'objects'}>{objects.length}</StatusItem>
                        {chosen !== undefined && <StatusItem label="selected">{chosen.name}</StatusItem>}
                    </StatusLine>
                }
            >
                <DockLayout
                    panels={panels}
                    value={dock.value}
                    onValueChange={dock.onValueChange}
                    toggleOutside={['left']}
                    bottomSpan="full"
                >
                    <SceneCanvas
                        ref={canvas}
                        objects={objects}
                        defaultCamera={HARBOR_CAMERA}
                        selected={selected}
                        onSelectedChange={select}
                        onInspect={() => document.getElementById('scene-position')?.focus()}
                        snap={snap}
                        playing={playing}
                        onFrame={turnBeam}
                        onTransformChange={(id, transform: SceneTransform) => patch(id, transform)}
                        onTransformCommit={(id, transform: SceneTransform) => {
                            patch(id, transform)
                            tell('editor', `Moved ${nameOf(id)} to ${fixed(transform.position)}`)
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
                </DockLayout>
            </Shell>
        </TooltipProvider>
    )
}

/**
 * The harbor's pier scene open in the editor, the lighthouse selected: Hierarchy on the left,
 * Inspector on the right, Project and Console across the bottom, play controls in the top bar's
 * center, and the viewport's tool bar, axis gizmo and view bar over the scene.
 */
export const Editor: StoryObj = { render: () => <SceneEditor /> }

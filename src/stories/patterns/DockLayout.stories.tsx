import type { Meta, StoryObj } from '@storybook/react-vite'
import {
    Boxes,
    ChevronsDownUp,
    FileCode,
    FolderOpen,
    Lightbulb,
    ListTree,
    ListX,
    MessageSquare,
    Move3d,
    Pause,
    Play,
    ScrollText,
    SlidersHorizontal,
    SquareStack,
    StepForward,
    Sun,
} from 'lucide-react'
import { useState } from 'react'

import { AssetGrid } from '@winterop-com/sokkel-ui/AssetGrid'
import { Code } from '@winterop-com/sokkel-ui/Code'
import { DescriptionList } from '@winterop-com/sokkel-ui/DescriptionList'
import { DockLayout, useDockLayout, type DockLayoutInput, type DockLayoutValue, type DockPanel } from '@winterop-com/sokkel-ui/DockLayout'
import { DocumentTabs, type DocumentTab } from '@winterop-com/sokkel-ui/DocumentTabs'
import { IconButton } from '@winterop-com/sokkel-ui/IconButton'
import { ComponentSection } from '@winterop-com/sokkel-ui/Inspector'
import { Fill, Row, Stack } from '@winterop-com/sokkel-ui/Layout'
import { LogView } from '@winterop-com/sokkel-ui/LogView'
import { NumberField } from '@winterop-com/sokkel-ui/NumberField'
import { PropertyGroup, PropertyRow } from '@winterop-com/sokkel-ui/PropertyRow'
import { Shell } from '@winterop-com/sokkel-ui/Shell'
import { PanelSection } from '@winterop-com/sokkel-ui/SidePanel'
import { TopBar } from '@winterop-com/sokkel-ui/TopBar'
import { Tree } from '@winterop-com/sokkel-ui/Tree'
import { VectorField } from '@winterop-com/sokkel-ui/VectorField'
import { Checkbox } from '@winterop-com/sokkel-ui/primitives/checkbox'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@winterop-com/sokkel-ui/primitives/empty'
import { TooltipProvider } from '@winterop-com/sokkel-ui/primitives/tooltip'
import { SCENE_ASSETS, SCENE_CONSOLE, SCENE_NODES, SCENE_SETTINGS, SCENE_TWEAKS } from '../fixtures/editorScene'

/**
 * An editor's workspace: panes on the left, the right and the bottom around the documents, each a
 * pane's tab strip of panels. Fold a pane to a strip at its edge, drag a tab onto another pane (or
 * an empty edge, which shows while dragging), double-click a tab to maximize its pane and Escape to
 * restore it, drag a pane's edge to resize it, and close a panel and bring it back with the add
 * button. The pane menu does every move without dragging. On a phone the side panes fold to their
 * edges and open over the documents.
 */
const meta: Meta = {
    title: 'Patterns/Layout/Dock layout',
    decorators: [
        (Story) => (
            <TooltipProvider>
                <Stack gap="none" className="h-svh bg-background text-foreground">
                    <Story />
                </Stack>
            </TooltipProvider>
        ),
    ],
}
export default meta

/** The documents the panes stand around, here a viewport waiting for its scene. */
function Viewport() {
    return (
        <Empty>
            <EmptyHeader>
                <EmptyTitle>Viewport</EmptyTitle>
                <EmptyDescription>The pier scene draws here.</EmptyDescription>
            </EmptyHeader>
        </Empty>
    )
}

/** Three panels, one for each pane, with nothing but lists in them. */
const SIMPLE: DockPanel[] = [
    {
        id: 'hierarchy',
        title: 'Hierarchy',
        icon: ListTree,
        content: <Tree label="Hierarchy" nodes={SCENE_NODES} defaultExpanded={['pier-scene']} />,
    },
    {
        id: 'tweaks',
        title: 'Tweaks',
        icon: SlidersHorizontal,
        content: (
            <PanelSection title="Tweaks">
                <DescriptionList size="sm" items={SCENE_TWEAKS} />
            </PanelSection>
        ),
    },
    {
        id: 'scene',
        title: 'Scene',
        icon: Sun,
        content: (
            <PanelSection title="Pier scene">
                <DescriptionList size="sm" items={SCENE_SETTINGS} />
            </PanelSection>
        ),
    },
    { id: 'console', title: 'Console', icon: ScrollText, content: <LogView lines={SCENE_CONSOLE} numbered={false} /> },
]

const SIMPLE_LAYOUT: DockLayoutInput = {
    left: { panels: ['hierarchy', 'tweaks'] },
    right: { panels: ['scene'] },
    bottom: { panels: ['console'] },
}

/** Panes on three sides: Hierarchy and Tweaks on the left, Scene on the right and Console under the viewport. */
export const Panes: StoryObj = {
    render: () => (
        <DockLayout panels={SIMPLE} defaultValue={SIMPLE_LAYOUT}>
            <Viewport />
        </DockLayout>
    ),
}

/** The left and the bottom pane folded to strips of their panels' icons; a press on one opens the pane at it. */
export const Folded: StoryObj = {
    render: () => (
        <DockLayout
            panels={SIMPLE}
            defaultValue={{
                ...SIMPLE_LAYOUT,
                left: { panels: ['hierarchy', 'tweaks'], folded: true },
                bottom: { panels: ['console'], folded: true },
            }}
        >
            <Viewport />
        </DockLayout>
    ),
}

/** The bottom pane across the whole workspace, under the side panes too (`bottomSpan="full"`), as a video editor's timeline. */
export const FullWidthBottom: StoryObj = {
    name: 'Full-width bottom',
    render: () => (
        <DockLayout panels={SIMPLE} defaultValue={SIMPLE_LAYOUT} bottomSpan="full">
            <Viewport />
        </DockLayout>
    ),
}

/** A full-width bottom pane with the left pane folded: the strip stands beside the documents, over the bottom pane. */
export const FullWidthBottomFolded: StoryObj = {
    name: 'Full-width bottom, folded',
    render: () => (
        <DockLayout
            panels={SIMPLE}
            defaultValue={{ ...SIMPLE_LAYOUT, left: { panels: ['hierarchy', 'tweaks'], folded: true } }}
            bottomSpan="full"
        >
            <Viewport />
        </DockLayout>
    ),
}

/**
 * A console with its bar in the bottom pane, the log left framed and flush against the pane's edges.
 * At 390 each level toggle is a finger wide, so its hit area stays inside the pane, which never
 * scrolls sideways: only the log's own lines do.
 */
export const ConsoleAtTheEdge: StoryObj = {
    name: 'Console at the edge',
    render: function Render() {
        const [lines, setLines] = useState(SCENE_CONSOLE)
        const panels: DockPanel[] = [
            ...SIMPLE.filter((panel) => panel.id !== 'console'),
            {
                id: 'console',
                title: 'Console',
                icon: ScrollText,
                content: (
                    <LogView
                        lines={lines}
                        numbered={false}
                        defaultLevels={['info', 'warning', 'error']}
                        defaultCollapse
                        onClear={() => setLines([])}
                        className="flex-1"
                    />
                ),
            },
        ]
        return (
            <DockLayout panels={panels} defaultValue={SIMPLE_LAYOUT} bottomSpan="full">
                <Viewport />
            </DockLayout>
        )
    },
}

/** The bottom pane maximized, given the whole workspace; Escape or the restore button gives the room back. */
export const Maximized: StoryObj = {
    render: () => (
        <DockLayout panels={SIMPLE} defaultValue={{ ...SIMPLE_LAYOUT, maximized: 'bottom' }}>
            <Viewport />
        </DockLayout>
    ),
}

/** Scene and Console closed, the right and the bottom pane empty: the add button on the left brings them back. */
export const Closed: StoryObj = {
    render: () => (
        <DockLayout panels={SIMPLE} defaultValue={{ left: { panels: ['hierarchy', 'tweaks'] }, closed: ['scene', 'console'] }}>
            <Viewport />
        </DockLayout>
    ),
}

/** The layout held by the page with `value` and `onValueChange`, as an app keeps it: the documents show it as it changes. */
export const Held: StoryObj = {
    render: function Render() {
        const [layout, setLayout] = useState<DockLayoutInput | DockLayoutValue>(SIMPLE_LAYOUT)
        return (
            <DockLayout panels={SIMPLE} value={layout} onValueChange={setLayout}>
                <Code value={JSON.stringify(layout, null, 2)} language="json" title="Layout" />
            </DockLayout>
        )
    },
}

/** The simple panels with buttons of their own: the console clears its lines and the hierarchy folds every branch. */
function useActionPanels(): DockPanel[] {
    const [lines, setLines] = useState(SCENE_CONSOLE)
    const [folds, setFolds] = useState(0)
    return SIMPLE.map((panel) =>
        panel.id === 'console'
            ? {
                  ...panel,
                  content: <LogView lines={lines} numbered={false} />,
                  actions: (
                      <IconButton label="Clear" size="xs" disabled={lines.length === 0} onClick={() => setLines([])}>
                          <ListX />
                      </IconButton>
                  ),
              }
            : panel.id === 'hierarchy'
              ? {
                    ...panel,
                    content: <Tree key={folds} label="Hierarchy" nodes={SCENE_NODES} defaultExpanded={folds === 0 ? ['pier-scene'] : []} />,
                    actions: (
                        <IconButton label="Collapse all" size="xs" onClick={() => setFolds((count) => count + 1)}>
                            <ChevronsDownUp />
                        </IconButton>
                    ),
                }
              : panel,
    )
}

/**
 * Panels with buttons of their own, `actions`, in their pane's header while they are shown, before
 * the pane's add, menu and fold buttons: Console clears its lines, Hierarchy folds every branch.
 */
export const Actions: StoryObj = {
    render: function Render() {
        const panels = useActionPanels()
        return (
            <DockLayout panels={panels} defaultValue={SIMPLE_LAYOUT}>
                <Viewport />
            </DockLayout>
        )
    },
}

/** Play, pause and step for the top bar's center, the play button pressed while the scene plays. */
function PlayControls() {
    const [playing, setPlaying] = useState(false)
    return (
        <Row gap="2xs">
            <IconButton label="Play" pressed={playing} side="bottom" onClick={() => setPlaying(true)}>
                <Play />
            </IconButton>
            <IconButton label="Pause" side="bottom" onClick={() => setPlaying(false)}>
                <Pause />
            </IconButton>
            <IconButton label="Step" side="bottom">
                <StepForward />
            </IconButton>
        </Row>
    )
}

/** The lighthouse's components, as the inspector shows them. */
function LighthouseInspector() {
    const [lit, setLit] = useState(true)
    return (
        <Stack gap="none">
            <ComponentSection title="Transform" icon={<Move3d aria-hidden />}>
                <PropertyGroup>
                    <PropertyRow label="Position" htmlFor="ws-position">
                        <VectorField id="ws-position" label="Position" size="sm" defaultValue={[12, 0, -4.5]} />
                    </PropertyRow>
                    <PropertyRow label="Rotation" htmlFor="ws-rotation">
                        <VectorField id="ws-rotation" label="Rotation" size="sm" defaultValue={[0, 35, 0]} />
                    </PropertyRow>
                </PropertyGroup>
            </ComponentSection>
            <ComponentSection title="Light" icon={<Lightbulb aria-hidden />} enabled={lit} onEnabledChange={setLit}>
                <PropertyGroup>
                    <PropertyRow label="Intensity" htmlFor="ws-intensity">
                        <NumberField id="ws-intensity" label="Intensity" bare scrub size="sm" min={0} step={0.1} defaultValue={2.4} />
                    </PropertyRow>
                    <PropertyRow label="Range" htmlFor="ws-range">
                        <NumberField id="ws-range" label="Range" bare scrub size="sm" min={0} suffix="m" defaultValue={140} />
                    </PropertyRow>
                    <PropertyRow label="Shadows" htmlFor="ws-shadows">
                        <Checkbox id="ws-shadows" defaultChecked />
                    </PropertyRow>
                </PropertyGroup>
            </ComponentSection>
        </Stack>
    )
}

const DOCUMENTS: DocumentTab[] = [
    { id: 'scene', label: 'Pier scene', icon: Boxes },
    { id: 'beam', label: 'beam.lua', icon: FileCode },
]

/** The documents: the open scene and script, a tab each, over the viewport. */
function Documents() {
    const [active, setActive] = useState('scene')
    return (
        <Stack gap="none" className="h-full">
            <DocumentTabs tabs={DOCUMENTS} active={active} onActiveChange={setActive} />
            <Fill>
                <Viewport />
            </Fill>
        </Stack>
    )
}

/** The scene editor's seven panels. */
function useWorkspacePanels(): DockPanel[] {
    const [selected, setSelected] = useState<string[]>(['lighthouse'])
    return [
        {
            id: 'chat',
            title: 'Chat',
            icon: MessageSquare,
            content: (
                <PanelSection title="Chat">
                    <DescriptionList
                        size="sm"
                        items={[
                            { term: 'Asked', value: 'Make the beam sweep slower at night' },
                            { term: 'Done', value: '12 degrees a second after dusk' },
                        ]}
                    />
                </PanelSection>
            ),
        },
        {
            id: 'hierarchy',
            title: 'Hierarchy',
            icon: ListTree,
            content: (
                <Tree
                    label="Hierarchy"
                    nodes={SCENE_NODES}
                    selectionMode="multiple"
                    selectionBehavior="replace"
                    selected={selected}
                    onSelectedChange={setSelected}
                    defaultExpanded={['pier-scene', 'lighthouse']}
                />
            ),
        },
        {
            id: 'tweaks',
            title: 'Tweaks',
            icon: SlidersHorizontal,
            content: (
                <PanelSection title="Tweaks">
                    <DescriptionList size="sm" items={SCENE_TWEAKS} />
                </PanelSection>
            ),
        },
        { id: 'inspector', title: 'Inspector', icon: SquareStack, content: <LighthouseInspector /> },
        {
            id: 'scene',
            title: 'Scene',
            icon: Sun,
            content: (
                <PanelSection title="Pier scene">
                    <DescriptionList size="sm" items={SCENE_SETTINGS} />
                </PanelSection>
            ),
        },
        { id: 'project', title: 'Project', icon: FolderOpen, content: <AssetGrid label="Assets" items={SCENE_ASSETS} /> },
        { id: 'console', title: 'Console', icon: ScrollText, content: <LogView lines={SCENE_CONSOLE} numbered={false} /> },
    ]
}

const WORKSPACE_LAYOUT: DockLayoutInput = {
    left: { panels: ['hierarchy', 'chat', 'tweaks'], active: 'hierarchy' },
    right: { panels: ['inspector', 'scene'], size: 320 },
    bottom: { panels: ['project', 'console'], active: 'console' },
}

/** A scene editor: no rail, play controls in the top bar's center, and the seven panels docked around the open documents. */
function EditorWorkspace() {
    const panels = useWorkspacePanels()
    const dock = useDockLayout({ panels: panels.map((panel) => panel.id), defaultValue: WORKSPACE_LAYOUT })
    return (
        <Shell
            rail={null}
            railMode="none"
            top={
                <TopBar
                    sidebar={dock.toggle('left')}
                    trail={[{ label: 'harbor', href: '#' }, { label: 'Pier scene' }]}
                    center={<PlayControls />}
                    palette={false}
                />
            }
        >
            <DockLayout panels={panels} value={dock.value} onValueChange={dock.onValueChange} toggleOutside={['left']}>
                <Documents />
            </DockLayout>
        </Shell>
    )
}

/**
 * A scene editor's workspace: `Shell` with `railMode="none"`, the top bar's `center` holding play
 * controls, and a dock layout with Chat, Hierarchy and Tweaks on the left, Inspector and Scene on the
 * right, and Project and Console under the documents. The sidebar button in the top bar folds the left
 * pane (`useDockLayout` with `toggleOutside`), whose own fold and open buttons are not drawn.
 */
export const EditorWorkspaceStory: StoryObj = { name: 'Editor workspace', render: () => <EditorWorkspace /> }

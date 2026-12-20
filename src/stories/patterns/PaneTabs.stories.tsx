import type { Meta, StoryObj } from '@storybook/react-vite'
import { Boxes, ExternalLink, ListTree, MessageSquare, SlidersHorizontal } from 'lucide-react'
import { useState } from 'react'

import { AssetGrid } from '@winterop-com/sokkel-ui/AssetGrid'
import { DescriptionList } from '@winterop-com/sokkel-ui/DescriptionList'
import { Dock } from '@winterop-com/sokkel-ui/Dock'
import { Fill, Row, Stack } from '@winterop-com/sokkel-ui/Layout'
import { LogView, type LogLine } from '@winterop-com/sokkel-ui/LogView'
import { PaneTabs, paneTabId, type PaneTab } from '@winterop-com/sokkel-ui/PaneTabs'
import { PanelSection } from '@winterop-com/sokkel-ui/SidePanel'
import { SplitPane } from '@winterop-com/sokkel-ui/SplitPane'
import { Tree } from '@winterop-com/sokkel-ui/Tree'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from '@winterop-com/sokkel-ui/primitives/context-menu'
import { DropdownMenuItem } from '@winterop-com/sokkel-ui/primitives/dropdown-menu'
import { TooltipProvider } from '@winterop-com/sokkel-ui/primitives/tooltip'
import {
    PLAY_CONSOLE,
    PROJECT_FOLDERS,
    SCENE_ASSETS,
    SCENE_CONSOLE,
    SCENE_NODES,
    SCENE_SETTINGS,
    SCENE_TWEAKS,
} from '../fixtures/editorScene'

/**
 * A pane's own tab strip, for any side of a workspace: the tabs in small capitals, the shown one over
 * a line in the primary ink, and the pane's add and more buttons at its end. The arrows, Home and
 * End move between the tabs and Enter or Space shows one; a closable tab closes on its button, a
 * middle click, Delete or Backspace.
 */
const meta: Meta = { title: 'Patterns/Layout/Pane tabs', parameters: { layout: 'fullscreen' } }
export default meta

/** The scene editor's left pane: Chat, Hierarchy and Tweaks, each with the content it shows. */
const LEFT: PaneTab[] = [
    {
        id: 'chat',
        label: 'Chat',
        icon: MessageSquare,
        content: (
            <PanelSection title="Chat">
                <DescriptionList size="sm" items={[{ term: 'Asked', value: 'Make the beam sweep slower at night' }]} />
            </PanelSection>
        ),
    },
    {
        id: 'hierarchy',
        label: 'Hierarchy',
        icon: ListTree,
        content: <Tree label="Hierarchy" nodes={SCENE_NODES} defaultExpanded={['pier-scene', 'lighthouse']} />,
    },
    {
        id: 'tweaks',
        label: 'Tweaks',
        icon: SlidersHorizontal,
        content: (
            <PanelSection title="Tweaks">
                <DescriptionList size="sm" items={SCENE_TWEAKS} />
            </PanelSection>
        ),
    },
]

const MENU = (
    <>
        <DropdownMenuItem>Fold the pane</DropdownMenuItem>
        <DropdownMenuItem>Reset the pane</DropdownMenuItem>
    </>
)

/** A pipeline step's settings. */
const STEP = (
    <DescriptionList
        size="sm"
        items={[
            { term: 'Step', value: 'transform' },
            { term: 'Job', value: 'nightly-export' },
            { term: 'Runs on', value: 'worker' },
        ]}
    />
)

/** What checking the step found. */
const PROBLEMS: LogLine[] = [
    { at: '02:00:01', level: 'error', text: 'transform: input "orders" is not produced by fetch' },
    { at: '02:00:01', level: 'warning', text: 'transform: timeout above 30m is clamped' },
    { at: '02:00:01', level: 'warning', text: 'upload: target host api.example.org is not reachable from worker' },
]

/** The tabs over their content, Hierarchy shown, with the pane's add and more buttons. */
export const Tabs: StoryObj = {
    render: () => (
        <TooltipProvider>
            <Fill className="h-svh bg-sidebar text-sidebar-foreground">
                <PaneTabs tabs={LEFT} defaultValue="hierarchy" onAdd={() => undefined} menu={MENU} className="h-full" />
            </Fill>
        </TooltipProvider>
    ),
}

/** Tabs that close: + adds a Scene tab, and each added tab closes on its button, a middle click, Delete or Backspace. */
function Closing() {
    const [tabs, setTabs] = useState<PaneTab[]>(LEFT.slice(0, 2))
    const [shown, setShown] = useState('hierarchy')
    const add = () => {
        const id = `scene-${String(tabs.length + 1)}`
        setTabs([
            ...tabs,
            {
                id,
                label: 'Scene',
                icon: Boxes,
                closable: true,
                content: (
                    <PanelSection title="Scene">
                        <DescriptionList size="sm" items={SCENE_SETTINGS} />
                    </PanelSection>
                ),
            },
        ])
        setShown(id)
    }
    const remove = (id: string) => {
        const left = tabs.filter((tab) => tab.id !== id)
        setTabs(left)
        if (shown === id) setShown(left.at(-1)?.id ?? '')
    }
    return (
        <TooltipProvider>
            <Fill className="h-svh bg-sidebar text-sidebar-foreground">
                <PaneTabs tabs={tabs} value={shown} onValueChange={setShown} onAdd={add} onRemove={remove} className="h-full" />
            </Fill>
        </TooltipProvider>
    )
}

/** + adds a closable Scene tab and shows it; its close button, a middle click, Delete or Backspace closes it. */
export const AddAndClose: StoryObj = { name: 'Add and close', render: () => <Closing /> }

/** Every panel a left pane may hold: its three tabs and the console. */
const PANELS: PaneTab[] = [
    ...LEFT,
    { id: 'console', label: 'Console', content: <LogView lines={SCENE_CONSOLE} numbered={false} framed={false} /> },
]

/** A pane whose add button opens a menu of its closed panels; choosing one brings it back and shows it. */
function AddFromMenu() {
    const [tabs, setTabs] = useState<PaneTab[]>(LEFT.slice(0, 2).map((tab) => ({ ...tab, closable: true })))
    const [shown, setShown] = useState('hierarchy')
    const closed = PANELS.filter((panel) => !tabs.some((tab) => tab.id === panel.id))
    const remove = (id: string) => {
        const left = tabs.filter((tab) => tab.id !== id)
        setTabs(left)
        if (shown === id) setShown(left.at(-1)?.id ?? '')
    }
    return (
        <TooltipProvider>
            <Fill className="h-svh bg-sidebar text-sidebar-foreground">
                <PaneTabs
                    tabs={tabs}
                    value={shown}
                    onValueChange={setShown}
                    onRemove={remove}
                    addMenu={closed.map((tab) => (
                        <DropdownMenuItem
                            key={tab.id}
                            onClick={() => {
                                setTabs([...tabs, { ...tab, closable: true }])
                                setShown(tab.id)
                            }}
                        >
                            {tab.label}
                        </DropdownMenuItem>
                    ))}
                    className="h-full"
                />
            </Fill>
        </TooltipProvider>
    )
}

/** `addMenu`: + opens the panels this pane has closed, Tweaks and Console; one chosen comes back as a tab and shows. */
export const AddMenu: StoryObj = { name: 'Add menu', render: () => <AddFromMenu /> }

/** `renderTab`: each tab drawn inside a wrapper of the app's, here a menu of its own on a right-click. */
export const TabWrapper: StoryObj = {
    name: 'Tab wrapper',
    render: () => (
        <TooltipProvider>
            <Fill className="h-svh bg-sidebar text-sidebar-foreground">
                <PaneTabs
                    tabs={LEFT}
                    defaultValue="hierarchy"
                    renderTab={(tab, drawn) => (
                        <ContextMenu>
                            <ContextMenuTrigger render={drawn} />
                            <ContextMenuContent>
                                <ContextMenuItem>Move {tab.label} to the right pane</ContextMenuItem>
                                <ContextMenuItem>Move {tab.label} to the bottom pane</ContextMenuItem>
                            </ContextMenuContent>
                        </ContextMenu>
                    )}
                    className="h-full"
                />
            </Fill>
        </TooltipProvider>
    ),
}

/** The three sizes, `xs`, `sm` and `md` (the default), each a pane over its content. */
export const Sizes: StoryObj = {
    render: () => (
        <TooltipProvider>
            <Row gap="none" align="stretch" className="h-svh divide-x divide-border bg-sidebar text-sidebar-foreground">
                {(['xs', 'sm', 'md'] as const).map((size) => (
                    <PaneTabs
                        key={size}
                        size={size}
                        tabs={LEFT.map(({ id, label, content }) => ({ id, label, content }))}
                        defaultValue="hierarchy"
                        onAdd={() => undefined}
                        menu={MENU}
                        label={`Pane, ${size}`}
                        className="min-w-0 flex-1"
                    />
                ))}
            </Row>
        </TooltipProvider>
    ),
}

/** The tabs of a pane of findings: a `count` after a label in figures, and a `disabled` tab whose `hint` says why. */
export const Counts: StoryObj = {
    render: () => (
        <TooltipProvider>
            <Fill className="h-svh bg-sidebar text-sidebar-foreground">
                <PaneTabs
                    tabs={[
                        { id: 'step', label: 'Step', content: <PanelSection title="Step">{STEP}</PanelSection> },
                        {
                            id: 'problems',
                            label: 'Problems',
                            count: 3,
                            content: <LogView lines={PROBLEMS} numbered={false} framed={false} className="h-full" />,
                        },
                        { id: 'log', label: 'Log', disabled: true, hint: 'Not run yet' },
                    ]}
                    defaultValue="problems"
                    className="h-full"
                />
            </Fill>
        </TooltipProvider>
    ),
}

/** A right pane's strip over a panel the app draws, named by `panelId` and labelled by the shown tab. */
function OwnPanel() {
    const [shown, setShown] = useState('hierarchy')
    const panel = 'right-pane'
    const tab = LEFT.find((each) => each.id === shown) ?? LEFT[0]
    return (
        <TooltipProvider>
            <Row gap="none" align="stretch" className="h-svh bg-background text-foreground">
                <Fill />
                <Stack gap="none" className="w-80 border-s border-border bg-sidebar text-sidebar-foreground">
                    <PaneTabs
                        tabs={LEFT.map(({ id, label, icon }) => ({ id, label, icon }))}
                        value={shown}
                        onValueChange={setShown}
                        side="right"
                        menu={MENU}
                        label="Right pane"
                        panelId={panel}
                    />
                    <div role="tabpanel" id={panel} aria-labelledby={paneTabId(panel, tab.id)} className="min-h-0 flex-1 overflow-auto">
                        {tab.content}
                    </div>
                </Stack>
            </Row>
        </TooltipProvider>
    )
}

/**
 * `side="right"`: the more button's menu aligns to the strip's end. The tabs carry no content: the
 * app draws the panel, names it with `panelId`, and labels it by the shown tab's `paneTabId`.
 */
export const RightPane: StoryObj = { name: 'Right pane', render: () => <OwnPanel /> }

/** A bottom pane under the content: a step's settings, its problems counted, and its log off until it runs. */
function BottomPane() {
    return (
        <TooltipProvider>
            <Stack gap="none" className="h-svh bg-background text-foreground">
                <Fill />
                <PaneTabs
                    tabs={[
                        { id: 'step', label: 'Step', content: <PanelSection title="Step">{STEP}</PanelSection> },
                        {
                            id: 'problems',
                            label: 'Problems',
                            count: 3,
                            content: <LogView lines={PROBLEMS} numbered={false} framed={false} className="h-full" />,
                        },
                        { id: 'log', label: 'Log', disabled: true, hint: 'Not run yet' },
                    ]}
                    side="bottom"
                    size="sm"
                    menu={MENU}
                    label="Bottom pane"
                    end={
                        <Button variant="ghost" size="xs">
                            <ExternalLink aria-hidden />
                            Open run
                        </Button>
                    }
                    className="h-64 border-t border-border bg-sidebar text-sidebar-foreground"
                />
            </Stack>
        </TooltipProvider>
    )
}

/**
 * `side="bottom"`: the menu and the tooltips open upward. `end` holds the pane's own control, Open
 * run, after the more button and outside the tabs' scrolling.
 */
export const Bottom: StoryObj = { name: 'Bottom pane', render: () => <BottomPane /> }

/**
 * A dock with tabs at the bottom of the content: Project's assets and the Console's log, the strip's
 * more button opening upward, the fold control at the strip's end.
 */
function BottomDock() {
    const [open, setOpen] = useState(true)
    return (
        <TooltipProvider>
            <Stack gap="none" className="h-svh bg-background text-foreground">
                <Fill />
                <Dock
                    open={open}
                    onOpenChange={setOpen}
                    defaultValue="console"
                    menu={MENU}
                    tabs={[
                        { id: 'project', label: 'Project', content: <AssetGrid label="Assets" items={SCENE_ASSETS} /> },
                        { id: 'console', label: 'Console', content: <LogView lines={SCENE_CONSOLE} numbered={false} /> },
                    ]}
                />
            </Stack>
        </TooltipProvider>
    )
}

/** `Dock`'s tabs form: Project and Console in a pane's tab strip at the bottom, with the dock's fold control. */
export const InDock: StoryObj = { name: 'In a dock', render: () => <BottomDock /> }

/**
 * A project's folders beside the assets of the one chosen, and the console of a scene at play, in a
 * dock's tabs at the bottom of the content.
 */
function ProjectAndConsole() {
    const [open, setOpen] = useState(true)
    const [folder, setFolder] = useState<string[]>(['harbor'])
    const [lines, setLines] = useState(PLAY_CONSOLE)
    return (
        <TooltipProvider>
            <Stack gap="none" className="h-svh bg-background text-foreground">
                <Fill />
                <Dock
                    open={open}
                    onOpenChange={setOpen}
                    defaultValue="project"
                    defaultSize={320}
                    menu={MENU}
                    tabs={[
                        {
                            id: 'project',
                            label: 'Project',
                            content: (
                                <SplitPane
                                    defaultShare={0.25}
                                    minShare={0.15}
                                    maxShare={0.5}
                                    narrow="second"
                                    first={
                                        <Tree
                                            label="Folders"
                                            nodes={PROJECT_FOLDERS}
                                            selected={folder}
                                            onSelectedChange={setFolder}
                                            defaultExpanded={['assets', 'harbor']}
                                        />
                                    }
                                    second={<AssetGrid label="Harbor" items={SCENE_ASSETS} defaultView="grid" />}
                                />
                            ),
                        },
                        {
                            id: 'console',
                            label: 'Console',
                            content: (
                                <LogView
                                    lines={lines}
                                    numbered={false}
                                    framed={false}
                                    defaultLevels={['info', 'warning', 'error']}
                                    defaultCollapse
                                    defaultQuery=""
                                    filter
                                    onClear={() => setLines([])}
                                />
                            ),
                        },
                    ]}
                />
            </Stack>
        </TooltipProvider>
    )
}

/**
 * Project and Console in a dock's tabs: the folder tree beside the harbor's assets, which switch
 * between tiles and a list; and the console with its level toggles and counts, repeats folded with
 * a count, a filter that hides the lines that miss it, and Clear.
 */
export const ProjectConsole: StoryObj = { name: 'Project and console', render: () => <ProjectAndConsole /> }

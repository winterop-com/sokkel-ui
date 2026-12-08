import type { Meta, StoryObj } from '@storybook/react-vite'
import { Boxes, ListTree, MessageSquare, SlidersHorizontal } from 'lucide-react'
import { useState } from 'react'

import { AssetGrid } from '@winterop-com/sokkel-ui/AssetGrid'
import { DescriptionList } from '@winterop-com/sokkel-ui/DescriptionList'
import { Dock } from '@winterop-com/sokkel-ui/Dock'
import { Fill, Stack } from '@winterop-com/sokkel-ui/Layout'
import { LogView } from '@winterop-com/sokkel-ui/LogView'
import { PaneTabs, type PaneTab } from '@winterop-com/sokkel-ui/PaneTabs'
import { PanelSection } from '@winterop-com/sokkel-ui/SidePanel'
import { Tree } from '@winterop-com/sokkel-ui/Tree'
import { DropdownMenuItem } from '@winterop-com/sokkel-ui/primitives/dropdown-menu'
import { TooltipProvider } from '@winterop-com/sokkel-ui/primitives/tooltip'
import { SCENE_ASSETS, SCENE_CONSOLE, SCENE_NODES, SCENE_SETTINGS, SCENE_TWEAKS } from '../fixtures/editorScene'

/**
 * A pane's own tab strip, for any side of a workspace: the tabs in small capitals, the shown one over
 * a line in the primary ink, and the pane's add and more buttons at its end. The arrows, Home and
 * End move between the tabs and Enter or Space shows one; a closable tab closes on its button, a
 * middle click, Delete or Backspace.
 */
const meta: Meta = { title: 'Patterns/Pane tabs', parameters: { layout: 'fullscreen' } }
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

/** The three sizes, `xs`, `sm` and `md` (the default), each a strip alone over a panel the app draws. */
export const Sizes: StoryObj = {
    render: () => (
        <TooltipProvider>
            <Stack gap="lg" className="bg-sidebar p-4 text-sidebar-foreground">
                {(['xs', 'sm', 'md'] as const).map((size) => (
                    <PaneTabs
                        key={size}
                        size={size}
                        tabs={LEFT.map(({ id, label }) => ({ id, label }))}
                        defaultValue="hierarchy"
                        onAdd={() => undefined}
                        menu={MENU}
                    />
                ))}
            </Stack>
        </TooltipProvider>
    ),
}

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

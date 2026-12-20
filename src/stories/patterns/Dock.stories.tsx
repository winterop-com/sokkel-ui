import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState, type ReactNode } from 'react'

import { AssetGrid } from '@winterop-com/sokkel-ui/AssetGrid'
import { DescriptionList } from '@winterop-com/sokkel-ui/DescriptionList'
import { Dock } from '@winterop-com/sokkel-ui/Dock'
import { Fill, Stack } from '@winterop-com/sokkel-ui/Layout'
import { LogView } from '@winterop-com/sokkel-ui/LogView'
import type { PaneTab } from '@winterop-com/sokkel-ui/PaneTabs'
import { PanelSection } from '@winterop-com/sokkel-ui/SidePanel'
import { DropdownMenuItem } from '@winterop-com/sokkel-ui/primitives/dropdown-menu'
import { TooltipProvider } from '@winterop-com/sokkel-ui/primitives/tooltip'
import { SCENE_ASSETS, SCENE_CONSOLE, SCENE_SETTINGS } from '../fixtures/editorScene'

/**
 * A panel along the bottom of the content, for a log, a terminal or a result: a head bar with its
 * title or its tabs, and the fold control at its end. Its top edge drags to resize it.
 */
const meta: Meta = { title: 'Patterns/Layout/Dock', parameters: { layout: 'fullscreen' } }
export default meta

/** The content above the dock, and the dock at the bottom of it. */
function Ground({ children }: { children: ReactNode }) {
    return (
        <TooltipProvider>
            <Stack gap="none" className="h-svh bg-background text-foreground">
                <Fill />
                {children}
            </Stack>
        </TooltipProvider>
    )
}

const MENU = (
    <>
        <DropdownMenuItem>Fold the dock</DropdownMenuItem>
        <DropdownMenuItem>Reset the dock</DropdownMenuItem>
    </>
)

function Titled({ open: start = true }: { open?: boolean }) {
    const [open, setOpen] = useState(start)
    return (
        <Ground>
            <Dock title="Console" open={open} onOpenChange={setOpen}>
                <LogView lines={SCENE_CONSOLE} numbered={false} framed={false} />
            </Dock>
        </Ground>
    )
}

/** Folded: only the head bar shows, and its control unfolds it. */
export const Folded: StoryObj = { render: () => <Titled open={false} /> }

/** A title over the console's log; the fold control folds it to its head bar. */
export const Title: StoryObj = { render: () => <Titled /> }

function Tabbed() {
    const [open, setOpen] = useState(true)
    return (
        <Ground>
            <Dock
                open={open}
                onOpenChange={setOpen}
                defaultValue="console"
                menu={MENU}
                tabs={[
                    { id: 'project', label: 'Project', content: <AssetGrid label="Assets" items={SCENE_ASSETS} /> },
                    { id: 'console', label: 'Console', content: <LogView lines={SCENE_CONSOLE} numbered={false} framed={false} /> },
                ]}
            />
        </Ground>
    )
}

/** The tabs form: Project and Console in a pane's tab strip at the bottom, the more button opening upward. */
export const Tabs: StoryObj = { render: () => <Tabbed /> }

/** A scene's settings, as an added tab shows them. */
const SCENE = (
    <PanelSection title="Scene">
        <DescriptionList size="sm" items={SCENE_SETTINGS} />
    </PanelSection>
)

const consoleTab: PaneTab = {
    id: 'console',
    label: 'Console',
    content: <LogView lines={SCENE_CONSOLE} numbered={false} framed={false} />,
}

function Closing() {
    const [open, setOpen] = useState(true)
    const [tabs, setTabs] = useState<PaneTab[]>([
        consoleTab,
        {
            id: 'scene-2',
            label: 'Scene',
            closable: true,
            content: SCENE,
        },
    ])
    const [shown, setShown] = useState('scene-2')
    const add = () => {
        const id = `scene-${String(tabs.length + 1)}`
        setTabs([...tabs, { id, label: 'Scene', closable: true, content: SCENE }])
        setShown(id)
    }
    const remove = (id: string) => {
        const left = tabs.filter((tab) => tab.id !== id)
        setTabs(left)
        if (shown === id) setShown(left.at(-1)?.id ?? '')
    }
    return (
        <Ground>
            <Dock open={open} onOpenChange={setOpen} value={shown} onValueChange={setShown} onAdd={add} onRemove={remove} tabs={tabs} />
        </Ground>
    )
}

/** `onAdd` and `onRemove`: + adds a closable Scene tab and shows it; its close button, a middle click, Delete or Backspace closes it. */
export const AddAndClose: StoryObj = { name: 'Add and close', render: () => <Closing /> }

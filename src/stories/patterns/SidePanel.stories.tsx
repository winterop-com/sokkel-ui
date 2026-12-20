import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState, type ReactNode } from 'react'

import { Row } from '@winterop-com/sokkel-ui/Layout'
import { PanelSection, SidePanel } from '@winterop-com/sokkel-ui/SidePanel'
import { DropdownMenuItem } from '@winterop-com/sokkel-ui/primitives/dropdown-menu'
import { TooltipProvider } from '@winterop-com/sokkel-ui/primitives/tooltip'
import { runPanelTabs } from '../fixtures/runPanel'

/**
 * The right-hand panel beside a page, here a Tidevann run's: its tabs a tablist over the content,
 * their tabpanel. The arrows, Home and End move between the tabs and Enter or Space shows one. On a
 * phone in a `Shell` with `panelStrip` the tabs move to a strip at the foot of the screen (see the
 * Shell's Panel tabs stories).
 */
const meta: Meta = { title: 'Patterns/Layout/Side panel' }
export default meta

/** The panel at the page's right edge, the full height of the canvas. */
function Edge({ children }: { children: ReactNode }) {
    return (
        <Row gap="none" align="stretch" justify="end" className="h-svh bg-background text-foreground">
            {children}
        </Row>
    )
}

/** A run's Details, Log and Outputs, the log shown. */
export const Tabs: StoryObj = {
    render: () => (
        <Edge>
            <SidePanel tabs={runPanelTabs()} defaultActive="log" />
        </Edge>
    ),
}

/** One tab: a heading names the panel, as nothing is there to switch to. */
export const SoleTitle: StoryObj = {
    name: 'One tab',
    render: () => (
        <Edge>
            <SidePanel tabs={runPanelTabs(1)} />
        </Edge>
    ),
}

/** One tab drawn as a tablist of one with `soleTab="tab"`, for a panel whose tabs come and go. */
export const SoleTab: StoryObj = {
    name: 'Sole tab',
    render: () => (
        <Edge>
            <SidePanel tabs={runPanelTabs(1)} soleTab="tab" />
        </Edge>
    ),
}

/**
 * A panel on the window's left (`side="left"`), its resize edge at its right, with an add button and
 * a more button holding the panel's menu at its header's end; the added tabs close.
 */
function LeftPanel() {
    const [tabs, setTabs] = useState(runPanelTabs())
    const add = () => {
        const id = `notes-${String(tabs.length + 1)}`
        setTabs([...tabs, { id, label: 'Notes', closable: true, content: <PanelSection title="Notes">nightly-export</PanelSection> }])
    }
    return (
        <TooltipProvider>
            <Row gap="none" align="stretch" className="h-svh bg-background text-foreground">
                <SidePanel
                    side="left"
                    tabs={tabs}
                    defaultActive="log"
                    onAdd={add}
                    onRemove={(id) => setTabs(tabs.filter((tab) => tab.id !== id))}
                    menu={<DropdownMenuItem>Reset the panel</DropdownMenuItem>}
                />
            </Row>
        </TooltipProvider>
    )
}

/** A left panel with add and more buttons; added tabs close on their button, a middle click, Delete or Backspace. */
export const Left: StoryObj = { render: () => <LeftPanel /> }

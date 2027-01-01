import type { Meta, StoryObj } from '@storybook/react-vite'
import { CalendarClock, Pause, Play, StepForward, Workflow } from 'lucide-react'
import { useState } from 'react'

import { IconButton } from '@winterop-com/sokkel-ui/IconButton'
import { Fill, Row, Stack } from '@winterop-com/sokkel-ui/Layout'
import { placeCommands } from '@winterop-com/sokkel-ui/lib/commands'
import { PageHeader } from '@winterop-com/sokkel-ui/PageHeader'
import { TooltipProvider } from '@winterop-com/sokkel-ui/primitives/tooltip'
import { Rail, type RailGroup } from '@winterop-com/sokkel-ui/Rail'
import { Section, Surface } from '@winterop-com/sokkel-ui/Section'
import { Page, Shell } from '@winterop-com/sokkel-ui/Shell'
import { SubNav } from '@winterop-com/sokkel-ui/SubNav'
import { TopBar, type TopBarProps } from '@winterop-com/sokkel-ui/TopBar'
import { Tree } from '@winterop-com/sokkel-ui/Tree'

/**
 * The shell's top bar: the trail to the current screen at its start and the palette's button at its
 * end. The trail ends at the current screen by default; an app whose page heading names the screen
 * ends it at the screen above, every crumb a link.
 */
const meta: Meta = { title: 'Patterns/Frame/Top bar', parameters: { layout: 'fullscreen' } }
export default meta

const PLACES: RailGroup[] = [
    {
        id: 'operate',
        entries: [
            { id: 'runs', label: 'Runs', icon: Play, href: '#', active: true },
            { id: 'schedules', label: 'Schedules', icon: CalendarClock, href: '#' },
            { id: 'jobs', label: 'Jobs', icon: Workflow, href: '#' },
        ],
    },
]

function Frame(props: TopBarProps) {
    return (
        <TooltipProvider>
            <Shell rail={<Rail name="Tidevann" groups={PLACES} />} top={<TopBar onSearch={() => undefined} {...props} />}>
                <Page>
                    <PageHeader title="Run 1842" description="nightly-export, started by ada at 02:00." />
                </Page>
            </Shell>
        </TooltipProvider>
    )
}

/** The trail ends at the current screen, plain words marked as the page; on a phone only it is shown. */
export const Current: StoryObj = {
    render: () => <Frame trail={[{ label: 'harbor', href: '#' }, { label: 'Runs', href: '#' }, { label: 'Run 1842' }]} />,
}

/**
 * The trail holds only the screens above, the page's heading naming the current one: every crumb is
 * a link and a chevron follows the last; on a phone the last crumb alone is the way back.
 */
export const Ancestors: StoryObj = {
    render: () => (
        <Frame
            trailEnds="ancestor"
            trail={[
                { label: 'harbor', href: '#' },
                { label: 'Runs', href: '#' },
            ]}
        />
    ),
}

/**
 * The trail in less and less room. The long screens above give way first, down to a letter or two. Then the
 * first ones go, and the current screen stays.
 */
export const NarrowTrail: StoryObj = {
    render: () => (
        <Stack gap="md" className="p-4">
            {[420, 230, 170, 70].map((width) => (
                <div key={width} data-room={width} style={{ width, maxWidth: '100%' }}>
                    <Row gap="none" className="h-shell-top border border-border">
                        <TopBar
                            palette={false}
                            trail={[
                                { label: 'Harbor and its piers', href: '#' },
                                { label: 'Trips', href: '#' },
                                { label: 'nightly-export' },
                            ]}
                        />
                    </Row>
                </div>
            ))}
        </Stack>
    ),
}

function WithSidebar() {
    const [open, setOpen] = useState(true)
    return (
        <TooltipProvider>
            <Shell
                rail={null}
                railMode="none"
                top={
                    <TopBar
                        sidebar={{ open, onOpenChange: setOpen }}
                        trail={[{ label: 'harbor', href: '#' }, { label: 'Nightly export' }]}
                        onSearch={() => undefined}
                    />
                }
            >
                <Row gap="none" align="stretch" className="h-full">
                    <SubNav label="Pages" title="Pages" from="md" open={open} onOpenChange={setOpen}>
                        <Tree
                            label="Pages"
                            nodes={[
                                { id: 'nightly-export', label: 'Nightly export' },
                                { id: 'import-orders', label: 'Import orders' },
                            ]}
                            selected={['nightly-export']}
                        />
                    </SubNav>
                    <Fill>
                        <Page>
                            <PageHeader title="Nightly export" description="What the job does, step by step." />
                        </Page>
                    </Fill>
                </Row>
            </Shell>
        </TooltipProvider>
    )
}

/** The sidebar button at the start of the bar (`sidebar`), in a frame without a rail. Mod+B presses it. */
export const Sidebar: StoryObj = { render: () => <WithSidebar /> }

/** Play, pause and step, the play button pressed while the scene plays. */
function PlayControls() {
    const [playing, setPlaying] = useState(false)
    return (
        <Row gap="xs">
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

/**
 * Play controls in the bar's `center`, centered on it whatever the trail and the palette's button
 * beside them hold; on a phone they wrap to a row of their own under the trail.
 */
export const Center: StoryObj = {
    render: () => <Frame trail={[{ label: 'harbor', href: '#' }, { label: 'Pier scene' }]} center={<PlayControls />} />,
}

/**
 * A top bar drawn as a specimen on a page of a shell that holds the palette: the shell's own bar
 * keeps the palette's button, and the specimen, given `palette={false}`, leaves it out.
 */
export const Specimen: StoryObj = {
    render: () => (
        <TooltipProvider>
            <Shell
                rail={<Rail name="Tidevann" groups={PLACES} />}
                palette={placeCommands(PLACES, () => undefined)}
                top={<TopBar trail={[{ label: 'harbor', href: '#' }, { label: 'Parts' }]} />}
            >
                <Page>
                    <PageHeader title="Parts" description="The pieces Tidevann's screens are made of." />
                    <Section title="Top bar" description="The trail to the current screen, without the palette's button.">
                        <Surface pad>
                            <TopBar
                                palette={false}
                                trail={[{ label: 'harbor', href: '#' }, { label: 'Runs', href: '#' }, { label: 'Run 1842' }]}
                            />
                        </Surface>
                    </Section>
                </Page>
            </Shell>
        </TooltipProvider>
    ),
}

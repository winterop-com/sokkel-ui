import type { Meta, StoryObj } from '@storybook/react-vite'

import { VIEWPORT_PLACEMENTS, ViewportOverlay } from '@winterop-com/sokkel-ui-scene/ViewportOverlay'
import { Stack } from '@winterop-com/sokkel-ui/Layout'
import { Badge } from '@winterop-com/sokkel-ui/primitives/badge'

/** Floating pieces pinned to a corner or an edge of the box they stand in. */
const meta: Meta = { title: 'Scene/Viewport overlay' }
export default meta

/** Every placement in one box: the four corners and the middle of each edge, each naming itself. */
export const Placements: StoryObj = {
    render: () => (
        <Stack gap="none" className="relative h-svh bg-canvas">
            {VIEWPORT_PLACEMENTS.map((placement) => (
                <ViewportOverlay key={placement} placement={placement}>
                    <Badge variant="secondary">{placement}</Badge>
                </ViewportOverlay>
            ))}
        </Stack>
    ),
}

/**
 * Pieces drawn as floating bars: a toolbar down the left edge with a `label` for screen readers, and
 * one turned across the bottom edge by `orientation`, against the way that edge would run them.
 */
export const Bars: StoryObj = {
    render: () => (
        <Stack gap="none" className="relative h-svh bg-canvas">
            <ViewportOverlay placement="left" bar label="Layers">
                <Badge variant="secondary">Ground</Badge>
                <Badge variant="secondary">Props</Badge>
            </ViewportOverlay>
            <ViewportOverlay placement="bottom" bar orientation="vertical" label="Layers">
                <Badge variant="secondary">Lights</Badge>
                <Badge variant="secondary">Cameras</Badge>
            </ViewportOverlay>
        </Stack>
    ),
}

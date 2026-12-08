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

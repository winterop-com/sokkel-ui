import type { Meta, StoryObj } from '@storybook/react-vite'

import { TransformSpace } from '@winterop-com/sokkel-ui-scene/TransformSpace'
import { TransformTools } from '@winterop-com/sokkel-ui-scene/TransformTools'
import { Row, Stack } from '@winterop-com/sokkel-ui/Layout'

/** The tool bar and the space switch of a 3D viewport, on their own. */
const meta: Meta = { title: 'Scene/Transform tools' }
export default meta

/** All five tools down a column, move picked; each names itself and its key in a tooltip. */
export const Tools: StoryObj = {
    render: () => (
        <Stack className="p-6">
            <TransformTools />
        </Stack>
    ),
}

/** Fewer tools across a row: move, rotate and scale, with rotate picked. */
export const Fewer: StoryObj = {
    render: () => (
        <Stack className="p-6">
            <TransformTools tools={['move', 'rotate', 'scale']} defaultValue="rotate" orientation="horizontal" />
        </Stack>
    ),
}

/** The space switch in world and in local, which a press flips. */
export const Space: StoryObj = {
    render: () => (
        <Row className="p-6">
            <TransformSpace />
            <TransformSpace defaultValue="local" />
        </Row>
    ),
}

import type { Meta, StoryObj } from '@storybook/react-vite'

import { TransformSpace } from '@winterop-com/sokkel-ui-scene/TransformSpace'
import { TransformTools } from '@winterop-com/sokkel-ui-scene/TransformTools'
import { Row } from '@winterop-com/sokkel-ui/Layout'

/** The tool bar and the space switch of a 3D viewport, on their own. */
const meta: Meta = { title: 'Scene/Transform tools', parameters: { frame: 'padded' } }
export default meta

/** All five tools down a column, move picked; each names itself and its key in a tooltip. */
export const Tools: StoryObj = {
    render: () => <TransformTools />,
}

/** Fewer tools across a row: move, rotate and scale, with rotate picked. */
export const Fewer: StoryObj = {
    render: () => <TransformTools tools={['move', 'rotate', 'scale']} defaultValue="rotate" orientation="horizontal" />,
}

/** The two sizes side by side: sm, the default a viewport's bar takes, and md. */
export const Sizes: StoryObj = {
    render: () => (
        <Row gap="lg" align="start" wrap>
            <TransformTools size="sm" />
            <TransformTools size="md" />
            <TransformSpace size="sm" />
            <TransformSpace size="md" />
        </Row>
    ),
}

/** The space switch in world and in local, which a press flips. */
export const Space: StoryObj = {
    render: () => (
        <Row>
            <TransformSpace />
            <TransformSpace defaultValue="local" />
        </Row>
    ),
}

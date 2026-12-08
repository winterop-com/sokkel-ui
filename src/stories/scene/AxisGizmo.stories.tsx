import type { Meta, StoryObj } from '@storybook/react-vite'

import { AxisGizmo } from '@winterop-com/sokkel-ui-scene/AxisGizmo'
import { Row } from '@winterop-com/sokkel-ui/Layout'

/** The axes of a 3D viewport, turned as its camera is; pressing an end looks down that axis. */
const meta: Meta = { title: 'Scene/Axis gizmo' }
export default meta

/** In perspective, X, Y and Z toward the viewer and their far ends faint; press an end to look down it. */
export const Persp: StoryObj = {
    render: () => (
        <Row className="p-6">
            <AxisGizmo />
        </Row>
    ),
}

/** Looking down from above, front and back, and from the right: the view's name stands under each. */
export const Views: StoryObj = {
    render: () => (
        <Row className="p-6" gap="lg">
            <AxisGizmo defaultView="top" />
            <AxisGizmo defaultView="front" />
            <AxisGizmo defaultView="back" />
            <AxisGizmo defaultView="right" />
        </Row>
    ),
}

/** The small size, with the view's name hidden. */
export const Small: StoryObj = {
    render: () => (
        <Row className="p-6">
            <AxisGizmo size="sm" hideLabel />
        </Row>
    ),
}

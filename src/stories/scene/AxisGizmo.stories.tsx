import type { Meta, StoryObj } from '@storybook/react-vite'

import { AxisGizmo } from '@winterop-com/sokkel-ui-scene/AxisGizmo'
import { Row } from '@winterop-com/sokkel-ui/Layout'

/** The axes of a 3D viewport, turned as its camera is; pressing an end looks down that axis. */
const meta: Meta = { title: 'Scene/Axis gizmo', parameters: { frame: 'padded' } }
export default meta

/** In perspective, X, Y and Z toward the viewer and their far ends faint; press an end to look down it. */
export const Perspective: StoryObj = {
    render: () => <AxisGizmo />,
}

/** Looking down from above, front and back, and from the right: the view's name stands under each. */
export const Views: StoryObj = {
    render: () => (
        <Row gap="lg" wrap>
            <AxisGizmo defaultView="top" />
            <AxisGizmo defaultView="front" />
            <AxisGizmo defaultView="back" />
            <AxisGizmo defaultView="right" />
        </Row>
    ),
}

/**
 * Turned by `orientation`, a camera's turn as a quaternion, as an app gives it for a viewport the
 * gizmo does not stand in: here a quarter turn about Y and a tilt down.
 */
export const Turned: StoryObj = {
    render: () => (
        <Row gap="lg" wrap>
            <AxisGizmo orientation={[0, 0.3827, 0, 0.9239]} />
            <AxisGizmo orientation={[-0.2391, 0.3696, 0.099, 0.8924]} />
        </Row>
    ),
}

/** The small size, with the view's name hidden. */
export const Small: StoryObj = {
    render: () => <AxisGizmo size="sm" hideLabel />,
}

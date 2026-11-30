import type { Meta, StoryObj } from '@storybook/react-vite'

import { Row, Stack } from '@winterop-com/sokkel-ui/Layout'
import { LineBadge } from '@winterop-com/sokkel-ui/LineBadge'
import { LINES } from '../fixtures/departures'

/** A transit line's code in its color, as a departure board, a timetable or a notice names it. */
const meta: Meta = { title: 'Patterns/Line badge', parameters: { frame: 'padded' } }
export default meta

/** One line, its name said after the code and shown on hover. */
export const One: StoryObj = { render: () => <LineBadge {...LINES.h1} /> }

/** Every line of the fixture in its hue, then one with none, in the foreground. */
export const Lines: StoryObj = {
    render: () => (
        <Row gap="sm" wrap>
            {Object.values(LINES).map((line) => (
                <LineBadge key={line.code} {...line} />
            ))}
            <LineBadge code="N9" name="Night bus" />
        </Row>
    ),
}

/** The three sizes: small in a dense list, medium in a page, large on a board read across a hall. */
export const Sizes: StoryObj = {
    render: () => (
        <Stack gap="md">
            {(['sm', 'md', 'lg'] as const).map((size) => (
                <Row key={size} gap="sm">
                    {Object.values(LINES).map((line) => (
                        <LineBadge key={line.code} {...line} size={size} />
                    ))}
                </Row>
            ))}
        </Stack>
    ),
}

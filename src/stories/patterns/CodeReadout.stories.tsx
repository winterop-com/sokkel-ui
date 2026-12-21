import type { Meta, StoryObj } from '@storybook/react-vite'

import { CodeReadout } from '@winterop-com/sokkel-ui/CodeReadout'
import { Columns, Stack } from '@winterop-com/sokkel-ui/Layout'

/**
 * A short code shown to be read out or typed by hand elsewhere: large in the code face, spaced,
 * with a button that copies it, heard one character at a time by a screen reader.
 */
const meta: Meta = { title: 'Patterns/Values/Code readout', parameters: { frame: 'padded' } }
export default meta

/** A code with its label and a line under it. */
export const Plain: StoryObj = {
    render: () => (
        <CodeReadout label="Pairing code" value="481226" group={3} note="Type it on the sensor at site 4 to pair it with harbor." />
    ),
}

/** The one thing on the screen to read out, at the display size on a tile of its own. */
export const Large: StoryObj = {
    render: () => (
        <div className="max-w-sm">
            <CodeReadout
                variant="tile"
                size="lg"
                label="Desk code"
                value="H4RB7Q"
                group={3}
                note="Read it out to the person at the desk. It works until 18:00."
            />
        </div>
    ),
}

/** A fresh code beside the one it replaced, which no longer works: quiet, without its copy button. */
export const Expired: StoryObj = {
    render: () => (
        <Columns count={2} min="md" gap="md">
            <CodeReadout variant="tile" label="Pairing code" value="902114" group={3} note="Works for 10 minutes." />
            <CodeReadout variant="tile" label="Pairing code" value="481226" group={3} expired note="Replaced by a new code." />
        </Columns>
    ),
}

/** Longer codes, in groups of four and as one run, wrapping by group on a narrow screen. */
export const Long: StoryObj = {
    render: () => (
        <Stack gap="lg">
            <CodeReadout label="Recovery code" value="H4RB7Q2XLARK" group={4} />
            <CodeReadout label="Order reference" value="IMPORT4812" />
        </Stack>
    ),
}

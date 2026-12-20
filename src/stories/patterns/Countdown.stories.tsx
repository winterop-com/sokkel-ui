import type { Meta, StoryObj } from '@storybook/react-vite'

import { Countdown } from '@winterop-com/sokkel-ui/Countdown'
import { Stack } from '@winterop-com/sokkel-ui/Layout'

/**
 * The time left before a deadline, emptying by itself from a start to an end. Each story holds the
 * clock still with `now`, so it draws the same every time; without `now` it keeps time itself.
 */
const meta: Meta = { title: 'Patterns/Values/Countdown', parameters: { frame: 'column' } }
export default meta

const START = '2026-11-02T09:00:00Z'
const END = '2026-11-02T09:02:00Z'

/** Two minutes to confirm the run of nightly-export, 82 seconds of them left. */
export const Bar: StoryObj = {
    render: () => <Countdown label="Confirm the run within" start={START} end={END} now="2026-11-02T09:00:38Z" />,
}

/** The last seconds, in the critical tone. */
export const LastSeconds: StoryObj = {
    name: 'Last seconds',
    render: () => <Countdown label="Confirm the run within" start={START} end={END} now="2026-11-02T09:01:53Z" />,
}

/** Once the time is up: quiet, saying so. */
export const Ended: StoryObj = {
    render: () => <Countdown label="Confirm the run within" start={START} end={END} now="2026-11-02T09:02:30Z" />,
}

/** A small ring before the time, for a row or a card's corner, in each of its three states. */
export const Ring: StoryObj = {
    render: () => (
        <Stack gap="sm">
            <Countdown shape="ring" label="Pairing code" start={START} end={END} now="2026-11-02T09:00:38Z" />
            <Countdown shape="ring" label="Pairing code" start={START} end={END} now="2026-11-02T09:01:53Z" />
            <Countdown shape="ring" label="Pairing code" start={START} end={END} now="2026-11-02T09:02:30Z" />
        </Stack>
    ),
}

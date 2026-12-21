import type { Meta, StoryObj } from '@storybook/react-vite'

import { Stack } from '@winterop-com/sokkel-ui/Layout'
import { ServiceNotice } from '@winterop-com/sokkel-ui/ServiceNotice'
import { LINES } from '../fixtures/departures'

/**
 * A notice of trouble on a line, as a traffic page lists them: an incident, work under way or work
 * planned, its stretch and its times, unfolding into what happens and what it may touch.
 */
const meta: Meta = { title: 'Patterns/Monitoring/Service notice', parameters: { frame: 'padded' } }
export default meta

const OPERATORS = [
    { label: 'Tidevann trains', href: 'https://example.org/trains' },
    { label: 'Tidevann buses', href: 'https://example.org/buses' },
]

/** Folded: its kind's mark, the stretch, and when it runs and was last changed. */
export const Folded: StoryObj = {
    render: () => (
        <ServiceNotice title="Harbor – Juniper" kind="planned" from="06.12 00:30" to="08.12 05:00" updated="28.11 14:02">
            The line between harbor and juniper is closed while the tracks are renewed. Buses run in its place.
        </ServiceNotice>
    ),
}

/** Unfolded: what happens, the lines and the stations it may touch, and the links out, each saying it opens another site. */
export const Unfolded: StoryObj = {
    render: () => (
        <ServiceNotice
            title="Harbor – Juniper"
            kind="planned"
            from="06.12 00:30"
            to="08.12 05:00"
            updated="28.11 14:02"
            lines={[LINES.h1, LINES.j4]}
            stations={['Harbor', 'North quay', 'Old town', 'Juniper']}
            links={OPERATORS}
            defaultOpen
        >
            The line between harbor and juniper is closed while the tracks are renewed. Buses run in its place.
        </ServiceNotice>
    ),
}

/** A list of each kind: an incident with no end yet, work under way at night, and planned work. */
export const Kinds: StoryObj = {
    render: () => (
        <Stack gap="md">
            <ServiceNotice
                title="Juniper – Airport"
                kind="incident"
                from="30.11 11:40"
                updated="30.11 11:52"
                lines={[LINES.h2, LINES.x1]}
                stations={['Juniper', 'Airport']}
            >
                A signal fault stops trains between juniper and the airport. We expect to know more at twelve.
            </ServiceNotice>
            <ServiceNotice
                title="Larkspur – Riverside"
                kind="work"
                from="25.11 23:00"
                to="13.12 05:00"
                updated="24.11 09:15"
                lines={[LINES.r10]}
            >
                Work on the bridge at night: the last trains of each evening are replaced by buses.
            </ServiceNotice>
            <ServiceNotice
                title="Harbor station"
                kind="planned"
                from="14.12 10:00"
                to="14.12 16:00"
                updated="30.11 08:00"
                lines={[LINES.h1, LINES.h2]}
                stations={['Harbor']}
            >
                Trains do not stop at harbor while its platforms are rebuilt.
            </ServiceNotice>
        </Stack>
    ),
}

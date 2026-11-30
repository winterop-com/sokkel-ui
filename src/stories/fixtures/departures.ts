import type { Departure } from '@winterop-com/sokkel-ui/DepartureBoard'
import type { ServiceNoticeLine } from '@winterop-com/sokkel-ui/ServiceNotice'

/** Tidevann's lines between harbor, juniper and larkspur, each in its color. */
export const LINES = {
    h1: { code: 'H1', hue: 'blue', name: 'Harbor – Larkspur' },
    h2: { code: 'H2', hue: 'teal', name: 'Harbor – Airport' },
    j4: { code: 'J4', hue: 'green', name: 'Juniper – Old town' },
    r10: { code: 'R10', hue: 1, name: 'Larkspur – Riverside' },
    x1: { code: 'X1', hue: 'violet', name: 'Airport express' },
} as const satisfies Record<string, ServiceNoticeLine>

/** A station's next departures at five to twelve, as its board shows them. */
export const DEPARTURES: Departure[] = [
    { id: 'd1', time: '11:59', line: LINES.h1, destination: 'Larkspur', track: '3', via: ['North quay', 'Old town', 'Hillcrest'] },
    { id: 'd2', time: '12:00', line: LINES.r10, destination: 'Riverside', track: '1', via: ['Juniper', 'Mill bridge'] },
    {
        id: 'd3',
        time: '12:05',
        line: LINES.h2,
        destination: 'Airport',
        track: '5',
        status: 'cancelled',
        note: 'Cancelled between Juniper and the airport',
    },
    {
        id: 'd4',
        time: '12:09',
        expected: '12:16',
        status: 'delayed',
        line: LINES.j4,
        destination: 'Old town',
        track: '4',
        via: ['Juniper', 'Market'],
    },
    {
        id: 'd5',
        time: '12:10',
        line: LINES.h1,
        destination: 'Hillcrest',
        track: '1',
        status: 'replaced',
        note: 'A bus runs in its place from the station square',
    },
    { id: 'd6', time: '12:12', line: LINES.x1, destination: 'Airport', track: '2', status: 'changed', note: 'Leaves from track 2' },
    { id: 'd7', time: '12:16', line: LINES.r10, destination: 'Larkspur', track: '5', via: ['Mill bridge'] },
    { id: 'd8', time: '12:18', line: LINES.j4, destination: 'Juniper', track: '6', via: ['North quay', 'Old town'] },
]

import type { Meta, StoryObj } from '@storybook/react-vite'

import { DepartureBoard } from '@winterop-com/sokkel-ui/DepartureBoard'
import { DEPARTURES } from '../fixtures/departures'

/**
 * A station's departures as its board shows them: the time, the line, where it goes, how it runs,
 * the track and where it calls, under a head with the clock.
 */
const meta: Meta = { title: 'Patterns/Monitoring/Departure board', parameters: { frame: 'padded' } }
export default meta

/** Nothing leaves: the board says so under its head. */
export const Empty: StoryObj = { render: () => <DepartureBoard departures={[]} clock="11:55" /> }

/** Three departures running as planned, each with its stops. */
export const OnTime: StoryObj = {
    name: 'On time',
    render: () => <DepartureBoard departures={DEPARTURES.filter((one) => one.status === undefined)} clock="11:55" />,
}

/**
 * A morning's board: one cancelled past juniper, one late with its new time, one replaced by a bus
 * and one moved to another track, each said in the warning color with its mark and what it means in
 * place of its stops. Narrow the canvas and each row's stops and note go under where it goes.
 */
export const Troubles: StoryObj = { render: () => <DepartureBoard departures={DEPARTURES} clock="11:55" /> }

/** The same board in two languages at the head, as a station shows it to travelers from abroad. */
export const TwoLanguages: StoryObj = {
    name: 'Two languages',
    render: () => <DepartureBoard departures={DEPARTURES} subtitle="Avganger" clock="11:55" />,
}

/** Large, for a screen on a wall read from across a hall. */
export const Wall: StoryObj = { render: () => <DepartureBoard departures={DEPARTURES} subtitle="Avganger" clock="11:55" size="lg" /> }

/**
 * Rows in their own tone and words: one about to leave in the critical ink, its mark pulsing, one
 * filling up in the warning ink, each saying its state in its own word in the status column.
 */
export const Tones: StoryObj = {
    render: () => (
        <DepartureBoard
            clock="11:58"
            departures={[
                { ...DEPARTURES[0], via: undefined, tone: 'critical', statusWord: 'Boarding', note: 'Doors close in one minute' },
                { ...DEPARTURES[1], via: undefined, tone: 'warning', statusWord: 'Full', note: 'Standing room only' },
                ...DEPARTURES.slice(6),
            ]}
        />
    ),
}

/**
 * Fitted to its room, as a board on a wall that never scrolls: the rows that fit, then how many more
 * there are, counting twelve the app did not send. Resize the canvas and the count follows.
 */
export const Fitted: StoryObj = {
    render: () => (
        <div className="h-80">
            <DepartureBoard departures={DEPARTURES} clock="11:55" fit more={12} />
        </div>
    ),
}

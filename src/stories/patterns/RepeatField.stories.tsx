import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'

import { RepeatField, type RepeatRule } from '@winterop-com/sokkel-ui/calendar/RepeatField'

/** How an event repeats, as an event's form asks it, the rule said in a line under it. */
const meta: Meta = { title: 'Patterns/Forms/Repeat field', parameters: { frame: 'padded' } }
export default meta

/** The event's first start: Thursday 3 December 2026, 10:00. */
const FIRST = new Date(2026, 11, 3, 10)

function Repeat({ start = null }: { start?: RepeatRule | null }) {
    const [rule, setRule] = useState<RepeatRule | null>(start)
    return (
        <div className="max-w-md">
            <RepeatField id="repeat" value={rule} onValueChange={setRule} first={FIRST} today="2026-12-01" />
        </div>
    )
}

/** An event that does not repeat: the choice alone, its ready rules named from Thursday 3 December. */
export const Never: StoryObj = { render: () => <Repeat /> }

/** Every week on Thursday, with no end. */
export const Weekly: StoryObj = { render: () => <Repeat start={{ frequency: 'weekly' }} /> }

/** Every month on the 3rd, until a last day. */
export const Until: StoryObj = { render: () => <Repeat start={{ frequency: 'monthly', until: '2027-06-30' }} /> }

/**
 * A custom rule: every two weeks on Monday and Thursday, ten times. The weekdays are toggled, and
 * the period and how many of it are chosen beside each other.
 */
export const Custom: StoryObj = {
    render: () => <Repeat start={{ frequency: 'weekly', interval: 2, weekdays: [1, 4], count: 10 }} />,
}

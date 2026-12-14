import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'

import { Stack } from '@winterop-com/sokkel-ui/Layout'
import { OneTimeCodeField } from '@winterop-com/sokkel-ui/OneTimeCodeField'

/**
 * A short code typed into its places, such as the one a sign-in sends to a phone: digits only, with
 * the number keyboard and `autocomplete="one-time-code"`, a code pasted whole filling every place.
 */
const meta: Meta = { title: 'Primitives/Inputs/One-time code field', parameters: { frame: 'column' } }
export default meta

/** Six places, empty, with where the code was sent beside the label. */
export const Plain: StoryObj = {
    render: function Render() {
        const [code, setCode] = useState('')
        return (
            <OneTimeCodeField
                id="plain-code"
                label="Sign-in code"
                hint="sent to ada@example.org"
                help="The code works for 10 minutes."
                value={code}
                onValueChange={setCode}
            />
        )
    },
}

/** Two groups of three with a dash between, half typed. */
export const Groups: StoryObj = {
    render: () => <OneTimeCodeField id="groups-code" label="Sign-in code" groups={[3, 3]} defaultValue="481" />,
}

/**
 * The server's refusal at the field: said under the places, the one thing to read on such a form,
 * and behind the issue mark with `issuePlacement="mark"`.
 */
export const Refused: StoryObj = {
    render: () => (
        <Stack gap="lg">
            <OneTimeCodeField
                id="refused-below"
                label="Sign-in code"
                defaultValue="481226"
                groups={[3, 3]}
                error="That code has expired. Ask for a new one."
            />
            <OneTimeCodeField
                id="refused-mark"
                label="Sign-in code"
                defaultValue="481226"
                error="That code is not right. Check it and try again."
                issuePlacement="mark"
            />
        </Stack>
    ),
}

/** Letters and digits, eight of them, as a recovery code is written. */
export const Letters: StoryObj = {
    render: () => (
        <OneTimeCodeField
            id="letters-code"
            label="Recovery code"
            length={8}
            groups={[4, 4]}
            characters="alphanumeric"
            defaultValue="H4RB"
        />
    ),
}

/** Shut with a `reason` while a new code is on its way. */
export const Shut: StoryObj = {
    render: () => <OneTimeCodeField id="shut-code" label="Sign-in code" reason="A new code is on its way to ada@example.org." />,
}

import type { Meta, StoryObj } from '@storybook/react-vite'

import { DescriptionList } from '@winterop-com/sokkel-ui/DescriptionList'
import { Stack } from '@winterop-com/sokkel-ui/Layout'
import { PhoneNumber } from '@winterop-com/sokkel-ui/PhoneNumber'

/**
 * A phone number as a value: written as given after a phone glyph, and a `tel:` link that calls it
 * on a phone, its target a finger tall there.
 */
const meta: Meta = { title: 'Patterns/Values/Phone number', parameters: { frame: 'padded' } }
export default meta

/** Numbers written as countries write them, each dialed with its separators taken out, and one drawn `plain`. */
export const Plain: StoryObj = {
    render: () => (
        <Stack gap="sm">
            <PhoneNumber value="+47 22 33 44 55" />
            <PhoneNumber value="+1 (555) 010-0199" />
            <PhoneNumber value="020 7946 0018" />
            <PhoneNumber value="+47 22 33 44 55" plain />
        </Stack>
    ),
}

/** The on-call contacts of the harbor project as facts, each number a link that calls. */
export const Facts: StoryObj = {
    render: () => (
        <div className="max-w-md">
            <DescriptionList
                items={[
                    { term: 'On call', value: 'ada' },
                    { term: 'Phone', value: <PhoneNumber value="+47 22 33 44 55" /> },
                    { term: 'Backup', value: 'grace' },
                    { term: 'Backup phone', value: <PhoneNumber value="+47 915 55 012" /> },
                ]}
            />
        </div>
    ),
}

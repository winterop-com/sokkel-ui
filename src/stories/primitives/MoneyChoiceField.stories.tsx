import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'

import { Stack } from '@winterop-com/sokkel-ui/Layout'
import { MoneyChoiceField } from '@winterop-com/sokkel-ui/MoneyChoiceField'

/**
 * A sum chosen from a few or typed: the sums offered as one segmented choice and Other, which opens
 * a money field under them. The value is in minor units either way.
 */
const meta: Meta = { title: 'Primitives/Inputs/Money choice field', parameters: { frame: 'column' } }
export default meta

/** Three monthly budgets and Other, nothing chosen until a press. */
export const Plain: StoryObj = {
    render: function Render() {
        const [budget, setBudget] = useState<number | null>(null)
        return (
            <Stack gap="lg" className="max-w-md">
                <MoneyChoiceField
                    id="plain-budget"
                    label="Monthly budget"
                    help="Runs on harbor stop once the month has spent it."
                    currency="USD"
                    amounts={[5000, 10000, 25000]}
                    min={1000}
                    max={100000}
                    value={budget}
                    onValueChange={setBudget}
                />
            </Stack>
        )
    },
}

/** A sum given that is none of those offered opens Other with it, here in kroner and the nb-NO locale. */
export const Other: StoryObj = {
    render: () => (
        <Stack gap="lg" className="max-w-md">
            <MoneyChoiceField
                id="other-budget"
                label="Monthly budget"
                currency="NOK"
                locale="nb-NO"
                amounts={[50000, 100000, 250000]}
                min={10000}
                defaultValue={72500}
            />
        </Stack>
    ),
}

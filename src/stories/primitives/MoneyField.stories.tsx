import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'

import { Stack } from '@winterop-com/sokkel-ui/Layout'
import { MoneyField } from '@winterop-com/sokkel-ui/MoneyField'

/**
 * A sum of money typed in and held in minor units of its currency, written in the locale with the
 * currency's decimals and its symbol or code where the locale puts it. A sum finer than one minor
 * unit, and a sum outside the bounds, are said with the issue mark once the field is left.
 */
const meta: Meta = { title: 'Primitives/Inputs/Money field', parameters: { frame: 'column' } }
export default meta

/** A monthly budget in dollars, held as 25000 cents, and an empty one. */
export const Plain: StoryObj = {
    render: function Render() {
        const [budget, setBudget] = useState<number | null>(25000)
        return (
            <Stack gap="lg" className="max-w-sm">
                <MoneyField
                    id="plain-budget"
                    label="Monthly budget"
                    currency="USD"
                    min={0}
                    value={budget}
                    onValueChange={setBudget}
                    help="Runs on harbor stop once the month has spent it."
                />
                <MoneyField id="plain-cap" label="Spend cap" currency="USD" min={0} placeholder="0.00" />
            </Stack>
        )
    },
}

/** The same sum in three locales: the mark and the decimal mark move with the locale, and the yen has no decimals. */
export const Locales: StoryObj = {
    render: () => (
        <Stack gap="lg" className="max-w-sm">
            <MoneyField id="locales-nb" label="Budget (nb-NO)" currency="NOK" locale="nb-NO" defaultValue={125050} />
            <MoneyField id="locales-de" label="Budget (de-DE)" currency="EUR" locale="de-DE" defaultValue={125050} />
            <MoneyField id="locales-ja" label="Budget (ja-JP)" currency="JPY" locale="ja-JP" defaultValue={125050} />
            <MoneyField id="locales-code" label="Budget (code)" currency="NOK" display="code" defaultValue={125050} />
        </Stack>
    ),
}

/** A stepper that moves the sum ten dollars at a time, within its bounds. */
export const Stepper: StoryObj = {
    render: () => (
        <Stack gap="lg" className="max-w-sm">
            <MoneyField id="stepper-cap" label="Daily cap" currency="USD" min={1000} max={50000} step={1000} stepper defaultValue={5000} />
        </Stack>
    ),
}

/** Bounds and decimals: a sum over `max` is said with the bound in its currency, and a third decimal is refused. */
export const Bounds: StoryObj = {
    render: () => (
        <Stack gap="lg" className="max-w-sm">
            <MoneyField id="bounds-cap" label="Daily cap" currency="USD" min={1000} max={50000} defaultValue={72000} />
            <MoneyField id="bounds-credit" label="Credit" currency="NOK" locale="nb-NO" min={-100000} defaultValue={-2500} />
        </Stack>
    ),
}

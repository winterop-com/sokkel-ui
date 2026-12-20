import type { Meta, StoryObj } from '@storybook/react-vite'

import { LineItems, type LineItem } from '@winterop-com/sokkel-ui/LineItems'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@winterop-com/sokkel-ui/primitives/card'

/**
 * Lines of money with their total: each sum at the right in tabular figures, a credit in the good
 * ink with the minus sign, a rule before the total in the strong weight, and a note under it.
 */
const meta: Meta = { title: 'Patterns/Values/Line items', parameters: { frame: 'padded' } }
export default meta

const MONTH: LineItem[] = [
    { label: 'Worker hours', amount: 5040 },
    { label: 'Storage', amount: 1200 },
    { label: 'Data transfer', amount: 385 },
]

/** Three lines and their sum. */
export const Short: StoryObj = {
    render: () => <LineItems label="This month" items={MONTH} currency="USD" className="max-w-sm" />,
}

const HARBOR: LineItem[] = [
    { id: 'hours', label: 'Worker hours', detail: '42 hours at $1.20', amount: 5040 },
    { id: 'scheduler', label: 'Scheduler', detail: 'Hourly runs for nightly-export and sync-inventory', amount: 1500 },
    { id: 'storage', label: 'Storage', detail: '120 GB at $0.10', amount: 1200 },
    { id: 'transfer', label: 'Data transfer', amount: 385 },
    { id: 'credit', label: 'Credit', detail: 'For the api outage on November 4', amount: -1000 },
]

/** A month's bill for a project in a card: details under the lines, a credit, and the tax the total includes. */
export const Bill: StoryObj = {
    render: () => (
        <Card className="max-w-md">
            <CardHeader>
                <CardTitle>harbor</CardTitle>
                <CardDescription>November 2026</CardDescription>
            </CardHeader>
            <CardContent>
                <LineItems label="November 2026" items={HARBOR} currency="USD" note="Includes $14.25 in tax." />
            </CardContent>
        </Card>
    ),
}

/** In Norwegian kroner and the nb-NO locale, with a total of its own named "Due". */
export const Locale: StoryObj = {
    render: () => (
        <LineItems
            label="November 2026"
            items={[
                { label: 'Worker hours', amount: 54400 },
                { label: 'Storage', amount: 12950 },
                { label: 'Credit', amount: -10800 },
            ]}
            currency="NOK"
            locale="nb-NO"
            total={56550}
            totalLabel="Due"
            note="Includes 25% VAT."
            className="max-w-sm"
        />
    ),
}

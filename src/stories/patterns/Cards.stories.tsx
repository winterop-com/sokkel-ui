import type { Meta, StoryObj } from '@storybook/react-vite'
import { CalendarClock, ListChecks, Play } from 'lucide-react'
import { useState } from 'react'

import { ItemCard } from '@winterop-com/sokkel-ui/ItemCard'
import { Columns } from '@winterop-com/sokkel-ui/Layout'
import { StatusChip } from '@winterop-com/sokkel-ui/StatusChip'
import { DropdownMenuItem } from '@winterop-com/sokkel-ui/primitives/dropdown-menu'
import { Artwork } from '@winterop-com/sokkel-ui-media/Artwork'

/**
 * The card for one thing, in its four uses: plain content, a card that leads somewhere, a set of
 * cards to choose one from, and cards with artwork on top.
 */
function Ground({ children }: { children: React.ReactNode }) {
    return (
        <Columns count="fill" min="lg" gap="lg">
            {children}
        </Columns>
    )
}

const MENU = (
    <>
        <DropdownMenuItem>Rename</DropdownMenuItem>
        <DropdownMenuItem>Archive</DropdownMenuItem>
    </>
)

function Plain() {
    return (
        <Ground>
            <ItemCard
                title="Larkspur"
                code="larkspur"
                description="Exports, imports and the nightly digest for the finance team."
                status={<StatusChip status="failed" label="1 failing" />}
                facts={[
                    { label: 'Jobs', value: '7' },
                    { label: 'Runs today', value: '312' },
                    { label: 'Owner', value: 'ada' },
                ]}
                menu={MENU}
            />
            <ItemCard
                title="Harbor"
                code="harbor"
                description="Inventory sync with the three warehouses."
                status={<StatusChip status="succeeded" label="all passing" />}
                facts={[
                    { label: 'Jobs', value: '4' },
                    { label: 'Runs today', value: '96' },
                    { label: 'Owner', value: 'grace' },
                ]}
                menu={MENU}
            />
            <ItemCard
                code="juniper"
                description="A project with no name of its own shows its code as the title."
                facts={[{ label: 'Jobs', value: '0' }]}
            />
        </Ground>
    )
}

function Icons() {
    return (
        <Ground>
            <ItemCard
                icon={<ListChecks />}
                title="Tasks"
                code="tidevann-tasks"
                href="#"
                description="Lists, a quick add, and tasks edited in place."
                facts={[
                    { label: 'Open', value: '11' },
                    { label: 'Due today', value: '4' },
                ]}
            />
            <ItemCard
                icon={<Play />}
                title="Runs"
                code="tidevann-runs"
                href="#"
                description="Job runs in a table, with a run opened beside it."
                status={<StatusChip status="running" label="3 running" />}
                facts={[
                    { label: 'Today', value: '312' },
                    { label: 'Failed', value: '2' },
                ]}
            />
            <ItemCard
                icon={<CalendarClock />}
                title="Schedules"
                code="tidevann-schedules"
                href="#"
                description="When each job runs next, and the runs it skipped."
                facts={[{ label: 'Jobs', value: '18' }]}
            />
        </Ground>
    )
}

function Linked() {
    return (
        <Ground>
            {['nightly-export', 'import-orders', 'rebuild-index'].map((job, index) => (
                <ItemCard
                    key={job}
                    code={job}
                    href="#"
                    description={
                        [
                            'Writes yesterday’s orders to the export bucket.',
                            'Reads new orders from the api every 15 minutes.',
                            'Rebuilds the search index each night.',
                        ][index]
                    }
                    status={<StatusChip status={(['failed', 'running', 'succeeded'] as const)[index]} />}
                    facts={[
                        { label: 'Schedule', value: ['02:00 daily', 'every 15 min', '01:40 daily'][index] },
                        { label: 'Last run', value: ['4.2s', '1m 12s', '6m 03s'][index] },
                    ]}
                    menu={MENU}
                />
            ))}
        </Ground>
    )
}

function Choose() {
    const [plan, setPlan] = useState('team')
    const plans = [
        { id: 'solo', title: 'Solo', description: 'One person, five jobs, a week of history.', price: 'Free' },
        { id: 'team', title: 'Team', description: 'Up to 20 people, unlimited jobs, 90 days of history.', price: '$24 / month' },
        { id: 'org', title: 'Organization', description: 'Single sign-on, audit log, a year of history.', price: '$96 / month' },
    ]
    return (
        <Ground>
            {plans.map((entry) => (
                <ItemCard
                    key={entry.id}
                    title={entry.title}
                    description={entry.description}
                    facts={[{ label: 'Price', value: entry.price }]}
                    selected={plan === entry.id}
                    onSelect={() => setPlan(entry.id)}
                />
            ))}
        </Ground>
    )
}

function Media() {
    return (
        <Ground>
            <ItemCard
                title="Northern Coast"
                code="album-0412"
                href="#"
                media={<Artwork cover={{ motif: 'wave', from: 'blue', to: 'teal' }} wide />}
                facts={[
                    { label: 'Tracks', value: '11' },
                    { label: 'Length', value: '46 min' },
                ]}
            />
            <ItemCard
                title="Valley Road"
                code="album-0388"
                href="#"
                media={<Artwork cover={{ motif: 'peaks', from: 'green', to: 'amber' }} wide />}
                facts={[
                    { label: 'Tracks', value: '9' },
                    { label: 'Length', value: '38 min' },
                ]}
            />
            <ItemCard
                title="Desert Morning"
                code="album-0371"
                href="#"
                media={<Artwork cover={{ motif: 'sun', from: 'pink', to: 'violet' }} wide />}
                facts={[
                    { label: 'Tracks', value: '12' },
                    { label: 'Length', value: '51 min' },
                ]}
            />
        </Ground>
    )
}

const meta: Meta = { title: 'Patterns/Data/Cards', parameters: { frame: 'padded' } }
export default meta

/**
 * Cards with their content alone: a title and code, a description, a status, facts and a menu, and
 * a card with no name of its own that shows its code.
 */
export const Plain_: StoryObj = { name: 'Plain', render: () => <Plain /> }
/** Cards led by an icon on a tile, saying what kind of thing each is; each leads to its app. */
export const Icon_: StoryObj = { name: 'With icon', render: () => <Icons /> }
/** Cards that each lead to a job's page, with its status, schedule, last run and a menu. */
export const Linked_: StoryObj = { name: 'Interactive', render: () => <Linked /> }
/** Cards to choose one plan from, the chosen one marked. */
export const Choose_: StoryObj = { name: 'Selectable', render: () => <Choose /> }
/** Cards with album artwork on top, each leading to its album. */
export const Media_: StoryObj = { name: 'With media', render: () => <Media /> }

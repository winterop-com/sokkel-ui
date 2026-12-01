import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'

import { NetworkGraph, type NetworkLayout, type NetworkLink, type NetworkNode } from '@winterop-com/sokkel-ui-graph/NetworkGraph'
import { Stage } from './Frame'

/** Tidevann's notes and the links between them, each note colored by its folder. */
const NOTES: NetworkNode[] = [
    { id: 'export', label: 'Nightly export', group: 'Jobs' },
    { id: 'inventory', label: 'Sync inventory', group: 'Jobs' },
    { id: 'index', label: 'Rebuild index', group: 'Jobs' },
    { id: 'digest', label: 'Send digest', group: 'Jobs' },
    { id: 'orders', label: 'Import orders', group: 'Jobs' },
    { id: 'retry', label: 'Retry a run', group: 'Runbooks' },
    { id: 'oncall', label: 'On call', group: 'Runbooks' },
    { id: 'rotate', label: 'Rotate the api keys', group: 'Runbooks' },
    { id: 'harbor', label: 'harbor', group: 'Projects' },
    { id: 'juniper', label: 'juniper', group: 'Projects' },
    { id: 'larkspur', label: 'larkspur', group: 'Projects' },
    { id: 'ada', label: 'ada', group: 'People' },
    { id: 'grace', label: 'grace', group: 'People' },
    { id: 'linus', label: 'linus', group: 'People' },
    { id: 'margaret', label: 'margaret', group: 'People' },
    { id: 'sync', label: 'Weekly sync', group: 'Meetings' },
    { id: 'review', label: 'Quarter review', group: 'Meetings' },
    { id: 'day-1', label: '2026-11-09', group: 'Daily' },
    { id: 'day-2', label: '2026-11-08', group: 'Daily' },
    { id: 'retention', label: 'Export retention', faint: true },
    { id: 'reading', label: 'Reading list', group: 'Inbox' },
    { id: 'ideas', label: 'Ideas', group: 'Inbox' },
]

const LINKS: NetworkLink[] = [
    ['export', 'retry'],
    ['export', 'larkspur'],
    ['export', 'ada'],
    ['export', 'digest'],
    ['export', 'retention'],
    ['inventory', 'harbor'],
    ['inventory', 'retry'],
    ['inventory', 'grace'],
    ['index', 'juniper'],
    ['index', 'linus'],
    ['digest', 'larkspur'],
    ['digest', 'margaret'],
    ['orders', 'juniper'],
    ['orders', 'retry'],
    ['oncall', 'retry'],
    ['oncall', 'rotate'],
    ['oncall', 'grace'],
    ['rotate', 'harbor'],
    ['sync', 'grace'],
    ['sync', 'ada'],
    ['sync', 'linus'],
    ['sync', 'export'],
    ['review', 'harbor'],
    ['review', 'juniper'],
    ['review', 'larkspur'],
    ['review', 'margaret'],
    ['day-1', 'sync'],
    ['day-1', 'export'],
    ['day-2', 'inventory'],
    ['day-2', 'oncall'],
].map(([source, target]) => ({ source: source as string, target: target as string }))

function Network({ nodes, links, meta, layout }: { nodes: NetworkNode[]; links: NetworkLink[]; meta: string; layout?: NetworkLayout }) {
    const [current, setCurrent] = useState<string | null>('export')
    return (
        <Stage title="Graph" meta={meta}>
            <NetworkGraph
                nodes={nodes}
                links={links}
                layout={layout}
                current={current}
                onSelect={(id) => id !== null && setCurrent(id)}
                words={{ label: 'Notes' }}
            />
        </Stage>
    )
}

const meta: Meta = { title: 'Graphs/Network' }
export default meta

type Story = StoryObj

/** Three notes, two of them linked to the third. */
export const Short: Story = {
    render: () => (
        <Network
            nodes={NOTES.slice(0, 3)}
            links={[
                { source: 'export', target: 'inventory' },
                { source: 'export', target: 'index' },
            ]}
            meta="Three notes"
        />
    ),
}

/**
 * A vault of notes colored by folder, larger the more links they have: pointing at one lights it, its
 * links and its neighbors; choosing one rings it as the note open now. A note linked to that does not
 * exist is faint, and the notes with no link stand in a row under the rest.
 */
export const Vault: Story = { render: () => <Network nodes={NOTES} links={LINKS} meta={`${String(NOTES.length)} notes`} /> }

/**
 * The same vault laid out live by forces: linked notes pull together and every note pushes the
 * others away until the network settles. Drag a dot and its neighbors follow while the rest make
 * room; let it go and it settles back among them.
 */
export const Live: Story = {
    render: () => <Network nodes={NOTES} links={LINKS} layout="force" meta={`${String(NOTES.length)} notes, live`} />,
}

/** Tidevann's services, jobs and people, and how each stands to the others. */
const PARTS: NetworkNode[] = [
    { id: 'api', label: 'api', group: 'Services' },
    { id: 'worker', label: 'worker', group: 'Services' },
    { id: 'scheduler', label: 'scheduler', group: 'Services' },
    { id: 'export', label: 'nightly-export', group: 'Jobs' },
    { id: 'inventory', label: 'sync-inventory', group: 'Jobs' },
    { id: 'digest', label: 'send-digest', group: 'Jobs' },
    { id: 'ada', label: 'ada', group: 'People' },
    { id: 'grace', label: 'grace', group: 'People' },
    { id: 'harbor', label: 'harbor', group: 'Projects' },
]

const RELATIONS: NetworkLink[] = [
    { source: 'scheduler', target: 'export', label: 'starts', directed: true },
    { source: 'scheduler', target: 'inventory', label: 'starts', directed: true },
    { source: 'scheduler', target: 'digest', label: 'starts', directed: true },
    { source: 'worker', target: 'export', label: 'runs', directed: true },
    { source: 'worker', target: 'inventory', label: 'runs', directed: true },
    { source: 'api', target: 'worker', label: 'queues for', directed: true },
    { source: 'ada', target: 'export', label: 'owns', directed: true },
    { source: 'grace', target: 'inventory', label: 'owns', directed: true },
    { source: 'grace', target: 'digest', label: 'reviews', directed: true, dashed: true },
    { source: 'export', target: 'harbor', label: 'writes to', directed: true },
    { source: 'ada', target: 'grace', label: 'pairs with' },
]

/**
 * Links that read one way, each labeled with how its source stands to its target and ending in an
 * arrowhead at the target's dot; a link with no direction has none, and one not settled is dashed.
 */
export const Labeled: Story = {
    name: 'Labeled links',
    render: () => <Network nodes={PARTS} links={RELATIONS} meta="How the parts stand" />,
}

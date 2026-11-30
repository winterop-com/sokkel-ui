import { ChipBar } from '@winterop-com/sokkel-ui/ChipBar'
import { Stack } from '@winterop-com/sokkel-ui/Layout'
import { PageHeader } from '@winterop-com/sokkel-ui/PageHeader'
import { GraphCanvas } from '@winterop-com/sokkel-ui-graph/GraphCanvas'
import { useNodeGraph, type GraphItem, type GraphLink } from '@winterop-com/sokkel-ui-graph/use-node-graph'
import { useMemo, useState } from 'react'
import { go } from 'tidevann-shared/router'

import type { CaseView } from '../desk'
import { counted } from '../format'
import { ENTITY_ICONS, ENTITY_KINDS, ENTITY_PLURALS, ENTITY_WORDS, confidenceWord, type EntityKind } from '../model'

/** How sure a link is, as the line is drawn: firm, or dashed when it is no better than even. */
function dashed(confidence: number): boolean {
    return confidence <= 2
}

/**
 * The case's entities and the links between them, each entity a box with its kind's icon and each
 * link labeled with how it reads; a link no better than an even chance is dashed. A box opens its
 * entity; the kinds narrow what is drawn.
 */
export function Graph({ view }: { view: CaseView }) {
    const [kind, setKind] = useState<'all' | EntityKind>('all')
    const caseId = view.row.id
    const present = ENTITY_KINDS.filter((one) => view.entities.some((row) => row.kind === one))
    // The graph is laid out again only when what it draws changes, not on every tick of the desk.
    const signature = JSON.stringify([
        kind,
        view.entities.map((row) => [row.id, row.name, row.kind, row.confidence]),
        view.links.map((link) => [link.id, link.from, link.to, link.relation, link.confidence]),
    ])
    const { items, edges } = useMemo(() => {
        const shown = view.entities.filter((row) => kind === 'all' || row.kind === kind)
        const ids = new Set(shown.map((row) => row.id))
        const kept = view.links.filter((link) => ids.has(link.from) && ids.has(link.to))
        const nodes: GraphItem[] = shown.map((row) => ({
            id: row.id,
            data: {
                code: ENTITY_WORDS[row.kind].toLowerCase(),
                name: row.name,
                icon: ENTITY_ICONS[row.kind],
                shape: row.kind === 'site' ? 'round' : 'box',
                hint: `${row.summary} Confidence: ${confidenceWord(row.confidence).toLowerCase()}.`,
            },
        }))
        const lines: GraphLink[] = kept.map((link) => ({
            source: link.from,
            target: link.to,
            label: link.relation,
            arrow: true,
            dashed: dashed(link.confidence),
        }))
        return { items: nodes, edges: lines }
        // oxlint-disable-next-line react-hooks/exhaustive-deps -- the signature says when what is drawn changes
    }, [signature])
    const graph = useNodeGraph(items, edges, { direction: 'right' })
    return (
        <Stack gap="section" className="h-full">
            <PageHeader
                title="Graph"
                count={`${counted(items.length, 'entity', 'entities')}, ${counted(edges.length, 'link')}`}
                description="Each entity and how it links to the others, read along the arrows. A dashed link is no better than an even chance. Press an entity to open it."
            />
            <ChipBar
                label="Kind"
                value={kind}
                onValueChange={setKind}
                chips={[{ value: 'all', label: 'All' }, ...present.map((one) => ({ value: one, label: ENTITY_PLURALS[one] }))]}
            />
            <GraphCanvas
                nodes={graph.nodes}
                edges={graph.edges}
                settled={graph.settled}
                direction="right"
                frame="filled"
                onSelect={(id) => {
                    if (id !== null) go(`/cases/${caseId}/entities/${id}`)
                }}
                words={{ label: 'The entities and their links' }}
                className="min-h-96 flex-1"
            />
        </Stack>
    )
}

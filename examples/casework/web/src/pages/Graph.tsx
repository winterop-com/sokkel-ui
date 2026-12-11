import { ChipBar } from '@winterop-com/sokkel-ui/ChipBar'
import { Stack } from '@winterop-com/sokkel-ui/Layout'
import { PageHeader } from '@winterop-com/sokkel-ui/PageHeader'
import { NetworkGraph, type NetworkLink, type NetworkNode } from '@winterop-com/sokkel-ui-graph/NetworkGraph'
import { useMemo, useState } from 'react'
import { navigate } from '@winterop-com/sokkel-ui/hooks/use-hash-route.shared'

import type { CaseView } from '../desk'
import { counted } from '../format'
import { ENTITY_KINDS, ENTITY_PLURALS, ENTITY_WORDS, type EntityKind } from '../model'

/** How sure a link is, as the line is drawn: firm, or dashed when it is no better than even. */
function dashed(confidence: number): boolean {
    return confidence <= 2
}

/**
 * The case's entities and the links between them as a network, each entity a dot in its kind's
 * color and each link labeled with how it reads, along its arrow; a link no better than an even
 * chance is dashed. A dot opens its entity; the kinds narrow what is drawn.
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
    const { nodes, links } = useMemo(() => {
        const shown = view.entities.filter((row) => kind === 'all' || row.kind === kind)
        const ids = new Set(shown.map((row) => row.id))
        const kept = view.links.filter((link) => ids.has(link.from) && ids.has(link.to))
        const dots: NetworkNode[] = shown.map((row) => ({ id: row.id, label: row.name, group: ENTITY_WORDS[row.kind] }))
        const lines: NetworkLink[] = kept.map((link) => ({
            source: link.from,
            target: link.to,
            label: link.relation,
            directed: true,
            dashed: dashed(link.confidence),
        }))
        return { nodes: dots, links: lines }
        // oxlint-disable-next-line react-hooks/exhaustive-deps -- the signature says when what is drawn changes
    }, [signature])
    return (
        <Stack gap="section" className="h-full">
            <PageHeader
                title="Graph"
                count={`${counted(nodes.length, 'entity', 'entities')}, ${counted(links.length, 'link')}`}
                description="Each entity, colored by its kind, and how it links to the others, read along the arrows. A dashed link is no better than an even chance. Point at an entity to light its links; press it to open it."
            />
            <ChipBar
                label="Kind"
                value={kind}
                onValueChange={setKind}
                chips={[{ value: 'all', label: 'All' }, ...present.map((one) => ({ value: one, label: ENTITY_PLURALS[one] }))]}
            />
            <NetworkGraph
                nodes={nodes}
                links={links}
                frame="filled"
                onSelect={(id) => {
                    if (id !== null) navigate(`/cases/${caseId}/entities/${id}`)
                }}
                words={{ label: 'The entities and their links' }}
                className="min-h-96 flex-1"
            />
        </Stack>
    )
}

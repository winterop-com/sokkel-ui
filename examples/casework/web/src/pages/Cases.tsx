import { DataTable, type DataColumn } from '@winterop-com/sokkel-ui/DataTable'
import { PageHeader } from '@winterop-com/sokkel-ui/PageHeader'
import { PersonAvatar } from '@winterop-com/sokkel-ui/PersonAvatar'
import { Rating } from '@winterop-com/sokkel-ui/Rating'
import { StatusChip } from '@winterop-com/sokkel-ui/StatusChip'
import { TagChips } from '@winterop-com/sokkel-ui/TagChips'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { navigate } from '@winterop-com/sokkel-ui/hooks/use-hash-route.shared'

import { useDesk, type Desk } from '../desk'
import { formatAgo } from '../format'
import { CASE_STATUSES, type CaseRow } from '../model'
import { NewCaseDialog } from '../parts/dialogs'

interface CaseLine extends CaseRow {
    entityCount: number
    captureCount: number
    unreviewed: number
    findingCount: number
}

function columns(now: number): DataColumn<CaseLine>[] {
    return [
        {
            id: 'name',
            header: 'Case',
            width: 'minmax(16rem,2fr)',
            hideable: false,
            stackTitle: 'free',
            sortValue: (row) => row.name,
            cell: (row) => (
                <span className="flex min-w-0 flex-col">
                    <span className="truncate font-medium">{row.name}</span>
                    <span className="truncate text-muted-foreground">{row.summary}</span>
                </span>
            ),
        },
        {
            id: 'status',
            header: 'Status',
            width: '7.5rem',
            sortValue: (row) => row.status,
            stack: 'secondary',
            cell: (row) => <StatusChip status={row.status} statuses={CASE_STATUSES} />,
        },
        {
            id: 'confidence',
            header: 'Confidence',
            width: '7rem',
            sortValue: (row) => row.confidence,
            stack: 'none',
            cell: (row) => <Rating label="Confidence" value={row.confidence} size="sm" />,
        },
        {
            id: 'lead',
            header: 'Lead',
            width: '7rem',
            sortValue: (row) => row.lead,
            stack: 'secondary',
            cell: (row) => (
                <span className="flex items-center gap-2">
                    <PersonAvatar name={row.lead} size="sm" />
                    {row.lead}
                </span>
            ),
        },
        {
            id: 'tags',
            header: 'Tags',
            width: 'minmax(8rem,1fr)',
            stack: 'none',
            cell: (row) => <TagChips tags={row.tags} max={3} />,
        },
        {
            id: 'entities',
            header: 'Entities',
            width: '5.5rem',
            align: 'end',
            sortValue: (row) => row.entityCount,
            stack: 'none',
            cell: (row) => row.entityCount,
        },
        {
            id: 'evidence',
            header: 'Evidence',
            width: '7rem',
            align: 'end',
            sortValue: (row) => row.captureCount,
            stack: 'secondary',
            cell: (row) => (row.unreviewed > 0 ? `${String(row.captureCount)} (${String(row.unreviewed)} new)` : row.captureCount),
        },
        {
            id: 'findings',
            header: 'Findings',
            width: '5.5rem',
            align: 'end',
            sortValue: (row) => row.findingCount,
            stack: 'none',
            cell: (row) => row.findingCount,
        },
        {
            id: 'updated',
            header: 'Updated',
            width: '7rem',
            align: 'end',
            sortValue: (row) => row.updated,
            stack: 'secondary',
            cell: (row) => formatAgo(row.updated, now),
        },
    ]
}

/** Every case with its counts, for the list. */
export function caseLines(desk: Desk): CaseLine[] {
    return desk.cases
        .map((row) => {
            const mine = desk.captures.filter((capture) => capture.case === row.id)
            return {
                ...row,
                entityCount: desk.entities.filter((entity) => entity.case === row.id).length,
                captureCount: mine.length,
                unreviewed: mine.filter((capture) => !capture.reviewed).length,
                findingCount: desk.findings.filter((finding) => finding.case === row.id).length,
            }
        })
        .sort((a, b) => b.updated - a.updated)
}

/** Every case, the latest changed first, with its state, confidence, lead and counts; New opens one. */
export function Cases() {
    const desk = useDesk()
    const [creating, setCreating] = useState(false)
    const lines = caseLines(desk)
    const tags = [...new Set(desk.cases.flatMap((row) => row.tags))].sort()
    return (
        <>
            <PageHeader
                title="Cases"
                count={lines.length}
                description="Each case is one question about public information, worked from its sources to a findings report."
                actions={
                    <Button onClick={() => setCreating(true)}>
                        <Plus />
                        New
                    </Button>
                }
            />
            <DataTable
                rowHeight="auto"
                columns={columns(desk.now)}
                rows={lines}
                rowKey={(row) => row.id}
                onOpen={(row) => navigate(`/cases/${row.id}`)}
                loading={!desk.ready}
                error={desk.error}
                empty="No case yet. New opens one."
                searchBy={(row) => `${row.name} ${row.summary} ${row.tags.join(' ')} ${row.lead}`}
                defaultSort={{ column: 'updated', direction: 'desc' }}
            />
            <NewCaseDialog key={String(creating)} open={creating} onOpenChange={setCreating} tags={tags} />
        </>
    )
}

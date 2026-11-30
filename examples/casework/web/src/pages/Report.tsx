import { DataTable, type DataColumn } from '@winterop-com/sokkel-ui/DataTable'
import { DownloadButton, type DownloadState } from '@winterop-com/sokkel-ui/DownloadButton'
import { formatSize } from '@winterop-com/sokkel-ui/FileList'
import { Stack } from '@winterop-com/sokkel-ui/Layout'
import { Markdown } from '@winterop-com/sokkel-ui/Markdown'
import { PageHeader } from '@winterop-com/sokkel-ui/PageHeader'
import { Rating } from '@winterop-com/sokkel-ui/Rating'
import { Section } from '@winterop-com/sokkel-ui/Section'
import { TextLink } from '@winterop-com/sokkel-ui/TextLink'
import { download, fileName } from '@winterop-com/sokkel-ui/lib/download'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'

import { findings } from '../data'
import type { CaseView, Desk } from '../desk'
import { formatDay, formatWhen } from '../format'
import { CASE_STATUS_WORDS, ENTITY_PLURALS, ENTITY_KINDS, confidenceWord, type FindingRow } from '../model'
import { NewFindingDialog } from '../parts/dialogs'
import type { Settings } from '../settings'
import { sourceWords } from './Evidence'

/** The report as markdown: the question, the findings with the captures each rests on, and, as Settings say, the entities and the hashes. */
export function reportMarkdown(view: CaseView, options: Pick<Settings, 'hashes' | 'entities'>, now: number): string {
    const row = view.row
    const captureById = new Map(view.captures.map((capture) => [capture.id, capture]))
    const lines = [
        `# ${row.name}`,
        '',
        `> ${row.summary}`,
        '',
        `Status: ${CASE_STATUS_WORDS[row.status]}. Lead: ${row.lead}. Analysts: ${row.analysts.join(', ')}. Confidence: ${confidenceWord(row.confidence).toLowerCase()}.`,
        `Opened ${formatDay(row.opened)}, reported ${formatWhen(now)}.`,
        '',
        '## Findings',
        '',
    ]
    if (view.findings.length === 0) lines.push('No finding stated yet.', '')
    const sorted = [...view.findings].sort((a, b) => a.at - b.at)
    sorted.forEach((finding, index) => {
        lines.push(
            `${String(index + 1)}. **${finding.statement}** (${confidenceWord(finding.confidence).toLowerCase()}, stated by ${finding.author})`,
        )
        const cited = finding.evidence.flatMap((id) => {
            const capture = captureById.get(id)
            return capture === undefined ? [] : [capture]
        })
        if (cited.length === 0) lines.push('   - Rests on no capture yet.')
        for (const capture of cited)
            lines.push(
                `   - \`${capture.name}\`, ${sourceWords(capture).toLowerCase()}, ${formatWhen(capture.at)}${options.hashes ? `, SHA-256 \`${capture.hash}\`` : ''}`,
            )
    })
    if (options.entities) {
        lines.push('', '## Entities', '')
        for (const kind of ENTITY_KINDS) {
            const mine = view.entities.filter((entity) => entity.kind === kind)
            if (mine.length === 0) continue
            lines.push(`### ${ENTITY_PLURALS[kind]}`, '')
            for (const entity of mine) lines.push(`- **${entity.name}**: ${entity.summary || 'Nothing said yet.'}`)
            lines.push('')
        }
        lines.push('## Links', '', '| From | Relation | To | Confidence |', '| --- | --- | --- | --- |')
        for (const link of view.links)
            lines.push(
                `| ${view.entityById.get(link.from)?.name ?? link.from} | ${link.relation} | ${view.entityById.get(link.to)?.name ?? link.to} | ${confidenceWord(link.confidence)} |`,
            )
    }
    lines.push('', '---', '', 'Every source in this report is public. The names in it are fictional.', '')
    return lines.join('\n')
}

/** The findings the report states, each with how sure and the captures it rests on, and the report itself to read and export. */
export function Report({ view, desk }: { view: CaseView; desk: Desk }) {
    const [stating, setStating] = useState(false)
    const [exported, setExported] = useState<{ state: DownloadState; detail?: string }>({ state: 'idle' })
    const caseId = view.row.id
    const text = reportMarkdown(view, desk.options, desk.now)
    const captureById = new Map(view.captures.map((capture) => [capture.id, capture]))
    const columns: DataColumn<FindingRow>[] = [
        {
            id: 'statement',
            header: 'Finding',
            width: 'minmax(16rem,3fr)',
            hideable: false,
            stackTitle: 'free',
            cell: (row) => (
                <span className="flex min-w-0 flex-col">
                    <span className="whitespace-normal">{row.statement}</span>
                    <span className="truncate text-muted-foreground">{`${row.author}, ${formatWhen(row.at)}`}</span>
                </span>
            ),
        },
        {
            id: 'confidence',
            header: 'Confidence',
            width: '8rem',
            stack: 'secondary',
            sortValue: (row) => row.confidence,
            cell: (row) => (
                <Rating
                    label="Confidence"
                    value={row.confidence}
                    size="sm"
                    onValueChange={(confidence) => void findings.update(row.id, { confidence })}
                />
            ),
        },
        {
            id: 'evidence',
            header: 'Evidence',
            width: '6rem',
            align: 'end',
            stack: 'secondary',
            sortValue: (row) => row.evidence.length,
            cell: (row) => row.evidence.filter((id) => captureById.has(id)).length,
        },
    ]
    const save = () => {
        const name = fileName(view.row.name, 'md', 'report')
        download(name, text, 'text/markdown;charset=utf-8')
        setExported({ state: 'kept', detail: `${name}, ${formatSize(new TextEncoder().encode(text).length)}` })
    }
    return (
        <Stack gap="page">
            <PageHeader
                title="Report"
                count={view.findings.length}
                description="The findings the case states, how sure the analysts are of each and the captures each rests on. Cite a capture from its panel in the evidence log."
                actions={
                    <>
                        <Button variant="outline" onClick={() => setStating(true)}>
                            <Plus />
                            New finding
                        </Button>
                        <DownloadButton
                            state={exported.state}
                            onDownload={save}
                            {...(exported.detail === undefined ? {} : { keptDetail: exported.detail })}
                            words={{ download: 'Export', kept: 'Exported' }}
                        />
                    </>
                }
            />
            <DataTable
                rowHeight="auto"
                columns={columns}
                rows={view.findings}
                rowKey={(row) => row.id}
                defaultSort={{ column: 'confidence', direction: 'desc' }}
                detail={(row) => {
                    const cited = row.evidence.flatMap((id) => {
                        const capture = captureById.get(id)
                        return capture === undefined ? [] : [capture]
                    })
                    return cited.length === 0 ? (
                        <span className="text-muted-foreground">It rests on no capture yet.</span>
                    ) : (
                        <Stack gap="xs">
                            {cited.map((capture) => (
                                <TextLink key={capture.id} href={`#/cases/${caseId}/evidence/${capture.id}`} code>
                                    {`${capture.name}  ${capture.hash.slice(0, 16)}`}
                                </TextLink>
                            ))}
                        </Stack>
                    )
                }}
                expandLabel={(row, open) => (open ? `Hide what “${row.statement}” rests on` : `Show what “${row.statement}” rests on`)}
                rowActions={(row) => [
                    { id: 'remove', label: 'Remove', icon: <Trash2 />, destructive: true, onSelect: () => void findings.remove(row.id) },
                ]}
                empty="No finding yet. State one here, or from a capture in the evidence log."
            />
            <Section
                title="The report"
                description="As it is exported, in markdown. Settings say whether it lists the entities and the hashes."
            >
                <Markdown content={text} scale="document" />
            </Section>
            <NewFindingDialog key={String(stating)} open={stating} onOpenChange={setStating} caseId={caseId} />
        </Stack>
    )
}

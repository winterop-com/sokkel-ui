import { DataTable, type DataColumn } from '@winterop-com/sokkel-ui/DataTable'
import { DescriptionList } from '@winterop-com/sokkel-ui/DescriptionList'
import { ConfirmDialog } from '@winterop-com/sokkel-ui/DialogShell'
import { InlineEdit } from '@winterop-com/sokkel-ui/InlineEdit'
import { Row, Stack } from '@winterop-com/sokkel-ui/Layout'
import { PageHeader } from '@winterop-com/sokkel-ui/PageHeader'
import { Rating } from '@winterop-com/sokkel-ui/Rating'
import { PanelSection, SidePanel } from '@winterop-com/sokkel-ui/SidePanel'
import { TagChips } from '@winterop-com/sokkel-ui/TagChips'
import { TagsField } from '@winterop-com/sokkel-ui/TagsField'
import { wikiLinksIn } from '@winterop-com/sokkel-ui/lib/wiki-links'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@winterop-com/sokkel-ui/primitives/tabs'
import { toMgrs } from '@winterop-com/sokkel-ui-tracking/geo'
import { FileSearch, Link2, NotebookText, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { navigate } from '@winterop-com/sokkel-ui/hooks/use-hash-route.shared'

import { entities, events, links, newId, touch } from '../data'
import type { CaseView, Desk } from '../desk'
import { formatWhen } from '../format'
import {
    ENTITY_ICONS,
    ENTITY_KINDS,
    ENTITY_PLURALS,
    ENTITY_WORDS,
    ME,
    SOURCE_WORDS,
    confidenceWord,
    type CaptureRow,
    type EntityKind,
    type EntityRow,
    type LinkRow,
    type NoteRow,
} from '../model'
import { LinkDialog, NewEntityDialog } from '../parts/dialogs'

interface EntityLine extends EntityRow {
    linkCount: number
    captureCount: number
}

const COLUMNS: DataColumn<EntityLine>[] = [
    {
        id: 'name',
        header: 'Name',
        width: 'minmax(14rem,2fr)',
        hideable: false,
        stackTitle: 'free',
        sortValue: (row) => row.name,
        cell: (row) => {
            const Icon = ENTITY_ICONS[row.kind]
            return (
                <span className="flex min-w-0 items-center gap-2">
                    <Icon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                    <span className="flex min-w-0 flex-col">
                        <span className="truncate font-medium">{row.name}</span>
                        <span className="truncate text-muted-foreground">{row.summary}</span>
                    </span>
                </span>
            )
        },
    },
    {
        id: 'kind',
        header: 'Kind',
        width: '7.5rem',
        sortValue: (row) => row.kind,
        stack: 'secondary',
        cell: (row) => ENTITY_WORDS[row.kind],
    },
    {
        id: 'confidence',
        header: 'Confidence',
        width: '7rem',
        sortValue: (row) => row.confidence,
        stack: 'none',
        cell: (row) => <Rating label="Confidence" value={row.confidence} size="sm" />,
    },
    { id: 'tags', header: 'Tags', width: 'minmax(8rem,1fr)', stack: 'none', cell: (row) => <TagChips tags={row.tags} max={2} /> },
    {
        id: 'links',
        header: 'Links',
        width: '4.5rem',
        align: 'end',
        sortValue: (row) => row.linkCount,
        stack: 'none',
        cell: (row) => row.linkCount,
    },
    {
        id: 'evidence',
        header: 'Evidence',
        width: '5.5rem',
        align: 'end',
        sortValue: (row) => row.captureCount,
        stack: 'secondary',
        cell: (row) => row.captureCount,
    },
]

/** The notes that link to an entity by its name. */
export function mentionsOf(entity: EntityRow, notes: readonly NoteRow[]): NoteRow[] {
    const name = entity.name.toLowerCase()
    return notes.filter((note) => wikiLinksIn(note.body).some((link) => link.target.toLowerCase() === name))
}

/** The case's entities, filtered by kind; a row opens its panel beside the list. */
export function Entities({ view, selected }: { view: CaseView; selected: string | undefined }) {
    const [kind, setKind] = useState<'all' | EntityKind>('all')
    const [creating, setCreating] = useState(false)
    const caseId = view.row.id
    const lines: EntityLine[] = view.entities.map((row) => ({
        ...row,
        linkCount: view.links.filter((link) => link.from === row.id || link.to === row.id).length,
        captureCount: view.captures.filter((capture) => capture.entities.includes(row.id)).length,
    }))
    const shown = kind === 'all' ? lines : lines.filter((row) => row.kind === kind)
    const present = ENTITY_KINDS.filter((one) => lines.some((row) => row.kind === one))
    return (
        <>
            <PageHeader
                title="Entities"
                count={view.entities.length}
                description="The public organizations, vessels, aircraft, sites, domains, documents and accounts the case looks at."
                actions={
                    <Button onClick={() => setCreating(true)}>
                        <Plus />
                        New
                    </Button>
                }
            />
            <Tabs value={kind} onValueChange={(next: 'all' | EntityKind) => setKind(next)}>
                <TabsList variant="line">
                    <TabsTrigger value="all">{`All ${String(lines.length)}`}</TabsTrigger>
                    {present.map((one) => (
                        <TabsTrigger key={one} value={one}>
                            {`${ENTITY_PLURALS[one]} ${String(lines.filter((row) => row.kind === one).length)}`}
                        </TabsTrigger>
                    ))}
                </TabsList>
                <TabsContent value={kind}>
                    <DataTable
                        rowHeight="auto"
                        columns={COLUMNS}
                        rows={shown}
                        rowKey={(row) => row.id}
                        onOpen={(row) => navigate(`/cases/${caseId}/entities/${row.id}`)}
                        opened={(row) => row.id === selected}
                        searchBy={(row) =>
                            `${row.name} ${row.summary} ${row.tags.join(' ')} ${row.facts.map((fact) => fact.value).join(' ')}`
                        }
                        defaultSort={{ column: 'name', direction: 'asc' }}
                        empty="No entity of this kind."
                    />
                </TabsContent>
            </Tabs>
            <NewEntityDialog
                key={String(creating)}
                open={creating}
                onOpenChange={setCreating}
                caseId={caseId}
                names={view.entities.map((row) => row.name)}
            />
        </>
    )
}

const LINK_COLUMNS = (view: CaseView, entity: EntityRow): DataColumn<LinkRow>[] => [
    {
        id: 'link',
        header: 'Link',
        width: 'minmax(10rem,1fr)',
        stackTitle: 'free',
        cell: (link) => {
            const outward = link.from === entity.id
            const other = view.entityById.get(outward ? link.to : link.from)
            return (
                <span className="flex min-w-0 flex-col">
                    <span className="truncate">{other?.name ?? 'Removed entity'}</span>
                    <span className="truncate text-muted-foreground">{outward ? link.relation : `${link.relation} this`}</span>
                </span>
            )
        },
    },
    {
        id: 'confidence',
        header: 'Confidence',
        width: '6rem',
        stack: 'secondary',
        cell: (link) => <Rating label="Confidence" value={link.confidence} size="sm" />,
    },
]

const CAPTURE_COLUMNS: DataColumn<CaptureRow>[] = [
    {
        id: 'name',
        header: 'Capture',
        width: 'minmax(10rem,1fr)',
        stackTitle: 'free',
        cell: (capture) => (
            <span className="flex min-w-0 flex-col">
                <span className="truncate font-mono">{capture.name}</span>
                <span className="truncate text-muted-foreground">
                    {capture.kind === 'file' ? 'Added file' : SOURCE_WORDS[capture.kind]}, {formatWhen(capture.at)}
                </span>
            </span>
        ),
    },
]

const NOTE_COLUMNS: DataColumn<NoteRow>[] = [
    {
        id: 'title',
        header: 'Note',
        width: 'minmax(10rem,1fr)',
        stackTitle: 'free',
        cell: (note) => (
            <span className="flex min-w-0 flex-col">
                <span className="truncate">{note.title}</span>
                <span className="truncate text-muted-foreground">{`${note.author}, ${formatWhen(note.updated)}`}</span>
            </span>
        ),
    },
]

/** An entity beside the list: what is known of it, how sure, its tags, its links, the evidence about it and the notes that name it. */
export function EntityPanel({ view, desk, id }: { view: CaseView; desk: Desk; id: string }) {
    const entity = view.entityById.get(id)
    const [linking, setLinking] = useState(false)
    const [removing, setRemoving] = useState(false)
    if (entity === undefined)
        return (
            <SidePanel
                tabs={[{ id: 'entity', label: 'Entity', content: <PanelSection title="Not found">This entity was removed.</PanelSection> }]}
            />
        )
    const Icon = ENTITY_ICONS[entity.kind]
    const mine = view.links.filter((link) => link.from === entity.id || link.to === entity.id)
    const evidence = view.captures.filter((capture) => capture.entities.includes(entity.id)).sort((a, b) => b.at - a.at)
    const mentions = mentionsOf(entity, view.notes)
    const grid = entity.position === undefined ? undefined : toMgrs(entity.position)
    const tags = [...new Set(desk.entities.flatMap((row) => row.tags))].sort()
    const facts = [
        { term: 'Kind', value: ENTITY_WORDS[entity.kind] },
        ...entity.facts.map((fact) => ({ term: fact.term, value: fact.value })),
        ...(entity.callsign === undefined ? [] : [{ term: 'Callsign', value: entity.callsign, code: true }]),
        ...(entity.position === undefined
            ? []
            : [
                  { term: 'Position', value: `${entity.position[1].toFixed(4)}, ${entity.position[0].toFixed(4)}`, numeric: true },
                  ...(grid === undefined ? [] : [{ term: 'Grid reference', value: grid, code: true }]),
              ]),
        { term: 'Added', value: formatWhen(entity.added), numeric: true },
    ]
    const remove = () => {
        void Promise.all([entities.remove(entity.id), ...mine.map((link) => links.remove(link.id))]).then(() => {
            void events.insert([
                {
                    id: newId('event'),
                    case: entity.case,
                    kind: 'analysis',
                    at: Date.now(),
                    title: `${entity.name} removed`,
                    detail: `By ${ME}.`,
                    tone: 'skipped',
                },
            ])
            touch(entity.case)
            setRemoving(false)
            navigate(`/cases/${entity.case}/entities`)
        })
    }
    const details = (
        <>
            <PanelSection title={ENTITY_WORDS[entity.kind]}>
                <Stack gap="md">
                    <InlineEdit
                        label="Name"
                        variant="title"
                        value={entity.name}
                        validate={(name) => (name.trim() === '' ? 'Give the entity a name.' : null)}
                        onSave={(name) => entities.update(entity.id, { name: name.trim() }).then(() => undefined)}
                    />
                    <InlineEdit
                        label="What is known"
                        editor="multiline"
                        value={entity.summary}
                        placeholder="Say what is known of it"
                        onSave={(summary) => entities.update(entity.id, { summary: summary.trim() }).then(() => undefined)}
                    />
                    <Row gap="sm">
                        <Rating
                            label="Confidence"
                            value={entity.confidence}
                            onValueChange={(confidence) => void entities.update(entity.id, { confidence })}
                        />
                        <span className="text-muted-foreground">{confidenceWord(entity.confidence)}</span>
                    </Row>
                    <TagsField
                        id="entity-tags"
                        label="Tags"
                        value={entity.tags}
                        onValueChange={(next) => void entities.update(entity.id, { tags: next })}
                        suggestions={tags}
                    />
                </Stack>
            </PanelSection>
            <PanelSection title="Record">
                <DescriptionList items={facts} size="sm" />
            </PanelSection>
            <PanelSection
                title="Links"
                actions={
                    <Button size="sm" variant="outline" onClick={() => setLinking(true)} disabled={view.entities.length < 2}>
                        <Link2 />
                        Link
                    </Button>
                }
            >
                <DataTable
                    rowHeight="auto"
                    variant="list"
                    framed={false}
                    minWidth="auto"
                    columns={LINK_COLUMNS(view, entity)}
                    rows={mine}
                    rowKey={(link) => link.id}
                    onOpen={(link) => navigate(`/cases/${entity.case}/entities/${link.from === entity.id ? link.to : link.from}`)}
                    rowActions={(link) => [
                        {
                            id: 'unlink',
                            label: 'Remove the link',
                            icon: <Trash2 />,
                            destructive: true,
                            onSelect: () => void links.remove(link.id),
                        },
                    ]}
                    empty="Not linked to any other entity."
                />
            </PanelSection>
            <PanelSection title="Remove">
                <Button variant="outline" onClick={() => setRemoving(true)}>
                    <Trash2 />
                    Remove the entity
                </Button>
            </PanelSection>
        </>
    )
    return (
        <>
            <SidePanel
                defaultSize={400}
                tabs={[
                    { id: 'entity', label: 'Entity', icon: Icon, content: details },
                    {
                        id: 'evidence',
                        label: `Evidence ${String(evidence.length)}`,
                        icon: FileSearch,
                        content: (
                            <PanelSection title="Captures about it">
                                <DataTable
                                    rowHeight="auto"
                                    variant="list"
                                    framed={false}
                                    minWidth="auto"
                                    columns={CAPTURE_COLUMNS}
                                    rows={evidence}
                                    rowKey={(capture) => capture.id}
                                    onOpen={(capture) => navigate(`/cases/${entity.case}/evidence/${capture.id}`)}
                                    empty="No capture names it yet."
                                />
                            </PanelSection>
                        ),
                    },
                    {
                        id: 'mentions',
                        label: `Notes ${String(mentions.length)}`,
                        icon: NotebookText,
                        content: (
                            <PanelSection title="Notes that link to it">
                                <DataTable
                                    rowHeight="auto"
                                    variant="list"
                                    framed={false}
                                    minWidth="auto"
                                    columns={NOTE_COLUMNS}
                                    rows={mentions}
                                    rowKey={(note) => note.id}
                                    onOpen={(note) => navigate(`/cases/${entity.case}/notes/${note.id}`)}
                                    empty={`No note links to [[${entity.name}]] yet.`}
                                />
                            </PanelSection>
                        ),
                    },
                ]}
            />
            <LinkDialog
                key={`${entity.id}-${String(linking)}`}
                open={linking}
                onOpenChange={setLinking}
                from={entity}
                others={view.entities.filter((row) => row.id !== entity.id)}
            />
            <ConfirmDialog
                open={removing}
                onOpenChange={setRemoving}
                question={`Remove ${entity.name}?`}
                detail={`Its ${String(mine.length)} links go with it. The captures about it stay in the evidence log.`}
                confirm={{ label: 'Remove', destructive: true, onConfirm: remove }}
            />
        </>
    )
}

import { CheckboxField } from '@winterop-com/sokkel-ui/CheckboxField'
import { DataTable, type DataColumn } from '@winterop-com/sokkel-ui/DataTable'
import { DialogShell } from '@winterop-com/sokkel-ui/DialogShell'
import { Field } from '@winterop-com/sokkel-ui/Field'
import { Stack } from '@winterop-com/sokkel-ui/Layout'
import { PageHeader } from '@winterop-com/sokkel-ui/PageHeader'
import { SelectField } from '@winterop-com/sokkel-ui/SelectField'
import { TagChips } from '@winterop-com/sokkel-ui/TagChips'
import { TextField } from '@winterop-com/sokkel-ui/TextField'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { Switch } from '@winterop-com/sokkel-ui/primitives/switch'
import { Pause, Play, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { useState } from 'react'

import { newId, sources } from '../data'
import { runSource, type CaseView, type Desk } from '../desk'
import { formatAgo } from '../format'
import { ENTITY_WORDS, SOURCE_ICONS, SOURCE_WORDS, type EntityKind, type SourceKind, type SourceRow } from '../model'

/** The kinds of entity each source reads about. */
const READS: Record<SourceKind, readonly EntityKind[]> = {
    ais: ['vessel'],
    flights: ['aircraft'],
    registry: ['organization'],
    web: ['domain'],
    records: ['organization', 'vessel', 'aircraft', 'site', 'domain', 'document', 'account'],
    imagery: ['site'],
}

/** The sources an analyst can add: those whose collectors read what any entity of the case carries. */
const ADDABLE: readonly SourceKind[] = ['records', 'registry', 'web', 'imagery']

/** A new source for the case: what kind, its name and the entities its collector reads about. */
function NewSourceDialog({ open, onOpenChange, view }: { open: boolean; onOpenChange: (open: boolean) => void; view: CaseView }) {
    const [kind, setKind] = useState<SourceKind>('web')
    const [name, setName] = useState('')
    const [targets, setTargets] = useState<string[]>([])
    const [tried, setTried] = useState(false)
    const [busy, setBusy] = useState(false)
    const fitting = view.entities.filter((row) => READS[kind].includes(row.kind))
    const chosen = targets.filter((id) => fitting.some((row) => row.id === id))
    const nameError = name.trim() === '' ? 'Give the source a name.' : null
    const targetError = chosen.length === 0 ? 'Choose what it reads about.' : null
    const submit = () => {
        setTried(true)
        if (nameError !== null || targetError !== null) return
        setBusy(true)
        void sources
            .create(
                { case: view.row.id, kind, name: name.trim(), targets: chosen, active: true, runs: 0, lastRun: null, lastError: null },
                newId('source'),
            )
            .then(() => {
                setBusy(false)
                onOpenChange(false)
            })
    }
    return (
        <DialogShell
            open={open}
            onOpenChange={(next) => !busy && onOpenChange(next)}
            title="New source"
            description="A public source a collector reads for the case. Its captures come into the evidence log as it runs."
            confirm={{ label: 'Add', onConfirm: submit, busy, busyLabel: 'Adding' }}
        >
            <Stack gap="lg">
                <SelectField
                    id="source-kind"
                    label="Kind"
                    value={kind}
                    onValueChange={(value) => setKind(value as SourceKind)}
                    options={ADDABLE.map((one) => ({ value: one, label: SOURCE_WORDS[one] }))}
                />
                <TextField id="source-name" label="Name" value={name} onValueChange={setName} error={tried ? nameError : null} autoFocus />
                <Field
                    id="source-targets"
                    label="Reads about"
                    error={tried ? targetError : null}
                    description={
                        fitting.length === 0
                            ? `The case has no ${READS[kind].map((one) => ENTITY_WORDS[one].toLowerCase()).join(' or ')} to read about.`
                            : undefined
                    }
                >
                    <Stack gap="sm">
                        {fitting.map((row) => (
                            <CheckboxField
                                key={row.id}
                                label={row.name}
                                description={ENTITY_WORDS[row.kind]}
                                checked={chosen.includes(row.id)}
                                onCheckedChange={(on) =>
                                    setTargets((current) => (on ? [...current, row.id] : current.filter((one) => one !== row.id)))
                                }
                            />
                        ))}
                    </Stack>
                </Field>
            </Stack>
        </DialogShell>
    )
}

/** The public sources the case's collectors read, whether each runs, when it last did and what it brought in. */
export function Sources({ view, desk }: { view: CaseView; desk: Desk }) {
    const [adding, setAdding] = useState(false)
    const cited = new Set(desk.findings.flatMap((finding) => finding.evidence))
    const run = (source: SourceRow) => void runSource(source, desk.entities, desk.captures, cited)
    const closed = view.row.status === 'closed'
    const columns: DataColumn<SourceRow>[] = [
        {
            id: 'name',
            header: 'Source',
            width: 'minmax(12rem,1.4fr)',
            hideable: false,
            stackTitle: 'free',
            sortValue: (row) => row.name,
            cell: (row) => {
                const Icon = SOURCE_ICONS[row.kind]
                return (
                    <span className="flex min-w-0 items-center gap-2">
                        <Icon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                        <span className="flex min-w-0 flex-col">
                            <span className="truncate font-medium">{row.name}</span>
                            <span className="truncate text-muted-foreground">{SOURCE_WORDS[row.kind]}</span>
                        </span>
                    </span>
                )
            },
        },
        {
            id: 'targets',
            header: 'Reads about',
            width: 'minmax(10rem,1.6fr)',
            stack: 'none',
            cell: (row) => <TagChips tags={row.targets.map((id) => view.entityById.get(id)?.name ?? id)} max={3} variant="outline" />,
        },
        {
            id: 'captures',
            header: 'Captures',
            width: '6rem',
            align: 'end',
            stack: 'secondary',
            sortValue: (row) => view.captures.filter((capture) => capture.source === row.id).length,
            cell: (row) => view.captures.filter((capture) => capture.source === row.id).length,
        },
        {
            id: 'last',
            header: 'Last run',
            width: '7rem',
            align: 'end',
            stack: 'secondary',
            sortValue: (row) => row.lastRun ?? 0,
            cell: (row) => (row.lastRun === null ? 'Not yet' : formatAgo(row.lastRun, desk.now)),
        },
        {
            id: 'active',
            header: 'Collecting',
            width: '6.5rem',
            align: 'end',
            stack: 'none',
            cell: (row) => (
                <Switch
                    aria-label={`Collect from ${row.name}`}
                    checked={row.active}
                    onCheckedChange={(active) => void sources.update(row.id, { active })}
                />
            ),
        },
    ]
    const status = !desk.options.collecting
        ? 'The collectors are paused in Settings.'
        : closed
          ? 'The case is closed, so its collectors rest.'
          : `A collector runs every ${String(desk.options.every)} seconds, taking the source that has waited longest.`
    return (
        <>
            <PageHeader
                title="Sources"
                count={view.sources.length}
                description={status}
                actions={
                    <Button onClick={() => setAdding(true)}>
                        <Plus />
                        New
                    </Button>
                }
            />
            <DataTable
                rowHeight="auto"
                columns={columns}
                rows={view.sources}
                rowKey={(row) => row.id}
                rowActions={(row) => [
                    { id: 'run', label: 'Run now', icon: <RefreshCw />, inline: true, onSelect: () => run(row) },
                    row.active
                        ? { id: 'pause', label: 'Pause', icon: <Pause />, onSelect: () => void sources.update(row.id, { active: false }) }
                        : { id: 'resume', label: 'Resume', icon: <Play />, onSelect: () => void sources.update(row.id, { active: true }) },
                    { id: 'sep', separator: true },
                    { id: 'remove', label: 'Remove', icon: <Trash2 />, destructive: true, onSelect: () => void sources.remove(row.id) },
                ]}
                empty="No source yet. New adds one for the collectors to read."
            />
            <NewSourceDialog key={String(adding)} open={adding} onOpenChange={setAdding} view={view} />
        </>
    )
}

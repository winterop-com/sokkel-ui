import { DialogShell } from '@winterop-com/sokkel-ui/DialogShell'
import { FileField } from '@winterop-com/sokkel-ui/FileField'
import { Stack } from '@winterop-com/sokkel-ui/Layout'
import { NumberField } from '@winterop-com/sokkel-ui/NumberField'
import { SelectField } from '@winterop-com/sokkel-ui/SelectField'
import { TagsField } from '@winterop-com/sokkel-ui/TagsField'
import { TextField } from '@winterop-com/sokkel-ui/TextField'
import { useState } from 'react'

import { captures, cases, entities, events, findings, links, newId, touch } from '../data'
import {
    CONFIDENCE_WORDS,
    ENTITY_KINDS,
    ENTITY_WORDS,
    ME,
    PEOPLE,
    type CaptureRow,
    type EntityKind,
    type EntityRow,
    type Person,
} from '../model'
import { sha256Bytes } from '../sim'
import { navigate } from '@winterop-com/sokkel-ui/hooks/use-hash-route.shared'

const CONFIDENCE_OPTIONS = CONFIDENCE_WORDS.slice(1).map((word, index) => ({ value: String(index + 1), label: word }))

/** Notes on the timeline that an analyst did something. */
function noted(caseId: string, title: string, detail: string, entity?: string): void {
    void events.insert([
        {
            id: newId('event'),
            case: caseId,
            kind: 'analysis',
            at: Date.now(),
            title,
            detail,
            tone: 'succeeded',
            ...(entity === undefined ? {} : { entity }),
        },
    ])
}

/** A new case: its name, its question, its lead and its tags. */
export function NewCaseDialog({
    open,
    onOpenChange,
    tags,
}: {
    open: boolean
    onOpenChange: (open: boolean) => void
    tags: readonly string[]
}) {
    const [name, setName] = useState('')
    const [summary, setSummary] = useState('')
    const [lead, setLead] = useState<Person>(ME)
    const [chosen, setChosen] = useState<string[]>([])
    const [tried, setTried] = useState(false)
    const [busy, setBusy] = useState(false)
    const nameError = name.trim() === '' ? 'Give the case a name.' : null
    const submit = () => {
        setTried(true)
        if (nameError !== null) return
        setBusy(true)
        const now = Date.now()
        const id = newId('case')
        void cases
            .create(
                {
                    name: name.trim(),
                    summary: summary.trim(),
                    status: 'open',
                    lead,
                    analysts: lead === ME ? [ME] : [lead, ME],
                    confidence: 0,
                    tags: chosen,
                    region: { center: [10, 55], zoom: 3 },
                    opened: now,
                    updated: now,
                },
                id,
            )
            .then(() => {
                noted(id, 'Case opened', `Opened by ${ME}.`)
                setBusy(false)
                onOpenChange(false)
                navigate(`/cases/${id}`)
            })
    }
    return (
        <DialogShell
            open={open}
            onOpenChange={(next) => !busy && onOpenChange(next)}
            title="New case"
            description="A question about public information, and who works it."
            confirm={{ label: 'Open case', onConfirm: submit, busy, busyLabel: 'Opening' }}
        >
            <Stack gap="lg">
                <TextField id="case-name" label="Name" value={name} onValueChange={setName} error={tried ? nameError : null} autoFocus />
                <TextField id="case-summary" label="Question" multiline rows={3} value={summary} onValueChange={setSummary} />
                <SelectField
                    id="case-lead"
                    label="Lead"
                    value={lead}
                    onValueChange={(value) => setLead(value as Person)}
                    options={PEOPLE.map((person) => ({ value: person, label: person }))}
                />
                <TagsField id="case-tags" label="Tags" value={chosen} onValueChange={setChosen} suggestions={tags} />
            </Stack>
        </DialogShell>
    )
}

/** A new entity in a case: what kind it is, its name and what is known of it; a site takes where it stands. */
export function NewEntityDialog({
    open,
    onOpenChange,
    caseId,
    names,
}: {
    open: boolean
    onOpenChange: (open: boolean) => void
    caseId: string
    /** The names taken in the case already. */
    names: readonly string[]
}) {
    const [kind, setKind] = useState<EntityKind>('organization')
    const [name, setName] = useState('')
    const [summary, setSummary] = useState('')
    const [confidence, setConfidence] = useState('3')
    const [lat, setLat] = useState<number | null>(null)
    const [lon, setLon] = useState<number | null>(null)
    const [tried, setTried] = useState(false)
    const [busy, setBusy] = useState(false)
    const taken = names.some((one) => one.toLowerCase() === name.trim().toLowerCase())
    const nameError = name.trim() === '' ? 'Give the entity a name.' : taken ? 'The case has an entity of that name.' : null
    const placeError = kind === 'site' && (lat === null || lon === null) ? 'A site needs where it stands.' : null
    const submit = () => {
        setTried(true)
        if (nameError !== null || placeError !== null) return
        setBusy(true)
        const id = newId('entity')
        const row: Omit<EntityRow, 'id'> = {
            case: caseId,
            kind,
            name: name.trim(),
            summary: summary.trim(),
            confidence: Number(confidence),
            tags: [],
            facts: [],
            added: Date.now(),
            ...(kind === 'site' && lat !== null && lon !== null ? { position: [lon, lat] as [number, number] } : {}),
        }
        void entities.create(row, id).then(() => {
            noted(caseId, `${row.name} added`, `${ENTITY_WORDS[kind]} added by ${ME}.`, id)
            touch(caseId)
            setBusy(false)
            onOpenChange(false)
            navigate(`/cases/${caseId}/entities/${id}`)
        })
    }
    return (
        <DialogShell
            open={open}
            onOpenChange={(next) => !busy && onOpenChange(next)}
            title="New entity"
            description="A public organization, vessel, aircraft, site, domain, document or account. Never a private person."
            confirm={{ label: 'Add', onConfirm: submit, busy, busyLabel: 'Adding' }}
        >
            <Stack gap="lg">
                <SelectField
                    id="entity-kind"
                    label="Kind"
                    value={kind}
                    onValueChange={(value) => setKind(value as EntityKind)}
                    options={ENTITY_KINDS.map((one) => ({ value: one, label: ENTITY_WORDS[one] }))}
                />
                <TextField id="entity-name" label="Name" value={name} onValueChange={setName} error={tried ? nameError : null} autoFocus />
                <TextField id="entity-summary" label="What is known" multiline rows={3} value={summary} onValueChange={setSummary} />
                <SelectField
                    id="entity-confidence"
                    label="Confidence"
                    value={confidence}
                    onValueChange={setConfidence}
                    options={CONFIDENCE_OPTIONS}
                />
                {kind === 'site' && (
                    <>
                        <NumberField
                            id="entity-lat"
                            label="Latitude"
                            value={lat}
                            onValueChange={setLat}
                            min={-90}
                            max={90}
                            step={0.01}
                            error={tried ? placeError : null}
                        />
                        <NumberField
                            id="entity-lon"
                            label="Longitude"
                            value={lon}
                            onValueChange={setLon}
                            min={-180}
                            max={180}
                            step={0.01}
                        />
                    </>
                )}
            </Stack>
        </DialogShell>
    )
}

/** A link from one entity to another, read in that order: "operates", "registered at". */
export function LinkDialog({
    open,
    onOpenChange,
    from,
    others,
}: {
    open: boolean
    onOpenChange: (open: boolean) => void
    from: EntityRow
    others: readonly EntityRow[]
}) {
    const [to, setTo] = useState(others[0]?.id ?? '')
    const [relation, setRelation] = useState('')
    const [confidence, setConfidence] = useState('3')
    const [tried, setTried] = useState(false)
    const [busy, setBusy] = useState(false)
    const relationError = relation.trim() === '' ? 'Say how they are linked.' : null
    const toError = to === '' ? 'Choose the entity it links to.' : null
    const submit = () => {
        setTried(true)
        if (relationError !== null || toError !== null) return
        setBusy(true)
        void links
            .create({ case: from.case, from: from.id, to, relation: relation.trim(), confidence: Number(confidence) }, newId('link'))
            .then(() => {
                const other = others.find((one) => one.id === to)
                noted(from.case, `${from.name} ${relation.trim()} ${other?.name ?? ''}`, `Linked by ${ME}.`, from.id)
                touch(from.case)
                setBusy(false)
                onOpenChange(false)
            })
    }
    return (
        <DialogShell
            open={open}
            onOpenChange={(next) => !busy && onOpenChange(next)}
            title={`Link ${from.name}`}
            description="Read from this entity to the other, as the graph draws it."
            confirm={{ label: 'Link', onConfirm: submit, busy, busyLabel: 'Linking' }}
        >
            <Stack gap="lg">
                <TextField
                    id="link-relation"
                    label="Relation"
                    value={relation}
                    onValueChange={setRelation}
                    placeholder="operates"
                    error={tried ? relationError : null}
                    autoFocus
                />
                <SelectField
                    id="link-to"
                    label="To"
                    value={to}
                    onValueChange={setTo}
                    error={tried ? toError : null}
                    options={others.map((one) => ({ value: one.id, label: `${one.name} (${ENTITY_WORDS[one.kind].toLowerCase()})` }))}
                />
                <SelectField
                    id="link-confidence"
                    label="Confidence"
                    value={confidence}
                    onValueChange={setConfidence}
                    options={CONFIDENCE_OPTIONS}
                />
            </Stack>
        </DialogShell>
    )
}

/** A new finding for the report: what it states and how sure the analysts are; the captures it rests on are cited from the evidence. */
export function NewFindingDialog({
    open,
    onOpenChange,
    caseId,
    evidence = [],
}: {
    open: boolean
    onOpenChange: (open: boolean) => void
    caseId: string
    /** The captures it rests on from the start, such as the one open when it is made. */
    evidence?: readonly string[]
}) {
    const [statement, setStatement] = useState('')
    const [confidence, setConfidence] = useState('3')
    const [tried, setTried] = useState(false)
    const [busy, setBusy] = useState(false)
    const error = statement.trim() === '' ? 'Say what the finding states.' : null
    const submit = () => {
        setTried(true)
        if (error !== null) return
        setBusy(true)
        void findings
            .create(
                {
                    case: caseId,
                    statement: statement.trim(),
                    confidence: Number(confidence),
                    evidence: [...evidence],
                    author: ME,
                    at: Date.now(),
                },
                newId('finding'),
            )
            .then(() => {
                noted(caseId, 'Finding stated', statement.trim())
                touch(caseId)
                setBusy(false)
                onOpenChange(false)
            })
    }
    return (
        <DialogShell
            open={open}
            onOpenChange={(next) => !busy && onOpenChange(next)}
            title="New finding"
            description={
                evidence.length > 0
                    ? `It rests on ${String(evidence.length)} ${evidence.length === 1 ? 'capture' : 'captures'}; cite more from the evidence log.`
                    : 'Cite the captures it rests on from the evidence log.'
            }
            confirm={{ label: 'State', onConfirm: submit, busy, busyLabel: 'Saving' }}
        >
            <Stack gap="lg">
                <TextField
                    id="finding-statement"
                    label="Finding"
                    multiline
                    rows={3}
                    value={statement}
                    onValueChange={setStatement}
                    error={tried ? error : null}
                    autoFocus
                />
                <SelectField
                    id="finding-confidence"
                    label="Confidence"
                    value={confidence}
                    onValueChange={setConfidence}
                    options={CONFIDENCE_OPTIONS}
                />
            </Stack>
        </DialogShell>
    )
}

/** The kind a file added by hand is listed as, from its name and type. */
function fileKind(file: File): CaptureRow['file'] {
    const name = file.name.toLowerCase()
    if (file.type.startsWith('image/')) return 'image'
    if (name.endsWith('.csv')) return 'table'
    if (name.endsWith('.json')) return 'json'
    if (name.endsWith('.pdf')) return 'pdf'
    if (/\.(html?|xml|js|ts|css)$/.test(name)) return 'code'
    if (file.type.startsWith('text/') || /\.(txt|md|nmea|log)$/.test(name)) return 'text'
    return 'other'
}

/** The largest file kept whole in the log, in bytes; a larger one is kept as its name, size and hash. */
const KEEP_WHOLE = 400_000

/** Reads a file as a data address. */
function dataAddress(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result))
        reader.onerror = () => reject(reader.error ?? new Error('The file could not be read.'))
        reader.readAsDataURL(file)
    })
}

/** Files an analyst adds to the evidence log by hand, each hashed as it is kept. */
export function AddFilesDialog({ open, onOpenChange, caseId }: { open: boolean; onOpenChange: (open: boolean) => void; caseId: string }) {
    const [files, setFiles] = useState<File[]>([])
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const submit = () => {
        if (files.length === 0) {
            setError('Choose a file to add.')
            return
        }
        setBusy(true)
        void Promise.all(
            files.map(async (file): Promise<CaptureRow> => {
                const bytes = new Uint8Array(await file.arrayBuffer())
                const kind = fileKind(file)
                const whole = file.size <= KEEP_WHOLE
                const text = whole && ['text', 'table', 'json', 'code'].includes(kind) ? new TextDecoder().decode(bytes) : undefined
                const src = whole && kind === 'image' ? await dataAddress(file) : undefined
                return {
                    id: newId('capture'),
                    case: caseId,
                    source: null,
                    kind: 'file',
                    name: file.name,
                    file: kind,
                    ...(text === undefined ? {} : { text }),
                    ...(src === undefined ? {} : { picture: { src } }),
                    at: Date.now(),
                    size: file.size,
                    hash: sha256Bytes(bytes),
                    by: ME,
                    entities: [],
                    reviewed: true,
                }
            }),
        )
            .then((rows) => captures.insert(rows))
            .then(
                (rows) => {
                    noted(
                        caseId,
                        rows.length === 1 ? `${rows[0]?.name ?? 'A file'} added` : `${String(rows.length)} files added`,
                        `Added to the evidence by ${ME}.`,
                    )
                    touch(caseId)
                    setBusy(false)
                    setFiles([])
                    onOpenChange(false)
                },
                (failure: unknown) => {
                    setBusy(false)
                    setError(failure instanceof Error ? failure.message : String(failure))
                },
            )
    }
    return (
        <DialogShell
            open={open}
            onOpenChange={(next) => !busy && onOpenChange(next)}
            title="Add files"
            description="Each file is hashed as it is added. Text and pictures under 400 KB are kept whole; larger files are kept as their name, size and hash."
            confirm={{ label: 'Add', onConfirm: submit, busy, busyLabel: 'Adding' }}
        >
            <FileField
                id="evidence-files"
                label="Files"
                value={files}
                onValueChange={(next) => {
                    setFiles(next)
                    setError(null)
                }}
                error={error}
                maxFiles={10}
                previews
            />
        </DialogShell>
    )
}

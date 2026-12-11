import { CodeEditor } from '@winterop-com/sokkel-ui/CodeEditor'
import { DataTable, type DataColumn } from '@winterop-com/sokkel-ui/DataTable'
import { ConfirmDialog } from '@winterop-com/sokkel-ui/DialogShell'
import { EditPreview, type EditPreviewView } from '@winterop-com/sokkel-ui/EditPreview'
import { InlineEdit } from '@winterop-com/sokkel-ui/InlineEdit'
import { Stack } from '@winterop-com/sokkel-ui/Layout'
import { Markdown } from '@winterop-com/sokkel-ui/Markdown'
import { PageHeader } from '@winterop-com/sokkel-ui/PageHeader'
import { PromptDialog } from '@winterop-com/sokkel-ui/PromptDialog'
import { Segmented } from '@winterop-com/sokkel-ui/Segmented'
import { wikiLinksIn } from '@winterop-com/sokkel-ui/lib/wiki-links'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { toast } from '@winterop-com/sokkel-ui/primitives/toast'
import { Plus, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { navigate } from '@winterop-com/sokkel-ui/hooks/use-hash-route.shared'

import { newId, notes, touch } from '../data'
import type { CaseView, Desk } from '../desk'
import { formatAgo } from '../format'
import { ENTITY_WORDS, ME, type NoteRow } from '../model'

/** How long typing rests before a note is kept, in milliseconds. */
const KEEP_AFTER = 600

/** Where a `[[link]]` leads in a case: the entity or the note it names, if any. */
function resolve(view: CaseView, target: string): string | undefined {
    const name = target.trim().toLowerCase()
    const entity = view.entities.find((row) => row.name.toLowerCase() === name)
    if (entity !== undefined) return `/cases/${view.row.id}/entities/${entity.id}`
    const note = view.notes.find((row) => row.title.toLowerCase() === name)
    if (note !== undefined) return `/cases/${view.row.id}/notes/${note.id}`
    return undefined
}

/** The case's notes, the latest written first; a row opens its note. */
function NoteList({ view, desk }: { view: CaseView; desk: Desk }) {
    const [creating, setCreating] = useState(false)
    const caseId = view.row.id
    const columns: DataColumn<NoteRow>[] = [
        {
            id: 'title',
            header: 'Note',
            width: 'minmax(14rem,2fr)',
            hideable: false,
            stackTitle: 'free',
            sortValue: (row) => row.title,
            cell: (row) => (
                <span className="flex min-w-0 flex-col">
                    <span className="truncate font-medium">{row.title}</span>
                    <span className="truncate text-muted-foreground">
                        {wikiLinksIn(row.body)
                            .map((link) => link.target)
                            .filter((target, index, all) => all.indexOf(target) === index)
                            .join(', ') || 'Links to nothing yet'}
                    </span>
                </span>
            ),
        },
        { id: 'author', header: 'Author', width: '7rem', sortValue: (row) => row.author, stack: 'secondary', cell: (row) => row.author },
        {
            id: 'updated',
            header: 'Written',
            width: '7rem',
            align: 'end',
            sortValue: (row) => row.updated,
            stack: 'secondary',
            cell: (row) => formatAgo(row.updated, desk.now),
        },
    ]
    return (
        <>
            <PageHeader
                title="Notes"
                count={view.notes.length}
                description="The analysts’ notes in markdown. A [[link]] names an entity or another note, and opens it."
                actions={
                    <Button onClick={() => setCreating(true)}>
                        <Plus />
                        New
                    </Button>
                }
            />
            <DataTable
                rowHeight="auto"
                columns={columns}
                rows={view.notes}
                rowKey={(row) => row.id}
                onOpen={(row) => navigate(`/cases/${caseId}/notes/${row.id}`)}
                defaultSort={{ column: 'updated', direction: 'desc' }}
                searchBy={(row) => `${row.title} ${row.body}`}
                empty="No note yet. New starts one."
            />
            <PromptDialog
                open={creating}
                onOpenChange={setCreating}
                title="New note"
                label="Title"
                validate={(title) =>
                    title.trim() === ''
                        ? 'Give the note a title.'
                        : view.notes.some((row) => row.title.toLowerCase() === title.trim().toLowerCase())
                          ? 'The case has a note of that title.'
                          : null
                }
                onSubmit={(title) => {
                    const id = newId('note')
                    return notes
                        .create({ case: caseId, title: title.trim(), body: `# ${title.trim()}\n\n`, author: ME, updated: Date.now() }, id)
                        .then(() => {
                            touch(caseId)
                            setCreating(false)
                            navigate(`/cases/${caseId}/notes/${id}`)
                        })
                }}
            />
        </>
    )
}

/** One note, written in markdown beside its preview; its `[[links]]` complete from the case's entities and notes and open them. */
function NoteEditor({ view, note, wrap }: { view: CaseView; note: NoteRow; wrap: boolean }) {
    const [draft, setDraft] = useState(note.body)
    const [shown, setShown] = useState<EditPreviewView>('both')
    const [removing, setRemoving] = useState(false)
    const pending = useRef<number | undefined>(undefined)
    const caseId = view.row.id
    // The draft is kept a moment after typing rests, and at once when the note is left.
    const keep = useRef<() => void>(() => undefined)
    keep.current = () => {
        window.clearTimeout(pending.current)
        pending.current = undefined
        if (draft !== note.body) void notes.update(note.id, { body: draft, updated: Date.now(), author: ME })
    }
    useEffect(() => () => keep.current(), [])
    const change = (text: string) => {
        setDraft(text)
        window.clearTimeout(pending.current)
        pending.current = window.setTimeout(() => keep.current(), KEEP_AFTER)
    }
    const completions = [
        ...view.entities.map((row) => ({ label: row.name, detail: ENTITY_WORDS[row.kind] })),
        ...view.notes.filter((row) => row.id !== note.id).map((row) => ({ label: row.title, detail: 'Note' })),
    ]
    const follow = (target: string) => {
        const to = resolve(view, target)
        if (to !== undefined) navigate(to)
        else toast.add({ title: `Nothing in the case is called ${target}`, description: 'Add it as an entity to link to it.' })
    }
    return (
        <Stack gap="section" className="h-full">
            <PageHeader
                title={
                    <InlineEdit
                        label="Title"
                        variant="title"
                        value={note.title}
                        validate={(title) => (title.trim() === '' ? 'Give the note a title.' : null)}
                        onSave={(title) => notes.update(note.id, { title: title.trim(), updated: Date.now() }).then(() => undefined)}
                    />
                }
                description={`By ${note.author}. Hold Cmd or Ctrl and click a [[link]] to open what it names.`}
                actions={
                    <>
                        <Segmented<EditPreviewView>
                            size="sm"
                            label="Show"
                            value={shown}
                            onValueChange={setShown}
                            options={[
                                { value: 'both', label: 'Both' },
                                { value: 'edit', label: 'Markdown' },
                                { value: 'preview', label: 'Preview' },
                            ]}
                        />
                        <Button variant="outline" onClick={() => setRemoving(true)}>
                            <Trash2 />
                            Delete
                        </Button>
                    </>
                }
            />
            <EditPreview
                id="casework-note"
                view={shown}
                className="min-h-96 flex-1"
                edit={
                    <CodeEditor
                        label={`${note.title} as markdown`}
                        language="markdown"
                        variant="pane"
                        value={draft}
                        onValueChange={change}
                        links={completions}
                        onFollowLink={(link) => follow(link.target)}
                        wrap={wrap}
                        search
                        placeholder="Write in markdown; [[ links to an entity or a note"
                    />
                }
                preview={
                    <Markdown
                        content={draft}
                        scale="document"
                        links={{
                            onOpen: (target) => follow(target),
                            href: (target) => {
                                const to = resolve(view, target)
                                return to === undefined ? undefined : `#${to}`
                            },
                            exists: (target) => resolve(view, target) !== undefined,
                        }}
                    />
                }
            />
            <ConfirmDialog
                open={removing}
                onOpenChange={setRemoving}
                question={`Delete ${note.title}?`}
                detail="The note is gone for every analyst on the case."
                confirm={{
                    label: 'Delete',
                    destructive: true,
                    onConfirm: () => {
                        window.clearTimeout(pending.current)
                        keep.current = () => undefined
                        void notes.remove(note.id).then(() => {
                            setRemoving(false)
                            navigate(`/cases/${caseId}/notes`)
                        })
                    },
                }}
            />
        </Stack>
    )
}

/** The case's notes, or the one the route names. */
export function Notes({ view, desk, id }: { view: CaseView; desk: Desk; id: string | undefined }) {
    if (id === undefined) return <NoteList view={view} desk={desk} />
    const note = view.notes.find((row) => row.id === id)
    if (note === undefined) return <PageHeader title="Not found" description="This note was deleted." />
    return <NoteEditor key={note.id} view={view} note={note} wrap={desk.options.wrap} />
}

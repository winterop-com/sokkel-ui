import { AddressInput, isAddress, type Address, type Contact } from '@winterop-com/sokkel-ui/AddressInput'
import { DialogShell } from '@winterop-com/sokkel-ui/DialogShell'
import { FileField } from '@winterop-com/sokkel-ui/FileField'
import { InlineField } from '@winterop-com/sokkel-ui/InlineField'
import { Stack } from '@winterop-com/sokkel-ui/Layout'
import { createStore, useStore } from '@winterop-com/sokkel-ui/hooks/use-store'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { Input } from '@winterop-com/sokkel-ui/primitives/input'
import { Textarea } from '@winterop-com/sokkel-ui/primitives/textarea'
import { toast } from '@winterop-com/sokkel-ui/primitives/toast'
import { Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { addressOf, drafts, freshId, kindOf, ME, nameOf, PEOPLE, type Draft, type DraftMode, type MailFile, type Thread } from './data'
import { letterTime } from './format'
import { settings } from './settings'

/** The people the composer suggests as an address is typed: everyone the post knows but the reader. */
const CONTACTS: readonly Contact[] = PEOPLE.filter((person) => person.address !== ME)

/** The draft open in the composer, if any. */
export const composing = createStore<Draft | null>(null)

/** Opens a draft in the composer. */
export function openDraft(draft: Draft): void {
    composing.set(draft)
}

/** The signature under a new letter, with the blank lines before it. */
function signed(text: string): string {
    const signature = settings.get().signature.trim()
    return signature === '' ? text : `${text}\n\n${signature}`
}

/** Opens a new, empty letter. */
export function composeNew(to: Address[] = []): void {
    openDraft({
        id: freshId('draft'),
        mode: 'new',
        to,
        cc: [],
        subject: '',
        body: signed(''),
        files: [],
        at: Date.now(),
    })
}

/** The quoted text of a letter, as a reply carries it under the answer. */
function quoted(thread: Thread): string {
    const last = thread.letters[thread.letters.length - 1]
    const lines = last.body.split('\n').map((line) => `> ${line}`)
    return `On ${letterTime(last.at, Date.now())}, ${nameOf(last.from)} wrote:\n\n${lines.join('\n')}`
}

/** Opens a reply, a reply to all, or a forward of a conversation's latest letter. */
export function composeFrom(thread: Thread, mode: Exclude<DraftMode, 'new'>): void {
    const last = thread.letters[thread.letters.length - 1]
    const subject = thread.subject.replace(/^(re|fwd):\s*/i, '')
    const fromMe = last.from === ME
    const first = fromMe ? last.to : [last.from]
    const others = mode === 'all' ? [...last.to, ...last.cc].filter((one) => one !== ME && !first.includes(one)) : []
    const body =
        mode === 'forward'
            ? signed(
                  `\n\n---------- Forwarded letter ----------\nFrom: ${nameOf(last.from)} <${last.from}>\nDate: ${letterTime(last.at, Date.now())}\nSubject: ${thread.subject}\n\n${last.body}`,
              )
            : `${signed('')}\n\n${quoted(thread)}`
    openDraft({
        id: freshId('draft'),
        thread: thread.id,
        mode,
        to: mode === 'forward' ? [] : first.map(addressOf),
        cc: others.map(addressOf),
        subject: mode === 'forward' ? `Fwd: ${subject}` : `Re: ${subject}`,
        body,
        files: mode === 'forward' ? last.files : [],
        at: Date.now(),
    })
}

/** The largest file the demo keeps, since it keeps them in the browser's storage. */
const MAX_SIZE = 1_500_000

/** Reads a file from the reader's disk as a letter carries it: a text as its text, any other as a data URI. */
function readFile(file: File): Promise<MailFile> {
    const kind = kindOf(file.name, file.type)
    const base: MailFile = {
        id: freshId('file'),
        name: file.name,
        size: file.size,
        kind,
    }
    if (kind === 'table' || kind === 'json' || kind === 'text' || kind === 'code') return file.text().then((text) => ({ ...base, text }))
    return new Promise((resolve) => {
        const reader = new FileReader()
        reader.onload = () => resolve({ ...base, src: typeof reader.result === 'string' ? reader.result : undefined })
        reader.onerror = () => resolve(base)
        reader.readAsDataURL(file)
    })
}

const TITLES: Record<DraftMode, string> = {
    new: 'New message',
    reply: 'Reply',
    all: 'Reply all',
    forward: 'Forward',
}

/** Whether a draft holds anything worth keeping. */
function written(draft: Draft): boolean {
    return draft.to.length > 0 || draft.cc.length > 0 || draft.subject.trim() !== '' || draft.files.length > 0 || draft.body.trim() !== ''
}

/** The composer: recipients, subject, text and files, kept as a draft while it is written, and sent with a moment to undo. */
export function Composer() {
    const open = useStore(composing)
    return open === null ? null : <ComposeDialog key={open.id} start={open} />
}

function ComposeDialog({ start }: { start: Draft }) {
    const [draft, setDraft] = useState(start)
    const [state, setState] = useState<'new' | 'saving' | 'saved'>('new')
    const [picked, setPicked] = useState<File[]>([])
    // Whether the reader has changed it since it opened; an untouched reply leaves no draft behind.
    const [dirty, setDirty] = useState(false)
    const latest = useRef(draft)
    latest.current = draft

    const change = (patch: Partial<Draft>) => {
        setDirty(true)
        setDraft((current) => ({ ...current, ...patch, at: Date.now() }))
    }

    // Keeps the draft a moment after each change, once it holds something.
    useEffect(() => {
        if (!dirty || !written(draft)) return
        setState('saving')
        const timer = setTimeout(() => {
            void drafts.upsert(draft.id, () => ({ ...draft, sendAt: undefined })).then(() => setState('saved'))
        }, 600)
        return () => clearTimeout(timer)
    }, [draft, dirty])

    const close = () => composing.set(null)

    const keep = () => {
        const now = latest.current
        close()
        if (!dirty || !written(now)) return
        void drafts.upsert(now.id, () => ({ ...now, sendAt: undefined })).then(() => toast.add({ title: 'Draft saved' }))
    }

    const discard = () => {
        close()
        void drafts.remove(draft.id).then(
            () => toast.add({ title: 'Draft discarded' }),
            // A draft never kept has nothing to remove.
            () => undefined,
        )
    }

    const recipients = [...draft.to, ...draft.cc]
    const wrong = recipients.filter((one) => !isAddress(one.address))
    const why =
        draft.to.length === 0
            ? 'Add someone to send it to.'
            : wrong.length > 0
              ? `${wrong.map((one) => one.address).join(', ')} is not an address.`
              : undefined

    const send = () => {
        if (why !== undefined) return
        const wait = settings.get().undo
        const sendAt = Date.now() + wait * 1000
        const out = { ...draft, sendAt }
        close()
        void drafts
            .upsert(out.id, () => out)
            .then(() => {
                toast.add({
                    title: 'Sending',
                    description: `To ${draft.to.map((one) => one.name ?? one.address).join(', ')}`,
                    timeout: wait * 1000,
                    actionProps: {
                        children: 'Undo',
                        onClick: () => {
                            void drafts.list().then((all) => {
                                const held = all.find((one) => one.id === out.id)
                                if (held === undefined || held.sendAt === undefined || held.sendAt <= Date.now()) {
                                    toast.add({ title: 'Too late to undo: it has gone' })
                                    return
                                }
                                void drafts.update(out.id, { sendAt: undefined }).then((back) => openDraft(back))
                            })
                        },
                    },
                })
            })
    }

    return (
        <DialogShell
            open
            onOpenChange={(next) => {
                if (!next) keep()
            }}
            width="lg"
            title={TITLES[draft.mode]}
            closeOnOutsidePress={false}
            confirm={{ label: 'Send', why, onConfirm: send }}
            actions={
                <Button variant="ghost" onClick={discard}>
                    <Trash2 aria-hidden />
                    Discard
                </Button>
            }
            footer={<span aria-live="polite">{state === 'saving' ? 'Saving draft' : state === 'saved' ? 'Draft saved' : undefined}</span>}
            words={{ cancel: 'Close' }}
        >
            <Stack gap="none">
                <AddressInput
                    label="To"
                    bare
                    value={draft.to}
                    onValueChange={(to) => change({ to })}
                    contacts={CONTACTS}
                    autoFocus={draft.to.length === 0}
                />
                <AddressInput label="Cc" bare value={draft.cc} onValueChange={(cc) => change({ cc })} contacts={CONTACTS} />
                <InlineField id="compose-subject" label="Subject">
                    <Input bare id="compose-subject" value={draft.subject} onChange={(event) => change({ subject: event.target.value })} />
                </InlineField>
                <Textarea
                    bare
                    value={draft.body}
                    onChange={(event) => change({ body: event.target.value })}
                    aria-label="Message"
                    rows={12}
                    className="px-1 py-3 leading-relaxed"
                    autoFocus={draft.to.length > 0}
                />
                <FileField
                    id="compose-files"
                    label="Attach"
                    variant="compact"
                    value={picked}
                    maxSize={MAX_SIZE}
                    stored={draft.files.map((file) => ({
                        id: file.id,
                        name: file.name,
                        size: file.size,
                        image: file.kind === 'image' ? file.src : undefined,
                    }))}
                    onRemoveStored={(id) => change({ files: draft.files.filter((file) => file.id !== id) })}
                    onValueChange={(files) => {
                        setPicked([])
                        setDirty(true)
                        void Promise.all(files.map(readFile)).then((read) =>
                            setDraft((current) => ({
                                ...current,
                                files: [...current.files, ...read],
                                at: Date.now(),
                            })),
                        )
                    }}
                />
            </Stack>
        </DialogShell>
    )
}

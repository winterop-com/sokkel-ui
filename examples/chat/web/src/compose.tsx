import { MessageComposer, type MentionPerson } from '@winterop-com/sokkel-ui/MessageComposer'
import { createStore, useStore } from '@winterop-com/sokkel-ui/hooks/use-store'
import { toast } from '@winterop-com/sokkel-ui/primitives/toast'
import { Hash, Lock } from 'lucide-react'
import { useState } from 'react'

import { ME, newId, PEOPLE, post, type Channel, type SharedFile } from './data'
import { sizeOf } from './format'
import { settings } from './settings'

/** What is being written, by conversation id or `thread:<message id>`, kept while the page is open. */
const drafts = createStore<Record<string, string>>({})

const MENTIONABLE: MentionPerson[] = PEOPLE.filter((person) => person.id !== ME).map((person) => ({
    id: person.id,
    name: person.name,
    handle: person.id,
    detail: person.role,
}))

/** The largest picture kept with its message, in bytes; a larger one is shared as a file. */
const PICTURE_LIMIT = 600 * 1024

function readPicture(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result))
        reader.onerror = () => reject(reader.error ?? new Error(`Could not read ${file.name}.`))
        reader.readAsDataURL(file)
    })
}

/** A file chosen to share, as its message keeps it: a small picture with its picture, anything else as a card. */
async function shared(file: File): Promise<SharedFile> {
    const picture = file.type.startsWith('image/') && file.size <= PICTURE_LIMIT
    const kind = file.name.includes('.') ? file.name.split('.').pop()?.toUpperCase() : undefined
    return {
        id: newId('f'),
        name: file.name,
        kind: picture ? 'image' : 'file',
        url: picture ? await readPicture(file) : undefined,
        detail: [kind, sizeOf(file.size)].filter(Boolean).join(', '),
    }
}

/** Asks the browser for files to share. */
function chooseFiles(): Promise<File[]> {
    return new Promise((resolve) => {
        const input = document.createElement('input')
        input.type = 'file'
        input.multiple = true
        input.addEventListener('change', () => resolve(Array.from(input.files ?? [])))
        input.click()
    })
}

/**
 * The composer at a conversation's foot or a thread's: Enter sends, `@` suggests the teammates,
 * the emoji button puts an emoji in, and Attach shares the files chosen at once, with what is
 * written as their message. In a thread the reply can go to the conversation as well.
 */
export function Compose({ channel, parent }: { channel: Channel; parent?: string }) {
    const where = parent === undefined ? channel.id : `thread:${parent}`
    const draft = useStore(drafts)[where] ?? ''
    const options = useStore(settings)
    const [also, setAlso] = useState(false)
    const setDraft = (value: string) => drafts.update((now) => ({ ...now, [where]: value }))
    const name = channel.kind === 'direct' ? channel.name : `#${channel.name}`
    const send = (files: SharedFile[] = []) => {
        const text = draft.trim()
        if (text === '' && files.length === 0) return
        setDraft('')
        void post({ channel: channel.id, author: ME, text, parent: parent ?? null, also: parent !== undefined && also, files })
    }
    return (
        <MessageComposer
            value={draft}
            onChange={setDraft}
            onSend={() => send()}
            onAttach={() => {
                void chooseFiles().then(async (chosen) => {
                    if (chosen.length === 0) return
                    try {
                        send(await Promise.all(chosen.map(shared)))
                    } catch (failure) {
                        toast.add({
                            type: 'error',
                            title: 'Not shared',
                            description: failure instanceof Error ? failure.message : String(failure),
                        })
                    }
                })
            }}
            emojiPicker={{ storeKey: 'emoji' }}
            mentions={{ people: MENTIONABLE }}
            defaultFormatting={parent === undefined && options.formatting}
            alsoSendTo={
                parent === undefined || channel.kind === 'direct' ? undefined : (
                    <>
                        {channel.kind === 'private' ? <Lock className="size-3" aria-hidden /> : <Hash className="size-3" aria-hidden />}
                        {channel.name}
                    </>
                )
            }
            alsoSend={also}
            onAlsoSendChange={setAlso}
            words={{ placeholder: parent === undefined ? `Message ${name}` : 'Reply' }}
        />
    )
}

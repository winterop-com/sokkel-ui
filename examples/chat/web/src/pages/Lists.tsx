import { Stack } from '@winterop-com/sokkel-ui/Layout'
import { MessageRow } from '@winterop-com/sokkel-ui/MessageRow'
import { PageHeader } from '@winterop-com/sokkel-ui/PageHeader'
import { useStore } from '@winterop-com/sokkel-ui/hooks/use-store'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@winterop-com/sokkel-ui/primitives/empty'
import { useEffect, useState } from 'react'
import { navigate } from '@winterop-com/sokkel-ui/hooks/use-hash-route.shared'

import { ME, messages, type Channel, type Message } from '../data'
import { excerpt, placeName, shortWhen } from '../format'
import { land } from '../live'
import { setSettings, settings } from '../settings'
import { useChat } from '../state'

/** A thread the reader is in: they started it or replied in it. */
export interface MyThread {
    parent: Message
    replies: Message[]
    latest: number
}

/** Every thread the reader started or replied in, the latest reply first. */
export function myThreads(all: readonly Message[]): MyThread[] {
    const parents = all.filter((message) => message.parent === null)
    return parents
        .map((parent) => {
            const replies = all.filter((message) => message.parent === parent.id)
            return { parent, replies, latest: replies.at(-1)?.at ?? parent.at }
        })
        .filter(({ parent, replies }) => replies.length > 0 && (parent.author === ME || replies.some((reply) => reply.author === ME)))
        .sort((a, b) => b.latest - a.latest)
}

/** How many replies came from others in the reader's threads since they last looked. */
export function newReplies(all: readonly Message[], since: number): number {
    return myThreads(all).reduce((sum, thread) => sum + thread.replies.filter((reply) => reply.author !== ME && reply.at > since).length, 0)
}

/** Opens a message where it was said: in its thread when it is a reply, marked. */
export function openMessage(message: Message): void {
    land(message.id)
    const thread = message.parent === null ? '' : `/thread/${message.parent}`
    navigate(`/c/${message.channel}${thread}`)
}

function Nothing({ title, children }: { title: string; children: string }) {
    return (
        <Empty>
            <EmptyHeader>
                <EmptyTitle>{title}</EmptyTitle>
                <EmptyDescription>{children}</EmptyDescription>
            </EmptyHeader>
        </Empty>
    )
}

const nameOf = (channels: readonly Channel[], id: string) => {
    const found = channels.find((channel) => channel.id === id)
    return found === undefined ? id : placeName(found)
}

/** The threads the reader is in, those with replies since they last looked drawn unread; looking marks them read. */
export function Threads() {
    const chat = useChat()
    const { threadsRead } = useStore(settings)
    // What was new as the page opened stays marked while it is open.
    const [since] = useState(threadsRead)
    useEffect(() => setSettings({ threadsRead: Date.now() }), [chat.messages.length])
    const threads = myThreads(chat.messages)
    return (
        <Stack gap="section">
            <PageHeader
                title="Threads"
                count={threads.length}
                description="The threads you started or replied in, the latest reply first."
            />
            {threads.length === 0 ? (
                <Nothing title="No threads">Reply to a message to start one.</Nothing>
            ) : (
                <Stack gap="none">
                    {threads.map(({ parent, replies, latest }) => {
                        const last = replies[replies.length - 1]
                        return (
                            <MessageRow
                                key={parent.id}
                                from={`${nameOf(chat.channels, parent.channel)}, ${parent.author}`}
                                subject={excerpt(parent.text, 90)}
                                snippet={`${last.author}: ${excerpt(last.text)}`}
                                time={shortWhen(latest)}
                                count={replies.length + 1}
                                unread={replies.some((reply) => reply.author !== ME && reply.at > since)}
                                attachment={parent.files.length > 0}
                                onOpen={() => navigate(`/c/${parent.channel}/thread/${parent.id}`)}
                            />
                        )
                    })}
                </Stack>
            )}
        </Stack>
    )
}

/** The messages the reader saved for later, the newest first; the star takes one off the list. */
export function Saved() {
    const chat = useChat()
    const saved = chat.messages.filter((message) => message.saved).reverse()
    return (
        <Stack gap="section">
            <PageHeader title="Saved" count={saved.length} description="Messages kept for later, from any conversation." />
            {saved.length === 0 ? (
                <Nothing title="Nothing saved">Save a message from its menu to find it here.</Nothing>
            ) : (
                <Stack gap="none">
                    {saved.map((message) => (
                        <MessageRow
                            key={message.id}
                            from={message.author}
                            subject={nameOf(chat.channels, message.channel)}
                            snippet={excerpt(message.text)}
                            time={shortWhen(message.at)}
                            starred
                            onStarredChange={(starred) => void messages.update(message.id, { saved: starred })}
                            attachment={message.files.length > 0}
                            onOpen={() => openMessage(message)}
                        />
                    ))}
                </Stack>
            )}
        </Stack>
    )
}

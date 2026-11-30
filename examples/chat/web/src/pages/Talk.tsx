import { AttachmentList } from '@winterop-com/sokkel-ui/AttachmentList'
import { ChannelHeader, type ChannelHeaderAction } from '@winterop-com/sokkel-ui/ChannelHeader'
import { Conversation, ConversationStart, ThreadView } from '@winterop-com/sokkel-ui/Conversation'
import { DescriptionList } from '@winterop-com/sokkel-ui/DescriptionList'
import { ChatTyping } from '@winterop-com/sokkel-ui/ChatMessage'
import { Fill, Stack } from '@winterop-com/sokkel-ui/Layout'
import { PersonAvatar } from '@winterop-com/sokkel-ui/PersonAvatar'
import { ProfileRow } from '@winterop-com/sokkel-ui/ProfileRow'
import { PanelSection } from '@winterop-com/sokkel-ui/SidePanel'
import { useStore } from '@winterop-com/sokkel-ui/hooks/use-store'
import { kindOf } from '@winterop-com/sokkel-ui/lib/kind'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@winterop-com/sokkel-ui/primitives/empty'
import { Bell, BellOff, FileText, Hash, Lock, MessageSquare, Phone, Pin, Star } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { go } from 'tidevann-shared/router'

import { Compose } from '../compose'
import { channels, ME, personOf, type Channel, type Message } from '../data'
import { inChannel, when } from '../format'
import { live, startCall, typingNote } from '../live'
import { markUnread, MessageList, MessageView } from '../messages'
import { settings } from '../settings'
import { ask, useChat } from '../state'

export type TalkTab = 'messages' | 'files' | 'pins'

/** The conversation's address, or one of its views. */
export const talkHref = (id: string, view?: string) => `#/c/${id}${view === undefined ? '' : `/${view}`}`

/** Stars a conversation at the end of the starred, or takes its star away. */
function toggleStar(channel: Channel, all: readonly Channel[]) {
    const last = Math.max(-1, ...all.map((one) => one.star ?? -1))
    return channels.update(channel.id, { star: channel.star === null ? last + 1 : null })
}

/** Who is typing at a place, unless the reader turned that off. */
function useTyping(where: string): string | undefined {
    const shown = useStore(settings).typing
    const typing = useStore(live).typing[where] ?? []
    return shown ? typingNote(typing) : undefined
}

/**
 * One conversation: its header with the star, mute, the call and the views, then its messages
 * (marked read as they come in while it is open), the files shared in it, or what it keeps pinned.
 */
export function Talk({
    channel,
    tab,
    openThread,
    onDetails,
}: {
    channel: Channel
    tab: TalkTab
    openThread?: string
    onDetails: () => void
}) {
    const chat = useChat()
    const presence = useStore(live).presence
    const call = useStore(live).call
    // The read mark as the conversation opened, so the line where the new messages begin stays put.
    const [readAtOpen] = useState(channel.read)
    // A message marked unread keeps the conversation unread until it is left.
    const [held, setHeld] = useState(false)
    const typing = useTyping(channel.id)
    const list = chat.messages.filter((message) => message.channel === channel.id && inChannel(message))
    const latest = list.at(-1)?.at ?? 0
    useEffect(() => {
        if (held || tab !== 'messages' || latest <= channel.read || document.visibilityState !== 'visible') return
        void channels.update(channel.id, { read: latest })
    }, [held, tab, latest, channel.id, channel.read])

    const direct = channel.kind === 'direct'
    const person = direct ? personOf(channel.name) : undefined
    const actions: ChannelHeaderAction[] = [
        {
            id: 'star',
            label: channel.star === null ? 'Star' : 'Remove the star',
            icon: <Star aria-hidden />,
            pressed: channel.star !== null,
            onClick: () => void toggleStar(channel, chat.channels),
        },
        {
            id: 'mute',
            label: channel.muted ? 'Unmute' : 'Mute',
            icon: channel.muted ? <BellOff aria-hidden /> : <Bell aria-hidden />,
            pressed: channel.muted,
            onClick: () => void channels.update(channel.id, { muted: !channel.muted }),
        },
        {
            id: 'call',
            label: call?.channel === channel.id ? 'Back to the call' : 'Start a call',
            icon: <Phone aria-hidden />,
            pressed: call?.channel === channel.id,
            onClick: () => {
                if (call === null) startCall(channel.id)
                if (call === null || call.channel === channel.id) go('/call')
            },
        },
    ]
    const header = (
        <ChannelHeader
            name={channel.name}
            kind={direct ? 'direct' : 'channel'}
            private={channel.kind === 'private'}
            topic={direct ? person?.role : channel.topic}
            presence={direct ? presence[channel.name] : undefined}
            onDetails={direct ? () => go(`/people/${channel.name}`) : onDetails}
            members={direct ? undefined : channel.members.map((name) => ({ name }))}
            memberCount={direct ? undefined : channel.members.length}
            onMembers={direct ? undefined : onDetails}
            actions={actions}
            tabs={[
                { id: 'messages', label: 'Messages', icon: <MessageSquare aria-hidden /> },
                { id: 'files', label: 'Files', icon: <FileText aria-hidden /> },
                { id: 'pins', label: 'Pins', icon: <Pin aria-hidden /> },
            ]}
            tab={tab}
            onTabChange={(next) => go(talkHref(channel.id, next === 'messages' ? undefined : next).slice(1))}
        />
    )
    if (tab === 'files') return <Files channel={channel} header={header} />
    if (tab === 'pins') return <Pins channel={channel} header={header} />
    return (
        <Conversation header={header} typing={typing} composer={<Compose key={channel.id} channel={channel} />}>
            {direct ? (
                <ConversationStart
                    picture={<PersonAvatar name={channel.name} size="xl" shape="square" />}
                    title={person?.name ?? channel.name}
                >
                    {person?.about} This is the start of your conversation with {channel.name}.
                </ConversationStart>
            ) : (
                <ConversationStart
                    icon={channel.kind === 'private' ? <Lock aria-hidden /> : <Hash aria-hidden />}
                    title={channel.name}
                    actions={
                        <Button variant="outline" size="sm" onClick={() => ask({ channel })}>
                            {channel.topic === '' ? 'Set a topic' : 'Edit the topic'}
                        </Button>
                    }
                >
                    {channel.topic === '' ? `The start of #${channel.name}.` : channel.topic} Created {when(channel.created)}.
                </ConversationStart>
            )}
            <MessageList
                list={list}
                all={chat.messages}
                read={readAtOpen}
                openThread={openThread}
                onOpenThread={(message) => go(talkHref(channel.id, `thread/${message.parent ?? message.id}`).slice(1))}
                onMarkUnread={(message) => {
                    setHeld(true)
                    markUnread(message)
                }}
            />
        </Conversation>
    )
}

/** What is said when a view has nothing in it. */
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

/** Every file shared in the conversation, newest first, with who shared it and when. */
function Files({ channel, header }: { channel: Channel; header: ReactNode }) {
    const chat = useChat()
    const files = chat.messages
        .filter((message) => message.channel === channel.id)
        .flatMap((message) =>
            message.files.map((file) => ({
                id: file.id,
                name: file.name,
                image: file.kind === 'image' ? file.url : undefined,
                detail: `${file.detail}, shared by ${message.author} ${when(message.at)}`,
            })),
        )
        .reverse()
    return (
        <Stack gap="none" className="h-full min-h-0">
            {header}
            <Fill scroll className="p-(--density-chat-inset)">
                {files.length === 0 ? (
                    <Nothing title="No files">Files shared here are listed here. Attach one from the composer.</Nothing>
                ) : (
                    <AttachmentList files={files} />
                )}
            </Fill>
        </Stack>
    )
}

/** The messages the conversation keeps pinned, oldest first. */
function Pins({ channel, header }: { channel: Channel; header: ReactNode }) {
    const chat = useChat()
    const pinned = chat.messages.filter((message) => message.channel === channel.id && message.pinned)
    return (
        <Stack gap="none" className="h-full min-h-0">
            {header}
            <Fill scroll className="py-3">
                {pinned.length === 0 ? (
                    <Nothing title="Nothing pinned">Pin a message from its menu to keep it here.</Nothing>
                ) : (
                    pinned.map((message) => <MessageView key={message.id} message={message} />)
                )}
            </Fill>
        </Stack>
    )
}

/** A thread in the side panel: the message it started from, the replies, and a reply box that can send to the conversation too. */
export function ThreadPanel({ channel, parent }: { channel: Channel; parent: Message }) {
    const chat = useChat()
    const replies = chat.messages.filter((message) => message.parent === parent.id)
    const typing = useTyping(`thread:${parent.id}`)
    return (
        <ThreadView
            parent={<MessageView message={parent} />}
            composer={
                <>
                    {typing !== undefined && <ChatTyping>{typing}</ChatTyping>}
                    <Compose key={parent.id} channel={channel} parent={parent.id} />
                </>
            }
        >
            <MessageList list={replies} all={chat.messages} />
        </ThreadView>
    )
}

/** A channel's details in the side panel: its topic, when it began, and its members. */
export function DetailsPanel({ channel }: { channel: Channel }) {
    const presence = useStore(live).presence
    return (
        <Stack gap="section">
            <PanelSection
                title="About"
                actions={
                    <Button variant="ghost" size="sm" onClick={() => ask({ channel })}>
                        Edit
                    </Button>
                }
            >
                <DescriptionList
                    size="sm"
                    items={[
                        { term: 'Topic', value: channel.topic === '' ? 'None yet' : channel.topic },
                        { term: 'Kind', value: channel.kind === 'private' ? 'Private channel' : 'Channel' },
                        { term: 'Created', value: when(channel.created) },
                    ]}
                />
            </PanelSection>
            <PanelSection title={`Members, ${String(channel.members.length)}`}>
                <Stack gap="md">
                    {channel.members.map((id) => {
                        const person = personOf(id)
                        return (
                            <ProfileRow
                                key={id}
                                name={id === ME ? `${person?.name ?? id} (you)` : (person?.name ?? id)}
                                color={kindOf(id)}
                                detail={`${person?.role ?? ''}, ${presence[id] === 'active' ? 'active' : 'away'}`}
                                href={`#/people/${id}`}
                            />
                        )
                    })}
                </Stack>
            </PanelSection>
        </Stack>
    )
}

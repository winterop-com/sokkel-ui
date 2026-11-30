import { ChatDay, ChatMessage, ChatNewDivider, type ChatFile, type ChatThread } from '@winterop-com/sokkel-ui/ChatMessage'
import { Markdown } from '@winterop-com/sokkel-ui/Markdown'
import { useStore } from '@winterop-com/sokkel-ui/hooks/use-store'
import { DropdownMenuItem, DropdownMenuSeparator } from '@winterop-com/sokkel-ui/primitives/dropdown-menu'
import { toast } from '@winterop-com/sokkel-ui/primitives/toast'
import { Fragment, type ReactNode } from 'react'

import { channels, ME, messages, toggleReactionOf, type Message } from './data'
import { clock, dayLabel, fullTime, when } from './format'
import { live } from './live'
import { ask } from './state'

/** A message's files as the chat draws them: a picture kept with it, or a card. */
const filesOf = (message: Message): ChatFile[] =>
    message.files.map((file) => ({
        id: file.id,
        name: file.name,
        kind: file.kind === 'image' && file.url !== undefined ? 'image' : 'file',
        url: file.url,
        detail: file.detail,
    }))

/** The replies under a message, folded into its thread line; none when it has none. */
export function threadOf(message: Message, all: readonly Message[]): ChatThread | undefined {
    const replies = all.filter((one) => one.parent === message.id)
    if (replies.length === 0) return undefined
    const people = [...new Set(replies.map((one) => one.author).reverse())].map((name) => ({ name }))
    return { count: replies.length, people, last: when(replies[replies.length - 1].at) }
}

export interface MessageViewProps {
    message: Message
    continued?: boolean
    highlighted?: boolean
    /** Its thread line, in the conversation's column. */
    thread?: ChatThread
    onOpenThread?: () => void
    /** Sets the conversation's read mark before this message. */
    onMarkUnread?: () => void
}

/** One message with everything it does: reactions, the thread, and its menu (copy, save, pin, mark unread, and edit and delete for the reader's own). */
export function MessageView({ message, continued = false, highlighted = false, thread, onOpenThread, onMarkUnread }: MessageViewProps) {
    const landed = useStore(live).landed === message.id
    const mine = message.author === ME
    const menu = (
        <>
            <DropdownMenuItem
                onClick={() => {
                    void navigator.clipboard.writeText(message.text).then(
                        () => toast.add({ title: 'Copied the text' }),
                        () => toast.add({ type: 'error', title: 'Not copied', description: 'The browser kept the clipboard closed.' }),
                    )
                }}
            >
                Copy text
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => void messages.update(message.id, { saved: !message.saved })}>
                {message.saved ? 'Remove from saved' : 'Save for later'}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => void messages.update(message.id, { pinned: !message.pinned })}>
                {message.pinned ? 'Unpin' : 'Pin to the conversation'}
            </DropdownMenuItem>
            {onMarkUnread !== undefined && <DropdownMenuItem onClick={onMarkUnread}>Mark unread</DropdownMenuItem>}
            {mine && (
                <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => ask({ edit: message })}>Edit message</DropdownMenuItem>
                    <DropdownMenuItem variant="destructive" onClick={() => ask({ remove: message })}>
                        Delete message
                    </DropdownMenuItem>
                </>
            )}
        </>
    )
    return (
        <ChatMessage
            author={message.author}
            time={clock(message.at)}
            timeTitle={fullTime(message.at)}
            continued={continued}
            editedAt={message.edited === null ? undefined : when(message.edited)}
            highlighted={highlighted || landed}
            files={filesOf(message)}
            reactions={message.reactions.map((reaction) => ({
                id: reaction.emoji,
                icon: reaction.emoji,
                label: `${reaction.name}: ${reaction.by.join(', ')}`,
                count: reaction.by.length,
                mine: reaction.by.includes(ME),
            }))}
            onReact={(emoji) => {
                const found = message.reactions.find((reaction) => reaction.emoji === emoji)
                void toggleReactionOf(message.id, ME, emoji, found?.name ?? emoji)
            }}
            onReaction={(emoji, name) => void toggleReactionOf(message.id, ME, emoji, name)}
            reactionBar={{ picker: { storeKey: 'emoji' } }}
            thread={thread}
            onOpenThread={onOpenThread}
            onReply={onOpenThread}
            menu={menu}
        >
            <Markdown content={message.text} />
        </ChatMessage>
    )
}

/** Whether a message runs on from the one before it: the same author, the same day, within five minutes. */
function runsOn(before: Message | undefined, message: Message): boolean {
    return (
        before !== undefined &&
        before.author === message.author &&
        message.at - before.at < 5 * 60_000 &&
        dayLabel(before.at) === dayLabel(message.at)
    )
}

/**
 * A conversation's messages under their days, each run of one author's messages drawn as one,
 * and the line where the unread ones began. `read` is the reader's mark as the conversation opened.
 */
export function MessageList({
    list,
    all,
    read,
    openThread,
    onOpenThread,
    onMarkUnread,
}: {
    list: readonly Message[]
    all: readonly Message[]
    read?: number
    openThread?: string
    onOpenThread?: (message: Message) => void
    onMarkUnread?: (message: Message) => void
}) {
    const days: { label: string; rows: ReactNode[] }[] = []
    const firstNew = read === undefined ? undefined : list.find((message) => message.at > read && message.author !== ME)
    list.forEach((message, index) => {
        const label = dayLabel(message.at)
        if (days.at(-1)?.label !== label) days.push({ label, rows: [] })
        const before = list[index - 1]
        const isNew = message === firstNew
        days[days.length - 1].rows.push(
            <Fragment key={message.id}>
                {isNew && <ChatNewDivider />}
                <MessageView
                    message={message}
                    continued={!isNew && runsOn(before, message)}
                    highlighted={openThread === message.id}
                    thread={message.parent === null ? threadOf(message, all) : undefined}
                    onOpenThread={onOpenThread === undefined ? undefined : () => onOpenThread(message)}
                    onMarkUnread={onMarkUnread === undefined ? undefined : () => onMarkUnread(message)}
                />
            </Fragment>,
        )
    })
    return days.map((day) => (
        <ChatDay key={day.label} label={day.label}>
            {day.rows}
        </ChatDay>
    ))
}

/** Sets a conversation's read mark just before a message. */
export function markUnread(message: Message): void {
    void channels.update(message.channel, { read: message.at - 1 })
}

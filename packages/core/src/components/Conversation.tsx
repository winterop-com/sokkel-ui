import type { ReactNode } from 'react'

import { cn } from '../lib/cn'
import { ChatTyping } from './ChatMessage'

export interface ConversationProps {
    /** The head of the conversation, such as a `ChannelHeader`. */
    header?: ReactNode
    /** The people who write now, below the messages. */
    typing?: ReactNode
    /** The box at the bottom, such as a `MessageComposer`. */
    composer?: ReactNode
    /** The messages, such as `ChatDay`s of `ChatMessage`s, with the oldest first. */
    children: ReactNode
    className?: string
}

/**
 * The column of a conversation in a team chat. The header is at the top, and the messages scroll
 * below it and start at the latest one. The people who write now and the composer are at the
 * bottom. The column fills the height of its box.
 */
export function Conversation({ header, typing, composer, children, className }: ConversationProps) {
    return (
        <div className={cn('flex h-full min-h-0 flex-col', className)}>
            {header}
            <div className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto">
                <div className="pt-1 pb-3">{children}</div>
            </div>
            {typing === undefined ? (
                composer !== undefined && <div className="h-2 shrink-0" aria-hidden />
            ) : (
                <ChatTyping>{typing}</ChatTyping>
            )}
            {composer !== undefined && <div className="shrink-0 px-(--density-chat-inset) pb-4">{composer}</div>}
        </div>
    )
}

export interface ConversationStartProps {
    /** The person's picture, such as a `PersonAvatar` at `xl`. It shows as given. */
    picture?: ReactNode
    /** The icon of the channel, on a tile with a light primary ground, when there is no `picture`. */
    icon?: ReactNode
    title: ReactNode
    /** What the conversation is about, below its name. */
    children?: ReactNode
    /** Buttons for the first steps: add people, set a topic. */
    actions?: ReactNode
    className?: string
}

/**
 * The start of a conversation, above its messages. It shows a large picture of the person, or the
 * icon of the channel on a tile. Then come the name, a line about the conversation, and buttons for
 * the first steps.
 */
export function ConversationStart({ picture, icon, title, children, actions, className }: ConversationStartProps) {
    return (
        <div className={cn('flex max-w-lg flex-col items-start gap-3 px-(--density-chat-inset) pt-6 pb-4', className)}>
            {picture ??
                (icon !== undefined && (
                    <span className="flex size-16 items-center justify-center rounded-xl bg-primary/15 text-primary-ink [&_svg]:size-7">
                        {icon}
                    </span>
                ))}
            <div className="flex flex-col gap-1">
                <h2 className="text-page-title">{title}</h2>
                {children !== undefined && <p className="text-sm text-muted-foreground">{children}</p>}
            </div>
            {actions !== undefined && <div className="flex flex-wrap gap-2">{actions}</div>}
        </div>
    )
}

export interface ThreadViewProps {
    /** The first message of the thread, as a `ChatMessage`. */
    parent: ReactNode
    /** The reply box, such as a `MessageComposer`. */
    composer?: ReactNode
    /** The replies, as `ChatMessage`s, with the oldest first. */
    children?: ReactNode
    /** The people who write a reply now, below the replies, as in the conversation. */
    typing?: ReactNode
    className?: string
}

/**
 * A thread in a side panel. The first message, the replies and the reply box are in one column that
 * scrolls. The replies are directly below the first message, and the box is after the last reply.
 * Give `continued` to the replies in a row from the same author, so that they look like one group.
 * `typing` shows who writes a reply, between the last reply and the box, as `Conversation` does
 * above its composer.
 */
export function ThreadView({ parent, composer, children, typing, className }: ThreadViewProps) {
    return (
        <div className={cn('flex h-full min-h-0 flex-col', className)}>
            <div className="min-h-0 flex-1 overflow-y-auto pt-1 pb-4">
                {parent}
                {children}
                {typing !== undefined && (
                    <div className="pt-2">
                        <ChatTyping>{typing}</ChatTyping>
                    </div>
                )}
                {composer !== undefined && (
                    <div className={cn('px-(--density-chat-inset)', typing === undefined ? 'pt-3' : 'pt-1')}>{composer}</div>
                )}
            </div>
        </div>
    )
}

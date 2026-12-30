'use client'

import { IconButton } from './IconButton'
import { ChevronDown, Hash, Lock, Users } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '../lib/cn'
import { useWords } from '../lib/words'
import { ChatFace, type ChatPerson } from './ChatMessage'
import { PersonAvatar, PresenceDot, type Presence } from './PersonAvatar'
import { Button } from './ui/button'
import { Tabs, TabsList, TabsTrigger } from './ui/tabs'
import { CHANNEL_HEADER_PART } from './ChannelHeader.shared'

export { CHANNEL_HEADER_MESSAGES, CHANNEL_HEADER_PART, CHANNEL_HEADER_WORDS } from './ChannelHeader.shared'

/** An icon button at the end of the header: pinned messages, search, more. */
export interface ChannelHeaderAction {
    id: string
    label: string
    icon: ReactNode
    onClick?: () => void
    /** Shows the button as pressed, for example while the panel that it opens is visible. */
    pressed?: boolean
}

/** A view of the conversation, as a tab below the header: messages, files, pins. */
export interface ChannelHeaderTab {
    id: string
    label: string
    icon?: ReactNode
}

export interface ChannelHeaderWords {
    channel: string
    private: string
    /** The name of the member button: `12 members`. */
    members: (count: number) => string
    /** The name of the control that opens the details, from the name of the conversation. */
    details: (name: string) => string
    presence: Record<Presence, string>
    tabs: string
}

export interface ChannelHeaderProps {
    /** The channel's name without the `#`, or the person's name. */
    name: string
    topic?: ReactNode
    kind?: 'channel' | 'direct'
    /** A channel that only its members can see. It has a lock. */
    private?: boolean
    /** For `direct`: the person's picture as a node. Without it, the initials show on the person's color. */
    avatar?: ReactNode
    /** For `direct`: the address of the person's picture. The picture replaces the initials after it loads. */
    image?: string
    /** For `direct`: whether the person is around. */
    presence?: Presence
    /** Makes the name a button that opens the details of the channel or the person. */
    onDetails?: () => void
    /** Some of the members, as pictures or as people. The header shows the first three. */
    members?: readonly (ReactNode | ChatPerson)[]
    /** The number of members, beside their pictures. */
    memberCount?: number
    onMembers?: () => void
    actions?: readonly ChannelHeaderAction[]
    tabs?: readonly ChannelHeaderTab[]
    /** The current tab. The default is the first one. */
    tab?: string
    onTabChange?: (id: string) => void
    /** More actions at the end, after `actions`: a menu, a call button. */
    children?: ReactNode
    className?: string
    words?: Partial<ChannelHeaderWords>
}

/**
 * The head of a conversation in a team chat. It shows `#` (a lock when `private`) and the name of
 * the channel, with the topic muted after it. Then come the members as a stack of pictures with
 * their count, and the icon actions of the header. A direct conversation (`kind="direct"`) shows
 * the person's picture and presence in place of the `#`.
 *
 * The name keeps its width. When the header is narrow, the topic gets shorter first, and then
 * hides. `tabs` adds a row of views below the header.
 */
export function ChannelHeader({
    name,
    topic,
    kind = 'channel',
    private: locked = false,
    avatar,
    image,
    presence,
    onDetails,
    members,
    memberCount,
    onMembers,
    actions,
    tabs,
    tab,
    onTabChange,
    children,
    className,
    words: given,
}: ChannelHeaderProps) {
    const words = useWords(CHANNEL_HEADER_PART, given)
    const mark =
        kind === 'direct' ? (
            avatar === undefined ? (
                <PersonAvatar name={name} image={image} size="sm" shape="square" presence={presence} words={{ presence: words.presence }} />
            ) : (
                <span className="relative flex size-6 shrink-0">
                    <span className="flex size-6 items-center justify-center overflow-hidden rounded-md bg-muted text-2xs font-semibold">
                        {avatar}
                    </span>
                    {presence !== undefined && (
                        <PresenceDot presence={presence} label={words.presence[presence]} className="absolute -right-0.5 -bottom-0.5" />
                    )}
                </span>
            )
        ) : locked ? (
            <Lock className="size-4 shrink-0 text-muted-foreground" aria-label={words.private} role="img" />
        ) : (
            <Hash className="size-4 shrink-0 text-muted-foreground" aria-label={words.channel} role="img" />
        )
    const title = (
        <>
            {mark}
            <span className="min-w-0 truncate">{name}</span>
            {onDetails !== undefined && <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />}
        </>
    )
    const shown = members?.slice(0, 3) ?? []
    return (
        <header className={cn('@container shrink-0 border-b border-border bg-background', className)}>
            <div className="flex h-shell-top min-w-0 items-center gap-3 px-(--density-chat-inset)">
                <h1 className="flex min-w-0 shrink items-center text-detail-title">
                    {onDetails !== undefined ? (
                        <button
                            type="button"
                            aria-label={words.details(name)}
                            onClick={onDetails}
                            className="-ml-1.5 flex min-w-0 items-center gap-1.5 rounded-md px-1.5 py-0.5 outline-none hover:bg-hover focus-visible:outline-focus focus-visible:outline-ring focus-visible:outline-solid"
                        >
                            {title}
                        </button>
                    ) : (
                        <span className="flex min-w-0 items-center gap-1.5">{title}</span>
                    )}
                </h1>
                {topic !== undefined && (
                    <p className="hidden min-w-0 flex-1 basis-0 truncate text-sm text-muted-foreground @xl:block">{topic}</p>
                )}
                <div className="ml-auto flex shrink-0 items-center gap-1">
                    {(shown.length > 0 || memberCount !== undefined) && (
                        <Button
                            variant="outline"
                            size="sm"
                            aria-label={memberCount === undefined ? undefined : words.members(memberCount)}
                            onClick={onMembers}
                            className="mr-1 gap-1.5 px-1.5"
                        >
                            <Users className={cn('size-3.5', shown.length > 0 && '@md:hidden')} aria-hidden />
                            {shown.length > 0 && (
                                <span aria-hidden className="hidden -space-x-1 @md:flex">
                                    {shown.map((who, index) => (
                                        <span
                                            key={index}
                                            className="flex size-5 items-center justify-center overflow-hidden rounded-md bg-muted text-2xs font-semibold ring-2 ring-background"
                                        >
                                            <ChatFace who={who} className="text-2xs font-semibold" />
                                        </span>
                                    ))}
                                </span>
                            )}
                            {memberCount !== undefined && <span className="tabular-nums">{memberCount}</span>}
                        </Button>
                    )}
                    {actions?.map((action) => (
                        <IconButton key={action.id} label={action.label} pressed={action.pressed} onClick={action.onClick}>
                            {action.icon}
                        </IconButton>
                    ))}
                    {children}
                </div>
            </div>
            {tabs !== undefined && tabs.length > 0 && (
                <Tabs
                    {...(tab === undefined ? { defaultValue: tabs[0].id } : { value: tab })}
                    onValueChange={(value: string) => onTabChange?.(value)}
                >
                    <TabsList
                        variant="line"
                        aria-label={words.tabs}
                        className="h-9 max-w-full overflow-x-auto overflow-y-hidden px-(--density-chat-inset)"
                    >
                        {tabs.map((entry) => (
                            <TabsTrigger
                                key={entry.id}
                                value={entry.id}
                                className="flex-none px-2 text-sm group-data-horizontal/tabs:after:-bottom-1"
                            >
                                {entry.icon}
                                {entry.label}
                            </TabsTrigger>
                        ))}
                    </TabsList>
                </Tabs>
            )}
        </header>
    )
}

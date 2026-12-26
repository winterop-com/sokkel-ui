'use client'

import { IconButton } from './IconButton'
import { ChevronRight, Ellipsis, FileText, MessageSquareText, SmilePlus } from 'lucide-react'
import { memo, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import { composing } from '../lib/keys'
import { useWords } from '../lib/words'
import type { DragData } from './DragDrop'
import { DragSource, DragSourceGrip } from './DragSource'
import { DRAG_GROUP, GRIP_ON_HOVER } from './DragSource.shared'
import { ImageLightbox, type ImageLightboxWords } from './ImageLightbox'
import { AudioPlayer } from './media/AudioPlayer'
import { VideoPlayer, type VideoPlayerWords } from './media/VideoPlayer'
import { PersonAvatar } from './PersonAvatar'
import { ReactionChips, ReactionPopover, type ChatReaction, type ReactionBarProps } from './ReactionBar'
import { mineOf } from './ReactionBar.shared'
import { Button } from './ui/button'
import { Textarea } from './ui/textarea'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from './ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip'
import { CHAT_MESSAGE_PART, CHAT_NEW_DIVIDER_PART, isChatPerson } from './ChatMessage.shared'

export {
    CHAT_MESSAGE_MESSAGES,
    CHAT_MESSAGE_PART,
    CHAT_MESSAGE_WORDS,
    CHAT_NEW_DIVIDER_PART,
    CHAT_NEW_DIVIDER_WORDS,
    isChatPerson,
} from './ChatMessage.shared'

export type { ChatReaction } from './ReactionBar'

/** A person with a name. The initials show on the person's color, or the picture shows if the app gives one. */
export interface ChatPerson {
    name: string
    image?: string
}

/** The replies to a message, folded into one line. */
export interface ChatThread {
    count: number
    /** The people who replied, as pictures or as people, with the most recent first. The first three show. */
    people: readonly (ReactNode | ChatPerson)[]
    /** When the last reply came, in the app's own words. */
    last: string
}

/** A file sent with a message. */
export interface ChatFile {
    id: string
    name: string
    /**
     * How the file shows. An image is a picture, a recording plays in one line, a video plays in the
     * library's player, and any other file is a card.
     */
    kind: 'image' | 'file' | 'audio' | 'video'
    /** The address of the picture, the recording or the video. */
    url?: string
    /** A short fact under the name: `CSV, 2.1 MB`. */
    detail?: string
    /** The levels of a recording from start to end, each from 0 to 1. They draw its scrubber. */
    waveform?: readonly number[]
    /** The length of a recording in seconds, which shows before the recording loads. */
    duration?: number
}

export interface ChatMessageWords {
    edited: string
    /** The edit time on hover, from `editedAt`. */
    editedAt: (when: string) => string
    react: string
    reply: string
    more: string
    replies: (count: number) => string
    lastReply: (when: string) => string
    /** Replaces the last reply while the pointer is on the thread line. */
    viewThread: string
    /** The words of the players for a recording or a video: play, pause, seek, speed, captions, fullscreen and the others. */
    player: Partial<VideoPlayerWords>
    /** The name of a file's grip, with `fileDrag`. The grip lets the keyboard pick up the file. */
    dragFile: (name: string) => string
    /** The name of the field for an edit in place, for a screen reader. */
    editLabel: string
    /** Cancels the edit and keeps the original message. */
    cancelEdit: string
    /** Saves the edit. */
    saveEdit: string
    /** The keys of an edit in place, in a line below it. */
    editKeys: string
    /** The words of a full-screen picture, with `lightbox`. */
    lightbox: Partial<ImageLightboxWords>
}

/** The link glyph drawn before every link in a body, as a mask so it takes the link's color. */
const LINK_ICON = `url("data:image/svg+xml,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
)}")`

const BODY = cn(
    'min-w-0 text-sm leading-relaxed wrap-break-word',
    '[&_a]:text-primary-ink [&_a]:underline [&_a]:underline-offset-2',
    "[&_a]:before:mr-0.5 [&_a]:before:inline-block [&_a]:before:size-3.5 [&_a]:before:bg-current [&_a]:before:align-[-0.125em] [&_a]:before:content-['']",
    '[&_a]:before:[mask:var(--chat-link-icon)_center/contain_no-repeat]',
)

/** Lets the "(edited)" mark follow the last line of a body made of blocks, as markdown is. */
const INLINE_END = '[&>div:nth-last-child(2)]:inline [&>div:nth-last-child(2)>p:last-child]:inline [&>p:nth-last-child(2)]:inline'

/** A picture sent with a message, as the message draws it. */
const PICTURE = 'max-h-60 max-w-[min(100%,24rem)] rounded-lg border border-border object-cover'

/** An edit of a message in place: its text, and the functions that save or cancel the edit. */
export interface ChatMessageEdit {
    /** The text at the start of the edit, as in the source of the message. */
    text: string
    /** Called with the new text on Save or Enter. The component does not save an empty text. */
    onSave: (text: string) => void
    /** Called on Cancel or Escape. */
    onCancel: () => void
}

/**
 * The editor in a message's body's place: the text in a field that grows with it, the caret at its
 * end, Escape to cancel and Enter to save (Shift+Enter breaks the line), and the two buttons under it.
 */
function EditInPlace({ edit, words }: { edit: ChatMessageEdit; words: ChatMessageWords }) {
    const [draft, setDraft] = useState(edit.text)
    const field = useRef<HTMLTextAreaElement>(null)
    useEffect(() => {
        const area = field.current
        if (area === null) return
        area.focus()
        area.setSelectionRange(area.value.length, area.value.length)
    }, [])
    const empty = draft.trim() === ''
    const save = () => {
        if (!empty) edit.onSave(draft)
    }
    return (
        <div data-slot="chat-message-edit" className="mt-0.5 flex flex-col gap-1.5">
            <Textarea
                ref={field}
                value={draft}
                aria-label={words.editLabel}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                    if (event.key === 'Escape') {
                        event.preventDefault()
                        edit.onCancel()
                    } else if (event.key === 'Enter' && !event.shiftKey && !composing(event)) {
                        event.preventDefault()
                        save()
                    }
                }}
                className="max-h-60 min-h-10 leading-6"
            />
            <div className="flex flex-wrap items-center gap-2">
                <span className="mr-auto text-xs text-muted-foreground">{words.editKeys}</span>
                <Button variant="outline" size="sm" onClick={edit.onCancel}>
                    {words.cancelEdit}
                </Button>
                <Button size="sm" disabled={empty} onClick={save}>
                    {words.saveEdit}
                </Button>
            </div>
        </div>
    )
}

export interface ChatFaceProps {
    who: ReactNode | ChatPerson
    className?: string
}

/** A person in a square that the caller sizes: a picture as given, or the initials on the person's color. */
export function ChatFace({ who, className }: ChatFaceProps) {
    if (!isChatPerson(who)) return who
    return <PersonAvatar name={who.name} image={who.image} size="md" className={cn('size-full rounded-none', className)} />
}

/** A file's drag with a small card at the pointer, unless its data says otherwise. */
const dragOf = (drag: DragData | undefined): DragData | undefined => (drag === undefined ? undefined : { compact: true, ...drag })

/** One of the hover bar's icon buttons, its name in a tooltip. */
function BarButton({ label, onClick, children }: { label: string; onClick?: () => void; children: ReactNode }) {
    return (
        <IconButton label={label} size="xs" onClick={onClick}>
            {children}
        </IconButton>
    )
}

export interface ChatMessageProps {
    author: string
    /** The author's picture as a node. Without it, the initials show on the author's color. */
    avatar?: ReactNode
    /** The address of the author's picture. The picture replaces the initials after it loads. */
    image?: string
    /** The time as the conversation shows it: `09:42`. */
    time: string
    /** The full date and time, on hover. */
    timeTitle?: string
    continued?: boolean
    edited?: boolean
    /** When the message last changed, in the app's own words: `today at 09:44`. It marks the message as edited. */
    editedAt?: string
    /** Shows the message as the target of a link or a search. */
    highlighted?: boolean
    /**
     * Scrolls the message to the center of its list each time this becomes true, and highlights the message
     * while it is true. Use it for the target of a pin, a search or a link.
     */
    reveal?: boolean
    /** Makes the author's picture and name a button, such as one that opens the author's profile. */
    onAuthor?: () => void
    /** Edits the message in place. The body becomes a field with the text, and with Cancel and Save. */
    editing?: ChatMessageEdit
    /** Opens a picture full screen (`ImageLightbox`) on a press. The user can move between the message's pictures. */
    lightbox?: boolean
    /** Keeps the hover look, for example while a picker that it opened is visible. */
    active?: boolean
    files?: readonly ChatFile[]
    /**
     * The data of a file or a picture that the user drags to a target elsewhere on the page, such as another
     * conversation. A file without data, a recording and a video do not drag.
     */
    fileDrag?: (file: ChatFile) => DragData | undefined
    reactions?: readonly ChatReaction[]
    onReact?: (id: string) => void
    /**
     * Adds the add-reaction button after the reactions and in the hover bar. Each button opens the reaction
     * bar (quick reactions and the full list). Called with the chosen emoji. `toggleReaction` from
     * `ReactionBar` applies it to the reactions.
     */
    onReaction?: (emoji: string, name: string) => void
    /** The options of the reaction bar: its quick reactions, words and full list. */
    reactionBar?: Omit<ReactionBarProps, 'onReact' | 'selected' | 'framed' | 'className'>
    /**
     * Adds the add-reaction button after the reactions and in the hover bar, and the app itself handles the
     * press. To open the reaction bar, use `onReaction` instead.
     */
    onAddReaction?: () => void
    thread?: ChatThread
    onOpenThread?: () => void
    /** Adds reply in thread to the hover bar. */
    onReply?: () => void
    /** The items of the dropdown menu behind the more button in the hover bar. */
    menu?: ReactNode
    /** More buttons for the hover bar, before its more button. */
    actions?: ReactNode
    children: ReactNode
    className?: string
    words?: Partial<ChatMessageWords>
}

/**
 * One message in a team chat. The author's square picture is at the side, the name and time are on one line,
 * and the body is directly below. A message soon after the same author's last one is `continued`. It has no
 * picture and no name, and its time shows in the gutter on hover. Thus each message of a sequence stays a
 * separate one.
 *
 * Below the body are:
 *
 * - the files, where a recording and a video play in place
 * - the reactions, where a press adds or removes the user's own, and the button at the end adds a new one
 * - the thread line, which opens the replies
 *
 * With `fileDrag`, the user can drag a file or a picture to a target elsewhere on the page. From the
 * keyboard, the user drags it by its grip, which shows on hover or focus. Links in the body have a link icon,
 * and an edited message says so after its last line. On hover, the actions float at the top right: react,
 * reply in thread and a menu. Each one needs its handler or items.
 *
 * `onAuthor` makes the picture and the name a button, such as one to the author's profile. `reveal` scrolls
 * the message to the middle of its list and marks it, for the target of a pin or a search. With `lightbox`, a
 * picture opens full screen (`ImageLightbox`), and the user can move between the message's pictures. The
 * body's `Markdown` draws the mentions, if it gets `mentions`.
 *
 * `editing` edits the message in place. The body becomes a field with its text, and the hover bar does not
 * show. Escape or Cancel stops the edit, and Enter or Save keeps it.
 */
export const ChatMessage = memo(function ChatMessage({
    author,
    avatar,
    image,
    time,
    timeTitle,
    continued = false,
    edited = false,
    editedAt,
    highlighted = false,
    reveal = false,
    onAuthor,
    editing,
    lightbox = false,
    active = false,
    files,
    fileDrag,
    reactions,
    onReact,
    onReaction,
    reactionBar,
    onAddReaction,
    thread,
    onOpenThread,
    onReply,
    menu,
    actions,
    children,
    className,
    words: given,
}: ChatMessageProps) {
    const words = useWords(CHAT_MESSAGE_PART, given)
    const [menuOpen, setMenuOpen] = useState(false)
    const [reacting, setReacting] = useState(false)
    const lit = active || menuOpen || reacting
    const isEdited = edited || editedAt !== undefined
    const canReact = onReaction !== undefined || onAddReaction !== undefined
    const hasBar = editing === undefined && (canReact || onReply !== undefined || menu !== undefined || actions !== undefined)
    const self = useRef<HTMLElement>(null)
    useEffect(() => {
        if (!reveal) return
        const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
        self.current?.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' })
    }, [reveal])
    const pictures = (files ?? []).filter((file) => file.kind === 'image' && file.url !== undefined)
    const face = <ChatFace who={avatar ?? { name: author, image }} className="text-sm font-semibold" />
    return (
        <article
            ref={self}
            data-active={lit || undefined}
            data-revealed={reveal || undefined}
            className={cn(
                'group/chat relative grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-2.5 px-(--density-chat-inset) hover:bg-hover',
                continued ? 'py-(--density-chat-follow)' : 'pt-(--density-chat-gap) pb-(--density-chat-follow)',
                (lit || editing !== undefined) && 'bg-muted/40',
                (highlighted || reveal) && 'bg-warning/10 hover:bg-warning/15',
                className,
            )}
        >
            <div className="flex justify-center">
                {continued ? (
                    <time
                        title={timeTitle}
                        className={cn(
                            'pt-0.5 text-2xs leading-5 whitespace-nowrap text-muted-foreground tabular-nums opacity-0 group-focus-within/chat:opacity-100 group-hover/chat:opacity-100',
                            lit && 'opacity-100',
                        )}
                    >
                        {time}
                    </time>
                ) : onAuthor !== undefined ? (
                    // The name after it is the same button for the keyboard and a screen reader.
                    <button
                        type="button"
                        tabIndex={-1}
                        aria-hidden
                        onClick={onAuthor}
                        className="mt-1 flex size-9 cursor-pointer items-center justify-center overflow-hidden rounded-lg bg-muted text-sm font-semibold outline-none hover:opacity-85"
                    >
                        {face}
                    </button>
                ) : (
                    <span className="mt-1 flex size-9 items-center justify-center overflow-hidden rounded-lg bg-muted text-sm font-semibold">
                        {face}
                    </span>
                )}
            </div>
            <div className="flex min-w-0 flex-col">
                {!continued && (
                    <header className="flex min-w-0 items-baseline gap-2">
                        {onAuthor === undefined ? (
                            <span className="truncate text-sm font-semibold">{author}</span>
                        ) : (
                            <button
                                type="button"
                                onClick={onAuthor}
                                className="min-w-0 cursor-pointer truncate rounded-mini text-sm font-semibold outline-none hover:underline focus-visible:ring-focus focus-visible:ring-ring/50"
                            >
                                {author}
                            </button>
                        )}
                        <time title={timeTitle} className="shrink-0 text-xs text-muted-foreground tabular-nums">
                            {time}
                        </time>
                    </header>
                )}
                {editing !== undefined ? (
                    <EditInPlace edit={editing} words={words} />
                ) : (
                    <div className={cn(BODY, isEdited && INLINE_END)} style={{ '--chat-link-icon': LINK_ICON } as CSSProperties}>
                        {children}
                        {isEdited && (
                            <span
                                title={editedAt === undefined ? undefined : words.editedAt(editedAt)}
                                className="ml-1 text-xs text-muted-foreground"
                            >
                                {words.edited}
                            </span>
                        )}
                    </div>
                )}
                {files !== undefined && files.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-2">
                        {files.map((file) =>
                            file.kind === 'audio' && file.url !== undefined ? (
                                <AudioPlayer
                                    key={file.id}
                                    src={file.url}
                                    waveform={file.waveform}
                                    duration={file.duration}
                                    label={file.name}
                                    words={words.player}
                                    variant="card"
                                    className="w-[min(100%,20rem)]"
                                />
                            ) : file.kind === 'video' && file.url !== undefined ? (
                                <VideoPlayer
                                    key={file.id}
                                    src={file.url}
                                    title={file.name}
                                    preload="metadata"
                                    words={words.player}
                                    className="w-[min(100%,24rem)]"
                                />
                            ) : (
                                <DragSource key={file.id} drag={dragOf(fileDrag?.(file))}>
                                    {(source) =>
                                        file.kind === 'image' && file.url !== undefined ? (
                                            <span
                                                ref={source.ref}
                                                {...source.press}
                                                // The picture moves by the drag source only, never by the browser's own image drag.
                                                onDragStart={(event) => event.preventDefault()}
                                                className={cn(DRAG_GROUP, 'relative block', source.dragging && 'opacity-40')}
                                            >
                                                {lightbox ? (
                                                    <ImageLightbox
                                                        src={file.url}
                                                        alt={file.name}
                                                        images={pictures.map((one) => ({ src: one.url ?? '', alt: one.name }))}
                                                        index={pictures.indexOf(file)}
                                                        words={words.lightbox}
                                                        className={PICTURE}
                                                    />
                                                ) : (
                                                    <img src={file.url} alt={file.name} draggable={false} className={PICTURE} />
                                                )}
                                                <DragSourceGrip
                                                    source={source}
                                                    size="xs"
                                                    variant="secondary"
                                                    label={words.dragFile(file.name)}
                                                    className={cn('absolute top-1.5 right-1.5 shadow-surface', GRIP_ON_HOVER)}
                                                />
                                            </span>
                                        ) : (
                                            <div
                                                ref={source.ref}
                                                {...source.press}
                                                className={cn(
                                                    DRAG_GROUP,
                                                    'flex w-[min(100%,18rem)] items-center gap-3 rounded-surface border border-border bg-card px-3 py-2',
                                                    source.dragging && 'opacity-40',
                                                )}
                                            >
                                                <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/15 text-primary-ink">
                                                    <FileText className="size-4.5" aria-hidden />
                                                </span>
                                                <span className="min-w-0 flex-1">
                                                    <span className="block truncate text-sm font-medium">{file.name}</span>
                                                    {file.detail !== undefined && (
                                                        <span className="block text-xs text-muted-foreground">{file.detail}</span>
                                                    )}
                                                </span>
                                                <DragSourceGrip
                                                    source={source}
                                                    size="xs"
                                                    label={words.dragFile(file.name)}
                                                    className={cn('-mr-1.5', GRIP_ON_HOVER)}
                                                />
                                            </div>
                                        )
                                    }
                                </DragSource>
                            ),
                        )}
                    </div>
                )}
                {reactions !== undefined && reactions.length > 0 && (
                    <ReactionChips
                        reactions={reactions}
                        onReact={onReact}
                        onReaction={onReaction}
                        onAddReaction={onAddReaction}
                        bar={reactionBar}
                        words={{ react: words.react }}
                        className="mt-1.5"
                    />
                )}
                {thread !== undefined && (
                    <button
                        type="button"
                        onClick={onOpenThread}
                        className="group/thread mt-1 -ml-1 flex w-fit max-w-full items-center gap-2 rounded-md border border-transparent py-0.5 pr-1 pl-1 text-xs outline-none hover:border-border hover:bg-background focus-visible:ring-focus focus-visible:ring-ring/50 sm:w-full sm:max-w-md"
                    >
                        <span className="flex shrink-0 gap-0.5">
                            {thread.people.slice(0, 3).map((person, index) => (
                                <span
                                    key={index}
                                    className="flex size-5 items-center justify-center overflow-hidden rounded-md bg-muted text-2xs font-semibold"
                                >
                                    <ChatFace who={person} className="text-2xs font-semibold" />
                                </span>
                            ))}
                        </span>
                        <span className="shrink-0 font-semibold text-primary-ink group-hover/thread:underline">
                            {words.replies(thread.count)}
                        </span>
                        <span className="min-w-0 truncate text-muted-foreground group-hover/thread:hidden group-focus-visible/thread:hidden">
                            {words.lastReply(thread.last)}
                        </span>
                        <span className="hidden min-w-0 truncate text-muted-foreground group-hover/thread:inline group-focus-visible/thread:inline">
                            {words.viewThread}
                        </span>
                        <ChevronRight
                            className="ml-auto hidden size-3.5 shrink-0 text-muted-foreground group-hover/thread:block group-focus-visible/thread:block"
                            aria-hidden
                        />
                    </button>
                )}
            </div>
            {hasBar && (
                <div
                    className={cn(
                        'absolute -top-3.5 right-(--density-chat-inset) z-20 hidden items-center gap-px rounded-surface border border-border bg-popover p-0.5 text-muted-foreground shadow-pop group-focus-within/chat:flex group-hover/chat:flex [&_button]:size-6',
                        lit && 'flex',
                    )}
                >
                    {onReaction !== undefined ? (
                        <ReactionPopover
                            {...reactionBar}
                            open={reacting}
                            onOpenChange={setReacting}
                            selected={reactions === undefined ? [] : mineOf(reactions)}
                            onReact={onReaction}
                            side="top"
                            align="end"
                            trigger={
                                <IconButton label={words.react} size="xs">
                                    <SmilePlus className="size-4" aria-hidden />
                                </IconButton>
                            }
                        />
                    ) : (
                        onAddReaction !== undefined && (
                            <BarButton label={words.react} onClick={onAddReaction}>
                                <SmilePlus className="size-4" aria-hidden />
                            </BarButton>
                        )
                    )}
                    {onReply !== undefined && (
                        <BarButton label={words.reply} onClick={onReply}>
                            <MessageSquareText className="size-4" aria-hidden />
                        </BarButton>
                    )}
                    {actions}
                    {menu !== undefined && (
                        <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
                            <Tooltip>
                                <TooltipTrigger
                                    render={
                                        <DropdownMenuTrigger render={<Button variant="ghost" size="xs" square aria-label={words.more} />} />
                                    }
                                >
                                    <Ellipsis className="size-4" aria-hidden />
                                </TooltipTrigger>
                                <TooltipContent>{words.more}</TooltipContent>
                            </Tooltip>
                            <DropdownMenuContent align="end" className="w-48">
                                {menu}
                            </DropdownMenuContent>
                        </DropdownMenu>
                    )}
                </div>
            )}
        </article>
    )
})

export interface ChatDayDividerProps {
    children: ReactNode
    sticky?: boolean
}

/**
 * The date between the messages of a day and those of the day before. It is a pill on a rule, on an opaque
 * strip across the width of the list. In a `ChatDay`, the strip is sticky. The current day then stays at the
 * top of the list, with no message visible behind it, and leaves with its last message. A `sticky` divider
 * outside a `ChatDay` stays until the end of the list, below the later ones.
 */
export function ChatDayDivider({ children, sticky = false }: ChatDayDividerProps) {
    return (
        <div
            role="separator"
            className={cn(
                'pointer-events-none relative z-10 mt-1 flex h-10 items-center justify-center bg-background',
                sticky && 'sticky top-0',
            )}
        >
            <span aria-hidden className="absolute inset-x-(--density-chat-inset) top-1/2 h-px bg-border" />
            <span className="relative flex h-6 items-center rounded-control border border-border bg-background px-3 text-xs font-semibold whitespace-nowrap shadow-surface">
                {children}
            </span>
        </div>
    )
}

export interface ChatDayProps {
    label: ReactNode
    children: ReactNode
    className?: string
}

/** One day of a conversation: its date divider, then its messages. The date stays in view while the day scrolls. */
export function ChatDay({ label, children, className }: ChatDayProps) {
    return (
        <section className={cn('relative', className)}>
            <ChatDayDivider sticky>{label}</ChatDayDivider>
            {children}
        </section>
    )
}

/** The words of the rule at the start of the unread messages. The prop `label` replaces them. */
export interface ChatNewDividerWords {
    label: string
}

export interface ChatNewDividerProps {
    label?: string
}

/** The start of the unread messages: a rule in the critical color, with the word at its end. */
export function ChatNewDivider({ label: givenLabel }: ChatNewDividerProps) {
    const words = useWords(CHAT_NEW_DIVIDER_PART)
    const label = givenLabel ?? words.label
    return (
        <div role="separator" aria-label={label} className="relative flex h-4 items-center justify-end px-(--density-chat-inset)">
            <span className="absolute inset-x-(--density-chat-inset) top-1/2 h-px bg-critical/70" aria-hidden />
            <span className="relative bg-background pl-1.5 text-2xs font-semibold text-critical-ink">{label}</span>
        </div>
    )
}

export interface ChatTypingProps {
    children: ReactNode
}

/** The people who write now, below the conversation. */
export function ChatTyping({ children }: ChatTypingProps) {
    return (
        <p aria-live="polite" className="flex h-5 items-center gap-1.5 px-(--density-chat-inset) text-xs text-muted-foreground">
            <span className="flex gap-0.5" aria-hidden>
                {[0, 1, 2].map((dot) => (
                    <span key={dot} className="size-1 rounded-full bg-muted-foreground" />
                ))}
            </span>
            {children}
        </p>
    )
}

'use client'

import { MoreHorizontal, Pin, SmilePlus, ThumbsDown, ThumbsUp } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import { composing } from '../lib/keys'
import type { KindColor } from '../lib/kind'
import { useWords } from '../lib/words'
import { IconButton } from './IconButton'
import { PersonAvatar } from './PersonAvatar'
import { ReactionChips, ReactionPopover, type ChatReaction, type ReactionBarProps } from './ReactionBar'
import { mineOf } from './ReactionBar.shared'
import { Button } from './ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from './ui/dropdown-menu'
import { Textarea } from './ui/textarea'
import { COMMENT_COMPOSER_PART, COMMENT_THREAD_PART } from './CommentThread.shared'

export {
    COMMENT_COMPOSER_PART,
    COMMENT_COMPOSER_WORDS,
    COMMENT_THREAD_MESSAGES,
    COMMENT_THREAD_PART,
    COMMENT_THREAD_WORDS,
} from './CommentThread.shared'

/** One comment below a post or a video, and its replies, at any depth. */
export interface ThreadComment {
    id: string
    author: string
    /** The author's picture. It replaces the initials after it loads. */
    image?: string
    color?: KindColor
    /** The time of the comment in the app's own words (`3 weeks ago`), or a `RelativeTime`, which keeps the words current. */
    time: ReactNode
    /** The full date and time, on hover. */
    timeTitle?: string
    body: ReactNode
    /** The number of likes, as the app writes it: `1.2k`. */
    likes?: number | string
    liked?: boolean
    disliked?: boolean
    /** The owner of the thread pinned the comment to the top. A line above the comment says so. */
    pinned?: boolean
    /** The author is the owner of the post or the video. A mark beside the name says so. */
    creator?: boolean
    edited?: boolean
    /** The reactions to the comment, below it with their counts, with `onReaction`. */
    reactions?: readonly ChatReaction[]
    replies?: readonly ThreadComment[]
}

export interface CommentThreadWords {
    like: string
    dislike: string
    /** The name of the react button, with `onReaction`. */
    react: string
    reply: string
    /** The name of the more button, which opens the menu. */
    actions: string
    /** The mark beside the name of the owner of the post or the video. */
    creator: string
    pinned: (by: string | undefined) => string
    edited: string
    replies: (count: number) => string
    hideReplies: string
}

export interface CommentComposerWords {
    placeholder: string
    submit: string
    cancel: string
}

export interface CommentComposerProps {
    /** The person who writes. Their picture shows. */
    author: string
    image?: string
    color?: KindColor
    /** `sm` for the field of a reply, below the comment that it answers. */
    size?: 'sm' | 'md'
    autoFocus?: boolean
    onSubmit?: (text: string) => void
    onCancel?: () => void
    className?: string
    words?: Partial<CommentComposerWords>
}

/**
 * A field to write a comment in, beside the writer's picture. It grows with the text. The Cancel and
 * Comment buttons show when there is text. With `onCancel`, they always show, as in the field of a
 * reply.
 *
 * Comment gives the text to `onSubmit` and clears the field. Cancel clears the field and calls
 * `onCancel`. Enter with Ctrl or Command also sends the comment.
 */
export function CommentComposer({
    author,
    image,
    color,
    size = 'md',
    autoFocus = false,
    onSubmit,
    onCancel,
    className,
    words: given,
}: CommentComposerProps) {
    const words = useWords(COMMENT_COMPOSER_PART, given)
    const [draft, setDraft] = useState('')
    const submit = () => {
        if (draft.trim() === '') return
        onSubmit?.(draft)
        setDraft('')
    }
    const cancel = () => {
        setDraft('')
        onCancel?.()
    }
    return (
        <div data-slot="comment-composer" className={cn('flex min-w-0 items-start gap-3', className)}>
            <PersonAvatar name={author} image={image} color={color} size={size === 'sm' ? 'sm' : 'md'} />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
                <Textarea
                    value={draft}
                    rows={1}
                    autoFocus={autoFocus}
                    onChange={(event) => setDraft(event.target.value)}
                    onKeyDown={(event) => {
                        if (composing(event)) return
                        if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
                            event.preventDefault()
                            submit()
                        }
                        if (event.key === 'Escape' && onCancel !== undefined) cancel()
                    }}
                    placeholder={words.placeholder}
                    aria-label={words.placeholder}
                    className="min-h-(--density-control) resize-none max-md:min-h-finger"
                />
                {(draft !== '' || onCancel !== undefined) && (
                    <div className="flex flex-wrap items-center justify-end gap-2">
                        <Button variant="ghost" size="sm" onClick={cancel}>
                            {words.cancel}
                        </Button>
                        <Button size="sm" disabled={draft.trim() === ''} onClick={submit}>
                            {words.submit}
                        </Button>
                    </div>
                )}
            </div>
        </div>
    )
}

interface ItemProps {
    /** Who replies, for the field a reply opens; with `onReply`. */
    viewer?: { name: string; image?: string; color?: KindColor }
    pinnedBy?: string
    onLike?: (comment: ThreadComment) => void
    onDislike?: (comment: ThreadComment) => void
    onReply?: (comment: ThreadComment, text: string) => void
    /**
     * Offers reactions: a react button that opens the reaction bar, and each reaction a press on
     * gives or takes back; called with the emoji (or a reaction's id) and its name.
     * `toggleReaction` from `ReactionBar` applies it to the comment's reactions.
     */
    onReaction?: (comment: ThreadComment, emoji: string, name: string) => void
    /** The reaction bar's options: its quick reactions, words and full list. */
    reactionBar?: Omit<ReactionBarProps, 'onReact' | 'selected' | 'framed' | 'className'>
    menu?: (comment: ThreadComment) => ReactNode
    openReplies?: readonly string[]
    words?: Partial<CommentThreadWords>
    composerWords?: Partial<CommentComposerWords>
}

export type CommentItemProps = ItemProps & { comment: ThreadComment; depth?: number }

/**
 * One comment of a thread. It shows the author's picture and name with a creator mark, the time and
 * the text. It also has the like, dislike and reply buttons, and a menu at the right. A pinned
 * comment says so above the name.
 *
 * The replies fold below the comment behind a count. Each has the same layout with a smaller
 * picture, at any depth. With `onReply`, Reply opens a field below the comment.
 */
export function CommentItem({
    comment,
    depth = 0,
    viewer,
    pinnedBy,
    onLike,
    onDislike,
    onReply,
    onReaction,
    reactionBar,
    menu,
    openReplies,
    words: given,
    composerWords,
}: CommentItemProps) {
    const words = useWords(COMMENT_THREAD_PART, given)
    const [open, setOpen] = useState(openReplies?.includes(comment.id) ?? false)
    const [replying, setReplying] = useState(false)
    const replies = comment.replies ?? []
    const reactions = comment.reactions ?? []
    const items = menu?.(comment)
    const reply = depth > 0
    return (
        <li data-slot="comment" className="flex min-w-0 items-start gap-3">
            <PersonAvatar name={comment.author} image={comment.image} color={comment.color} size={reply ? 'sm' : 'md'} />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                {comment.pinned === true && (
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Pin className="size-3" aria-hidden />
                        {words.pinned(pinnedBy)}
                    </span>
                )}
                <p className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 text-xs">
                    <span className="truncate font-medium">{comment.author}</span>
                    {comment.creator === true && <span className="rounded-mini bg-muted px-1 text-muted-foreground">{words.creator}</span>}
                    {typeof comment.time === 'string' ? (
                        <time title={comment.timeTitle} className="text-muted-foreground">
                            {comment.time}
                        </time>
                    ) : (
                        <span className="text-muted-foreground">{comment.time}</span>
                    )}
                    {comment.edited === true && <span className="text-muted-foreground">{words.edited}</span>}
                </p>
                <div className="text-sm leading-relaxed wrap-break-word">{comment.body}</div>
                {onReaction !== undefined && reactions.length > 0 && (
                    <ReactionChips
                        reactions={reactions}
                        onReact={(id) => onReaction(comment, id, reactions.find((reaction) => reaction.id === id)?.label ?? id)}
                        className="mt-1"
                    />
                )}
                <div className="-ml-2 flex items-center gap-0.5 text-xs text-muted-foreground">
                    <Button
                        variant="ghost"
                        size="xs"
                        aria-label={comment.likes === undefined ? words.like : `${words.like}: ${String(comment.likes)}`}
                        aria-pressed={comment.liked === true}
                        className={cn(comment.liked === true && 'text-primary-ink')}
                        onClick={() => onLike?.(comment)}
                    >
                        <ThumbsUp className={cn(comment.liked === true && 'fill-current')} aria-hidden />
                        {comment.likes}
                    </Button>
                    <IconButton label={words.dislike} size="xs" pressed={comment.disliked === true} onClick={() => onDislike?.(comment)}>
                        <ThumbsDown aria-hidden />
                    </IconButton>
                    {onReaction !== undefined && (
                        <ReactionPopover
                            {...reactionBar}
                            selected={mineOf(reactions)}
                            onReact={(emoji, name) => onReaction(comment, emoji, name)}
                            side="top"
                            align="start"
                            trigger={
                                <IconButton label={words.react} size="xs">
                                    <SmilePlus aria-hidden />
                                </IconButton>
                            }
                        />
                    )}
                    {onReply !== undefined && (
                        <Button variant="ghost" size="xs" onClick={() => setReplying(true)}>
                            {words.reply}
                        </Button>
                    )}
                </div>
                {replying && onReply !== undefined && (
                    <CommentComposer
                        author={viewer?.name ?? ''}
                        image={viewer?.image}
                        color={viewer?.color}
                        size="sm"
                        autoFocus
                        className="mt-1"
                        onSubmit={(text) => {
                            onReply(comment, text)
                            setReplying(false)
                            setOpen(true)
                        }}
                        onCancel={() => setReplying(false)}
                        words={{ placeholder: words.reply, submit: words.reply, ...composerWords }}
                    />
                )}
                {replies.length > 0 && (
                    <>
                        <Button
                            variant="ghost"
                            size="xs"
                            className="-ml-2 self-start text-primary-ink"
                            aria-expanded={open}
                            onClick={() => setOpen(!open)}
                        >
                            {open ? words.hideReplies : words.replies(replies.length)}
                        </Button>
                        {open && (
                            <ul className="mt-2 flex flex-col gap-4">
                                {replies.map((one) => (
                                    <CommentItem
                                        key={one.id}
                                        comment={one}
                                        depth={depth + 1}
                                        viewer={viewer}
                                        pinnedBy={pinnedBy}
                                        onLike={onLike}
                                        onDislike={onDislike}
                                        onReply={onReply}
                                        onReaction={onReaction}
                                        reactionBar={reactionBar}
                                        menu={menu}
                                        openReplies={openReplies}
                                        words={words}
                                        composerWords={composerWords}
                                    />
                                ))}
                            </ul>
                        )}
                    </>
                )}
            </div>
            {items !== undefined && items !== null && (
                <DropdownMenu>
                    <DropdownMenuTrigger
                        render={<Button variant="ghost" size="sm" square aria-label={words.actions} className="text-muted-foreground" />}
                    >
                        <MoreHorizontal aria-hidden />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-40">
                        {items}
                    </DropdownMenuContent>
                </DropdownMenu>
            )}
        </li>
    )
}

export type CommentThreadProps = ItemProps & {
    comments: readonly ThreadComment[]
    className?: string
}

/**
 * The comments below a post or a video, as a list. Each comment has its author, time, likes and
 * menu, and its replies fold below it behind a count. The order is the given one, so put the pinned
 * comment first.
 *
 * The app keeps the likes and the replies:
 *
 * - `onLike` and `onDislike` get a press, and the app gives back the comment with `liked` or
 *   `disliked` set.
 * - `onReply` (with the `viewer` who writes) opens a field below a comment and gets the text.
 * - `onReaction` adds a react button that opens the reaction bar. The `reactions` of each comment
 *   show with their counts, and a press adds or removes the user's own.
 *
 * `menu` gives the menu items of a comment, or nothing for no menu. `openReplies` names the comments
 * whose replies are open at the start. Put a `CommentComposer` above the thread for a new comment,
 * and a count with a sort in a `Toolbar` above that.
 */
export function CommentThread({
    comments,
    viewer,
    pinnedBy,
    onLike,
    onDislike,
    onReply,
    onReaction,
    reactionBar,
    menu,
    openReplies,
    className,
    words: given,
    composerWords,
}: CommentThreadProps) {
    return (
        <ul data-slot="comment-thread" className={cn('flex min-w-0 flex-col gap-6', className)}>
            {comments.map((comment) => (
                <CommentItem
                    key={comment.id}
                    comment={comment}
                    viewer={viewer}
                    pinnedBy={pinnedBy}
                    onLike={onLike}
                    onDislike={onDislike}
                    onReply={onReply}
                    onReaction={onReaction}
                    reactionBar={reactionBar}
                    menu={menu}
                    openReplies={openReplies}
                    words={given}
                    composerWords={composerWords}
                />
            ))}
        </ul>
    )
}

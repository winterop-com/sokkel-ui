'use client'

import { Ellipsis, ThumbsDown, ThumbsUp } from 'lucide-react'
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { Button } from '@winterop-com/sokkel-ui/primitives/button'
import { ButtonGroup } from '@winterop-com/sokkel-ui/primitives/button-group'
import {
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@winterop-com/sokkel-ui/primitives/dropdown-menu'
import { fitCount } from '@winterop-com/sokkel-ui/TagChips.shared'
import { useWords } from '@winterop-com/sokkel-ui/lib/words'
import { MEDIA_ACTIONS_PART } from './MediaActions.shared'

export { MEDIA_ACTIONS_MESSAGES, MEDIA_ACTIONS_PART, MEDIA_ACTIONS_WORDS } from './MediaActions.shared'

/** The viewer's rating of the current media: liked, disliked, or neither. */
export type MediaRating = 'like' | 'dislike' | null

/** One action on the current media, such as Share or Save. It moves into More when the row has no room for it. */
export interface MediaAction {
    id: string
    /** The label of the action, in the row and in More. */
    label: string
    icon?: ReactNode
    onSelect?: () => void
    disabled?: boolean
    /**
     * On or off, for an action that toggles, such as Saved. When it is on, it shows as pressed in the row,
     * and with a check in More.
     */
    pressed?: boolean
    /** The content in the row in place of the plain button, such as a `DownloadButton`. */
    render?: ReactNode
    /** The content in More in place of the plain entry. The plain entry calls `onSelect`. */
    menu?: ReactNode
}

/** The words of the actions, each with an English default. */
export interface MediaActionsWords {
    like: string
    dislike: string
    more: string
    /** The text of the like count on the like button: `4.1K`. */
    count: (count: number) => string
}

/** The gap between the buttons, in pixels: `gap-2` below. */
const GAP = 8

export interface MediaActionsProps {
    rating?: MediaRating
    /** The number of likes. It shows as a short number on the like button. */
    likes?: number
    /**
     * Called on a press of like or dislike with the new rating. The rating is null when the user presses the
     * current rating again. The two buttons show only with this handler.
     */
    onRatingChange?: (rating: MediaRating) => void
    /**
     * The actions after the like and dislike buttons, in order. The actions for which there is no room move
     * into More, starting with the last.
     */
    actions?: readonly MediaAction[]
    /** Entries that are always in More, such as Report or the stats. They come after the actions that moved there. */
    menu?: ReactNode
    /** Opens More on the first render, for a static view of it. */
    defaultMoreOpen?: boolean
    words?: Partial<MediaActionsWords>
    className?: string
}

/** An action as the row draws it: the app's own node, or an outlined button with its icon and label. */
function Inline({ action }: { action: MediaAction }) {
    if (action.render !== undefined) return action.render
    return (
        <Button
            variant="outline"
            size="sm"
            disabled={action.disabled}
            aria-pressed={action.pressed}
            onClick={action.onSelect}
            className={cn(action.pressed === true && 'bg-muted text-foreground')}
        >
            {action.icon}
            {action.label}
        </Button>
    )
}

/** An action as More lists it: the app's own entry, a checked entry for a toggle, or a plain one. */
function Entry({ action }: { action: MediaAction }) {
    if (action.menu !== undefined) return action.menu
    if (action.pressed !== undefined) {
        return (
            <DropdownMenuCheckboxItem checked={action.pressed} disabled={action.disabled} onCheckedChange={() => action.onSelect?.()}>
                {action.icon}
                {action.label}
            </DropdownMenuCheckboxItem>
        )
    }
    return (
        <DropdownMenuItem disabled={action.disabled} onClick={action.onSelect}>
            {action.icon}
            {action.label}
        </DropdownMenuItem>
    )
}

/** The More button, drawn by the menu's trigger and by the ruler alike. */
function moreButton(label: string) {
    return <Button variant="outline" size="sm" square aria-label={label} title={label} />
}

/**
 * The viewer's actions on a video or an episode, in one row below it. First are like and dislike in one
 * group, with the like count on the first. Then come the app's actions (Share, Save, Download) as outlined
 * buttons, and More.
 *
 * The row measures its own width. The actions for which there is no room move into More, starting with the
 * last, and come back when the row gets wider. In More, an action is a plain entry, an entry with a check for
 * a toggle, or the action's own `menu`. `menu` contains entries that are always in More.
 *
 * Beside the channel in a `ChannelRow`, the actions are at the end of the line. On their own line, they start
 * at the left.
 */
export function MediaActions({
    rating = null,
    likes,
    onRatingChange,
    actions = [],
    menu,
    defaultMoreOpen = false,
    words: given,
    className,
}: MediaActionsProps) {
    const words = useWords(MEDIA_ACTIONS_PART, given)
    const root = useRef<HTMLDivElement>(null)
    const pair = useRef<HTMLDivElement>(null)
    const ruler = useRef<HTMLDivElement>(null)
    const [fit, setFit] = useState(actions.length)
    const always = menu !== undefined && menu !== null && menu !== false
    useLayoutEffect(() => {
        const box = root.current
        const measure = ruler.current
        if (box === null || measure === null) return
        const update = () => {
            const boxes = [...measure.children] as HTMLElement[]
            const more = boxes.pop()?.offsetWidth ?? 0
            const widths = boxes.map((one) => one.offsetWidth)
            const fixed = pair.current === null ? 0 : pair.current.offsetWidth + GAP
            // More stands at the end whenever it holds entries of its own, so its room is kept.
            const room = box.clientWidth - fixed - (always ? more + GAP : 0)
            setFit(fitCount(widths, room, GAP, always ? 0 : more))
        }
        update()
        if (typeof ResizeObserver === 'undefined') return
        const observer = new ResizeObserver(update)
        observer.observe(box)
        observer.observe(measure)
        return () => observer.disconnect()
    }, [actions.length, always])
    const inline = actions.slice(0, fit)
    const folded = actions.slice(fit)
    const liked = rating === 'like'
    const disliked = rating === 'dislike'
    return (
        <div
            ref={root}
            data-slot="media-actions"
            className={cn('relative flex min-w-0 flex-1 items-center gap-2 @2xl/channel:justify-end', className)}
        >
            {/* Every action and More at their own widths, out of sight, so what fits is known before it is drawn. */}
            <div
                ref={ruler}
                aria-hidden
                inert
                className="pointer-events-none invisible absolute top-0 left-0 flex h-0 w-max items-center gap-2 overflow-hidden"
            >
                {actions.map((action) => (
                    <div key={action.id} className="flex shrink-0 items-center">
                        <Inline action={action} />
                    </div>
                ))}
                <div className="flex shrink-0 items-center">{moreButton(words.more)}</div>
            </div>
            {onRatingChange !== undefined && (
                <ButtonGroup ref={pair} className="shrink-0">
                    <Button
                        variant="outline"
                        size="sm"
                        aria-pressed={liked}
                        aria-label={likes === undefined ? words.like : `${words.like}: ${words.count(likes)}`}
                        title={words.like}
                        onClick={() => onRatingChange(liked ? null : 'like')}
                    >
                        <ThumbsUp className={cn(liked && 'fill-current')} aria-hidden />
                        {likes !== undefined && <span className="tabular-nums">{words.count(likes)}</span>}
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        square
                        aria-pressed={disliked}
                        aria-label={words.dislike}
                        title={words.dislike}
                        onClick={() => onRatingChange(disliked ? null : 'dislike')}
                    >
                        <ThumbsDown className={cn(disliked && 'fill-current')} aria-hidden />
                    </Button>
                </ButtonGroup>
            )}
            {inline.map((action) => (
                <div key={action.id} className="flex shrink-0 items-center">
                    <Inline action={action} />
                </div>
            ))}
            {(folded.length > 0 || always) && (
                <DropdownMenu defaultOpen={defaultMoreOpen}>
                    <DropdownMenuTrigger render={moreButton(words.more)}>
                        <Ellipsis aria-hidden />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-auto min-w-48">
                        {folded.map((action) => (
                            <Entry key={action.id} action={action} />
                        ))}
                        {folded.length > 0 && always && <DropdownMenuSeparator />}
                        {menu}
                    </DropdownMenuContent>
                </DropdownMenu>
            )}
        </div>
    )
}

'use client'

import { CalendarDays, ListChecks, MessageSquare, MoreHorizontal } from 'lucide-react'
import type { ReactNode } from 'react'

import { useClamped } from '../../hooks/use-clamped'
import { cn } from '../../lib/cn'
import { KIND_WASH, kindOf, type KindColor } from '../../lib/kind'
import { TITLE_LINES, type TitleLines } from '../../lib/title-lines'
import { useWords } from '../../lib/words'
import { DueText } from '../DueText'
import { PersonAvatar } from '../PersonAvatar'
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '../ui/dropdown-menu'
import { BoardGrip, BoardItem } from './Board'
import { BOARD_CARD_PART } from './BoardCard.shared'

export { BOARD_CARD_MESSAGES, BOARD_CARD_PART, BOARD_CARD_WORDS } from './BoardCard.shared'

/** A label on a card: its name and its color. By default, the name sets the color. */
export interface BoardLabelSpec {
    name: string
    color?: KindColor
}

export type BoardLabelProps = BoardLabelSpec & { className?: string }

/** A label as a small chip in its color. */
export function BoardLabel({ name, color, className }: BoardLabelProps) {
    return (
        <span
            className={cn(
                'inline-flex items-center rounded-chip px-1.5 py-px text-badge whitespace-nowrap',
                KIND_WASH[color ?? kindOf(name)],
                className,
            )}
        >
            {name}
        </span>
    )
}

export interface BoardCardWords {
    menu: string
    /** Writes a due date. */
    due: (date: Date) => string
    /** The tooltip of the due date, which also says whether the date is past. */
    dueTitle: (date: Date, overdue: boolean) => string
    comments: (count: number) => string
    checklist: (done: number, total: number) => string
    assignee: (name: string) => string
    /** The name of the grip, which lets the keyboard pick up the card. */
    move: (card: string) => string
}

export interface BoardCardProps {
    /** The id of the card in a move. */
    id: string
    code?: string
    title: ReactNode
    labels?: readonly BoardLabelSpec[]
    assignee?: { name: string; color?: KindColor; image?: string }
    due?: Date
    /** The current date, for the check of the due date. */
    now?: Date
    /** Marks the item as finished. Its due date is then never overdue. */
    done?: boolean
    comments?: number
    checklist?: { done: number; total: number }
    selected?: boolean
    onSelect?: () => void
    /** The items of the dropdown menu behind the more button in the head. */
    menu?: ReactNode
    /** The maximum number of lines in the title. An ellipsis cuts a longer title. */
    titleLines?: TitleLines
    className?: string
    words?: Partial<BoardCardWords>
}

/**
 * One work item on a board. It shows the code in the code face, the title and the labels. Its foot has the
 * due date, the counts of comments and checklist items, and the assignee. A past due date is in the
 * critical ink, and a due date of today is in the warning ink. `now` sets the current date.
 *
 * The full card is one control that opens the item, and `selected` marks the open one. A `menu`, such as
 * "Move to", is at the right of the head, and a press on it does not open the card. Inside a `Board`, the
 * user can drag the card from any point, or from the keyboard by the grip beside its menu. During the drag
 * the card fades, and a copy of it follows the pointer. A line above a card shows that the dragged card
 * would land before it.
 *
 * The title has a maximum of `titleLines` lines, with three as the default. A cut title shows its full
 * text on hover.
 */
export function BoardCard(props: BoardCardProps) {
    const { id, code, title, selected = false, className } = props
    const label = code ?? (typeof title === 'string' ? title : id)
    const look = cn(CARD, selected && 'border-primary ring-1 ring-primary hover:border-primary', className)
    return (
        <BoardItem
            id={id}
            label={label}
            as="article"
            data-selected={selected || undefined}
            className={look}
            preview={() => (
                <article className={look}>
                    <CardFace {...props} overlay />
                </article>
            )}
        >
            <CardFace {...props} />
        </BoardItem>
    )
}

const CARD =
    'group/card flex shrink-0 cursor-grab [touch-action:manipulation] flex-col gap-2 rounded-surface border border-border-strong bg-card p-3 text-sm text-card-foreground shadow-surface transition-[background-color,border-color,opacity] select-none hover:border-foreground/25 active:cursor-grabbing'

/** What a card shows, on the board and in the copy that follows the pointer (`overlay`), which holds no controls. */
function CardFace({
    id,
    code,
    title,
    labels = [],
    assignee,
    due,
    now = new Date(),
    done = false,
    comments,
    checklist,
    selected = false,
    onSelect,
    menu,
    titleLines = 3,
    words: given,
    overlay = false,
}: BoardCardProps & { overlay?: boolean }) {
    const words = useWords(BOARD_CARD_PART, given)
    const [titleRef, clamped] = useClamped<HTMLHeadingElement>()
    const hasFoot = due !== undefined || comments !== undefined || checklist !== undefined || assignee !== undefined
    const tool = 'md:opacity-0 md:group-hover/card:opacity-100 md:focus-visible:opacity-100'
    return (
        <>
            {onSelect !== undefined && !overlay && (
                <button
                    type="button"
                    aria-pressed={selected}
                    className="absolute inset-0 z-0 cursor-[inherit] rounded-surface outline-none focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid"
                    onClick={onSelect}
                >
                    <span className="sr-only">{code ?? (typeof title === 'string' ? title : id)}</span>
                </button>
            )}
            <div className="pointer-events-none relative flex min-w-0 items-start gap-2">
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                    {code !== undefined && <span className="truncate font-mono text-xs text-muted-foreground">{code}</span>}
                    <h4
                        ref={titleRef}
                        title={clamped && typeof title === 'string' ? title : undefined}
                        className={cn('text-section-title leading-5', TITLE_LINES[titleLines])}
                    >
                        {title}
                    </h4>
                </div>
                {!overlay && (
                    <BoardGrip
                        move={words.move}
                        className={cn('pointer-events-auto relative z-10 -mt-1', menu === undefined && '-mr-1.5', tool)}
                    />
                )}
                {menu !== undefined && !overlay && (
                    <div data-no-drag className="pointer-events-auto relative z-10 -mt-1 -mr-1.5">
                        <DropdownMenu>
                            <DropdownMenuTrigger
                                aria-label={words.menu}
                                title={words.menu}
                                className="flex size-7 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-hover hover:text-foreground focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid data-popup-open:bg-hover md:opacity-0 md:group-hover/card:opacity-100 md:focus-visible:opacity-100 md:data-popup-open:opacity-100"
                            >
                                <MoreHorizontal className="size-4" aria-hidden />
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                                {menu}
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                )}
            </div>
            {labels.length > 0 && (
                <div className="pointer-events-none relative flex flex-wrap gap-1">
                    {labels.map((label) => (
                        <BoardLabel key={label.name} {...label} />
                    ))}
                </div>
            )}
            {hasFoot && (
                <div className="pointer-events-none relative flex items-center gap-3 text-xs text-muted-foreground tabular-nums">
                    {due !== undefined && (
                        <DueText
                            date={due}
                            now={now}
                            done={done}
                            quiet={false}
                            icon={<CalendarDays aria-hidden />}
                            words={{ date: words.due, title: (date, state) => words.dueTitle(date, state === 'overdue') }}
                        />
                    )}
                    {comments !== undefined && comments > 0 && (
                        <span title={words.comments(comments)} className="inline-flex items-center gap-1">
                            <MessageSquare className="size-3.5" aria-hidden />
                            {comments}
                        </span>
                    )}
                    {checklist !== undefined && checklist.total > 0 && (
                        <span
                            title={words.checklist(checklist.done, checklist.total)}
                            className={cn('inline-flex items-center gap-1', checklist.done === checklist.total && 'text-good-ink')}
                        >
                            <ListChecks className="size-3.5" aria-hidden />
                            {checklist.done}/{checklist.total}
                        </span>
                    )}
                    <span className="flex-1" />
                    {assignee !== undefined && (
                        <PersonAvatar
                            name={assignee.name}
                            label={words.assignee(assignee.name)}
                            color={assignee.color}
                            image={assignee.image}
                            size="xs"
                        />
                    )}
                </div>
            )}
        </>
    )
}

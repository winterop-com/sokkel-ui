'use client'

import { useId, type ReactNode } from 'react'

import { cn } from '../../lib/cn'
import { useWords } from '../../lib/words'
import { DragGrip, useDragItem, useDropTarget, type DragHandleProps } from '../DragDrop'
import { DRAG_GROUP, GRIP_ON_HOVER } from '../DragSource.shared'
import { BoardDrop, useBoardColumnDrag, useBoardColumnKind } from './Board'
import { BOARD_COLUMN_PART } from './BoardColumn.shared'

export { BOARD_COLUMN_MESSAGES, BOARD_COLUMN_PART, BOARD_COLUMN_WORDS } from './BoardColumn.shared'

export interface BoardColumnWords {
    /** The tooltip of the count when there is a limit. */
    limit: (count: number, limit: number) => string
    /** The tooltip of the count above its limit, from the number of cards above the limit. */
    over: (past: number, limit: number) => string
    /** The name of the grip, on a board that moves its columns. */
    move: (column: string) => string
}

export interface BoardColumnHeadProps {
    title: ReactNode
    count: number
    /** The maximum number of cards for the column. The count shows a warning above it. */
    limit?: number
    icon?: ReactNode
    actions?: ReactNode
    /** A grip at the end of the head, such as the one that drags a column. */
    grip?: ReactNode
    className?: string
    words?: Partial<BoardColumnWords>
}

/**
 * The head of a column: its title, its number of cards, and its limit if there is one. Above the
 * limit, the count shows a warning. On a board with swimlanes the head is separate, above the
 * lanes. A plain column includes its own head.
 */
export function BoardColumnHead({ title, count, limit, icon, actions, grip, className, words: given }: BoardColumnHeadProps) {
    const words = useWords(BOARD_COLUMN_PART, given)
    const over = limit !== undefined && count > limit
    return (
        <div className={cn('flex h-9 items-center gap-2 px-1.5', grip !== undefined && DRAG_GROUP, className)}>
            {icon}
            <h3 className="truncate text-sm font-medium">{title}</h3>
            <span
                data-over={over || undefined}
                title={limit === undefined ? undefined : over ? words.over(count - limit, limit) : words.limit(count, limit)}
                className={cn(
                    'rounded-chip px-1.5 py-0.5 text-xs tabular-nums',
                    over ? 'bg-warning/15 font-medium text-warning-ink' : 'bg-secondary text-muted-foreground',
                )}
            >
                {limit === undefined ? count : `${count} / ${limit}`}
            </span>
            <div className="flex-1" />
            {actions !== undefined && (
                <div data-no-drag className="flex items-center gap-0.5">
                    {actions}
                </div>
            )}
            {grip}
        </div>
    )
}

export interface BoardColumnProps {
    id: string
    title: ReactNode
    count: number
    limit?: number
    icon?: ReactNode
    actions?: ReactNode
    foot?: ReactNode
    /** The content of the column when it has no cards. */
    empty?: ReactNode
    /**
     * The name of the column for a screen reader and for the grip. The default is the title when
     * that is text, and the id when it is not.
     */
    label?: string
    /**
     * Keeps the cards and the place of the column. No card leaves the column or lands in it. On a
     * board that moves its columns, no column moves across it.
     */
    locked?: boolean
    children?: ReactNode
    className?: string
    words?: Partial<BoardColumnWords>
}

/**
 * One column of a board. It has a head, a list of cards that scrolls separately, and an optional
 * foot such as an "Add item" button. The column is a drop zone with the name `id`.
 *
 * On a board with `onColumnMove`, the user drags the column by its head. From the keyboard, the
 * user drags it by the grip at the end of the head, which shows on hover. A line between the
 * columns shows where the column lands. A `locked` column keeps its cards and its place.
 */
export function BoardColumn({
    id,
    title,
    count,
    limit,
    icon,
    actions,
    foot,
    empty,
    label,
    locked = false,
    children,
    className,
    words: given,
}: BoardColumnProps) {
    const words = useWords(BOARD_COLUMN_PART, given)
    const name = label ?? (typeof title === 'string' ? title : id)
    const kind = useBoardColumnKind()
    const own = useId()
    const drag = useBoardColumnDrag()
    const data = { kind: kind ?? own, label: name, value: { column: id }, compact: true }
    const item = useDragItem({ id: `${kind ?? own}:${id}`, data, disabled: kind === null || locked })
    const target = useDropTarget({ id: `${kind ?? own}:at:${id}`, data, disabled: kind === null })
    const movable = kind !== null && !locked
    const { ref: gripRef, onKeyDown, onPointerDown, onTouchStart, ...attributes } = item.handle
    const handle: DragHandleProps = { ...attributes, ref: gripRef }
    const dragged = drag?.column === id
    return (
        <section
            ref={(element) => {
                item.ref(element)
                target.ref(element)
            }}
            data-board-column={id}
            data-locked={locked || undefined}
            data-dragging={dragged || undefined}
            className={cn(
                'relative flex max-h-full w-(--board-column) shrink-0 flex-col rounded-surface bg-muted/50 dark:bg-muted/30',
                dragged && 'opacity-40',
                className,
            )}
        >
            {drag !== null && drag.at === id && (
                <span
                    aria-hidden
                    className={cn(
                        'pointer-events-none absolute inset-y-0 w-0.5 rounded-full bg-primary',
                        drag.side === 'before' ? '-left-1.5' : '-right-1.5',
                    )}
                />
            )}
            <div
                onKeyDown={movable ? onKeyDown : undefined}
                onPointerDown={movable ? onPointerDown : undefined}
                onTouchStart={movable ? onTouchStart : undefined}
                className={cn(movable && 'cursor-grab [touch-action:manipulation] select-none active:cursor-grabbing')}
            >
                <BoardColumnHead
                    title={title}
                    count={count}
                    limit={limit}
                    icon={icon}
                    actions={actions}
                    words={words}
                    className="px-3 pt-1.5"
                    grip={
                        movable ? (
                            <DragGrip size="xs" handle={handle} label={words.move(name)} className={cn('-mr-1.5', GRIP_ON_HOVER)} />
                        ) : undefined
                    }
                />
            </div>
            <BoardDrop id={id} label={name} locked={locked} empty={empty} className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
                {children}
            </BoardDrop>
            {foot !== undefined && <div className="shrink-0 px-2 pb-2">{foot}</div>}
        </section>
    )
}

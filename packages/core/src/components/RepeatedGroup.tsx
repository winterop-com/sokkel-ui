'use client'

import { ArrowDown, ArrowUp, Plus, X } from 'lucide-react'
import { useContext, useId, type ReactNode } from 'react'

import { useWords } from '../lib/words'
import { cn } from '../lib/cn'
import type { RequiredMark } from './Field'
import { IconButton } from './IconButton'
import { IssueMark, type Issue, type IssueWords } from './IssueMark'
import { worst } from './IssueMark.shared'
import { DragPartsContext } from './drag-parts'
import { Button } from './ui/button'
import { REPEATED_GROUP_PART } from './RepeatedGroup.shared'

export { REPEATED_GROUP_MESSAGES, REPEATED_GROUP_PART, REPEATED_GROUP_WORDS } from './RepeatedGroup.shared'

/** The words of a repeated group. */
export interface RepeatedGroupWords extends IssueWords {
    add: string
    remove: string
    moveUp: string
    moveDown: string
    /** The name of a row, from its place. The first place is 1. */
    item: (place: number) => string
    /** The name of a control of a row, with its action and the row's name: "Move up: Item 2", "Remove: Item 2". */
    itemAction: (action: string, item: string) => string
    /** Why Move up is disabled on the first row. */
    first: string
    /** Why Move down is disabled on the last row. */
    last: string
    /** The text after the name of a required group. It is for a screen reader beside the star, or shows as the `word` mark. */
    required: string
}

export interface RepeatedGroupProps {
    /** The name of the group, above its rows. */
    label: ReactNode
    /** What the group asks for, below its name. */
    description?: ReactNode
    /** The id of the group's name, which can take the focus, so that a form's count of issues can go to it. */
    id?: string
    /** Puts a star after the name, as for a required field. */
    required?: boolean
    /** How `required` is marked: a star after the name, or the word after the name and outside it, as in `Field`. */
    requiredMark?: RequiredMark
    /** Why the full group is refused (too few rows, the same row two times), as one critical issue. */
    error?: string | null
    issues?: readonly Issue[]
    /** Whether the mark's message is open, so that a form's count of issues can open it. */
    issueOpen?: boolean
    onIssueOpenChange?: (open: boolean) => void
    /** The keys of the rows, in order, such as `rows` from `useRepeated`. */
    rows: readonly { key: string }[]
    /** The fields of a row. */
    children: (key: string, index: number) => ReactNode
    /** Adds a row. Without it, there is no Add button. */
    onAdd?: () => void
    /** Removes a row. Without it, there are no Remove buttons. */
    onRemove?: (key: string) => void
    /**
     * Moves the row at `from` to `to`, which are both places in `rows`. Each row gets Move up and
     * Move down. Inside a `RepeatedDrag`, it also gets a grip that drags the row and moves it with
     * the arrow keys. Without this prop, there are no Move buttons.
     */
    onMove?: (from: number, to: number) => void
    /** The minimum number of rows. At this number, the Remove buttons do not show. */
    min?: number
    /** The maximum number of rows. At this number, the Add button does not show. */
    max?: number
    /** The user cannot add, remove or move rows. */
    readOnly?: boolean
    words?: Partial<RepeatedGroupWords>
    className?: string
}

/**
 * A group of fields that repeats for several things in a form that the app composes, such as the
 * steps of a run. It shows the name of the group with Add. Each row is in a box with its number,
 * Move up, Move down, Remove and its fields. Keep the rows with `useRepeated`, so that each row
 * keeps its key and the state of its fields when the rows move. `SchemaForm` uses this group for its
 * lists of records.
 *
 * As with a `Field`, a `required` group has a star after its name. A problem with the full group
 * (`error`, `issues`) shows as the issue mark beside its name, and the mark opens the message. The
 * fields of each row show their own problems.
 *
 * Inside a `RepeatedDrag`, each row of a group with `onMove` has a grip before its box. During a
 * drag, the row lifts and the other rows move to show where it will go. A finger must first hold the
 * grip for a moment. When the grip has the focus, the up and down arrow keys move the row by one
 * place and the focus moves with it. Space or Enter picks the row up. A group outside a
 * `RepeatedDrag` never loads the drag engine.
 */
export function RepeatedGroup({
    label,
    description,
    id,
    required = false,
    requiredMark = 'star',
    error,
    issues: issuesGiven = [],
    issueOpen,
    onIssueOpenChange,
    rows,
    children,
    onAdd,
    onRemove,
    onMove,
    min = 0,
    max,
    readOnly = false,
    words: given,
    className,
}: RepeatedGroupProps) {
    const words = useWords(REPEATED_GROUP_PART, given)
    const ownId = useId()
    const titleId = id ?? ownId
    const issues: Issue[] = [...(error === undefined || error === null ? [] : [{ tone: 'critical' as const, text: error }]), ...issuesGiven]
    const adding = !readOnly && onAdd !== undefined && (max === undefined || rows.length < max)
    const removing = !readOnly && onRemove !== undefined && rows.length > min
    const moving = !readOnly && onMove !== undefined && rows.length > 1
    const Sorted = useContext(DragPartsContext).repeatedRows
    const name = (index: number) => words.item(index + 1)
    const list = rows.map((row, index) => (
        <section key={row.key} className="flex min-w-0 flex-col gap-3 rounded-surface border border-border p-3">
            <div className="-my-1 flex items-center gap-1">
                <span className="text-xs font-medium text-muted-foreground">{name(index)}</span>
                <span className="ml-auto flex items-center">
                    {moving && (
                        <>
                            <IconButton
                                label={words.itemAction(words.moveUp, name(index))}
                                type="button"
                                size="md"
                                reason={index === 0 ? words.first : undefined}
                                onClick={() => onMove(index, index - 1)}
                            >
                                <ArrowUp aria-hidden />
                            </IconButton>
                            <IconButton
                                label={words.itemAction(words.moveDown, name(index))}
                                type="button"
                                size="md"
                                reason={index === rows.length - 1 ? words.last : undefined}
                                onClick={() => onMove(index, index + 1)}
                            >
                                <ArrowDown aria-hidden />
                            </IconButton>
                        </>
                    )}
                    {removing && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="text-muted-foreground"
                            aria-label={words.itemAction(words.remove, name(index))}
                            onClick={() => onRemove(row.key)}
                        >
                            <X aria-hidden />
                            {words.remove}
                        </Button>
                    )}
                </span>
            </div>
            {children(row.key, index)}
        </section>
    ))
    return (
        <fieldset aria-labelledby={titleId} className={cn('flex min-w-0 flex-col gap-2', className)}>
            <div className="flex min-h-(--density-control-sm) items-center gap-2">
                <span id={titleId} tabIndex={-1} className="flex min-w-0 items-baseline gap-1 text-sm font-medium outline-none">
                    <span className="min-w-0 truncate">{label}</span>
                    {required && requiredMark === 'star' && (
                        <>
                            <span className="shrink-0 text-critical-ink" aria-hidden>
                                *
                            </span>
                            <span className="sr-only">{words.required}</span>
                        </>
                    )}
                </span>
                {required && requiredMark === 'word' && <span className="shrink-0 text-xs text-muted-foreground">{words.required}</span>}
                {worst(issues) !== null && (
                    <span className="relative flex size-(--density-control-sm) shrink-0 items-center">
                        <IssueMark
                            issues={issues}
                            open={issueOpen}
                            onOpenChange={onIssueOpenChange}
                            words={words}
                            className="inset-0 right-0"
                        />
                    </span>
                )}
                {adding && (
                    <Button type="button" variant="ghost" size="sm" className="ml-auto" onClick={onAdd}>
                        <Plus aria-hidden />
                        {words.add}
                    </Button>
                )}
            </div>
            {description !== undefined && <p className="-mt-1 text-xs text-muted-foreground">{description}</p>}
            {moving ? (
                <Sorted rows={rows} item={name} onMove={onMove}>
                    {list}
                </Sorted>
            ) : (
                list
            )}
        </fieldset>
    )
}

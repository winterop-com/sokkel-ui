'use client'

import { ArrowRight } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { useClock } from '../hooks/use-clock'
import { cn } from '../lib/cn'
import { useWords } from '../lib/words'
import { DescriptionList, type Description } from './DescriptionList'
import { ConfirmDialog } from './DialogShell'
import { StatusChip } from './StatusChip'
import { Button } from './ui/button'
import { TASK_CARD_PART, formatElapsed, taskStatuses } from './TaskCard.shared'

export { TASK_CARD_PART, TASK_CARD_WORDS, TASK_STATES, formatElapsed, taskStatuses } from './TaskCard.shared'

/** The state of a task: not started, in progress, paused, complete, or failed. */
export type TaskState = 'pending' | 'executing' | 'paused' | 'done' | 'failed'

/** One end of a task's line: its name, and an icon for its type. */
export interface TaskEnd {
    name: ReactNode
    /** The icon before the name, such as a `TrackGlyph`. */
    glyph?: ReactNode
}

/** A question before an action runs, for an action that the user cannot undo. */
export interface TaskActionConfirm {
    /** The title of the dialog, which is the question ("Cancel Follow Contact 14?"). */
    question: ReactNode
    /** One line that tells what the answer does. */
    detail?: ReactNode
    /** The label of the answer. The default is the label of the action. */
    label?: string
}

/** One action for a task, as a button in its row of actions. */
export interface TaskAction {
    label: string
    onSelect: () => void
    icon?: ReactNode
    /** Marks the main action, with a filled button. */
    primary?: boolean
    /** Shows the button in the critical tone, for an action that ends the task. */
    destructive?: boolean
    /** Asks the user before the action. A destructive action without `confirm` runs at once. */
    confirm?: TaskActionConfirm
    /** Why the action cannot run now. The button stays and shows the reason. */
    reason?: string
    busy?: boolean
}

export interface TaskCardWords {
    pending: string
    executing: string
    paused: string
    done: string
    failed: string
    /** The name of the elapsed time, for a screen reader and its tooltip. */
    elapsed: string
    /** The word that a screen reader reads between the two ends of the line. */
    to: string
    /** The Cancel button of the confirm dialog, which does not change the task. */
    keep: string
}

/** A time: a `Date`, milliseconds since the epoch, or an ISO 8601 text. */
export type TaskTime = Date | number | string

function msOf(time: TaskTime | undefined): number | undefined {
    if (time === undefined) return undefined
    const ms = time instanceof Date ? time.getTime() : typeof time === 'number' ? time : Date.parse(time)
    return Number.isNaN(ms) ? undefined : ms
}

export interface TaskCardProps {
    /** What the task is, such as "Follow" or "Investigate". */
    title: ReactNode
    /** The id of the task, in the code face after the title. */
    code?: string
    state: TaskState
    /** When the task started. Its elapsed time counts from here. */
    startedAt?: TaskTime
    /** When the task ended. Its elapsed time stops here. */
    endedAt?: TaskTime
    /** The time to which the elapsed time counts while the task runs. The default is a clock that every card shares. */
    now?: TaskTime
    /** The elapsed time in milliseconds, in place of `startedAt`. */
    elapsed?: number
    /** The person or thing that does the task, at the start of the line. */
    from?: TaskEnd
    /** The target of the task, at the end of the line. */
    to?: TaskEnd
    /** Facts about the task in one line that wraps: its priority, who set it, its area. */
    facts?: readonly Description[]
    /** The actions for the task, as a row of buttons at the foot of the card. */
    actions?: readonly TaskAction[]
    /** Shows the card as the selected task. */
    selected?: boolean
    words?: Partial<TaskCardWords>
    className?: string
}

/**
 * One task with its state and its actions. The head shows what the task is, its state as a chip in
 * its tone, and its elapsed time at the end. The states are pending, executing, paused, done and
 * failed. The time follows a shared clock while the task executes. A line goes from the one that
 * does the task to its target, each with an icon. Optional facts and a row of actions are below.
 *
 * A destructive action with a `confirm` first asks in a dialog, and its Cancel does not change the
 * task. The words are generic, so that a fleet, an incident board or a delivery app can use the same
 * ones: investigate, follow, report.
 */
export function TaskCard({
    title,
    code,
    state,
    startedAt,
    endedAt,
    now: given,
    elapsed: fixedElapsed,
    from,
    to,
    facts,
    actions,
    selected = false,
    words: givenWords,
    className,
}: TaskCardProps) {
    const words = useWords(TASK_CARD_PART, givenWords)
    const start = msOf(startedAt)
    const end = msOf(endedAt)
    const fixedNow = msOf(given)
    const ticking =
        fixedElapsed === undefined && start !== undefined && end === undefined && fixedNow === undefined && state === 'executing'
    const clock = useClock(ticking ? 1000 : null)
    const until = end ?? fixedNow ?? clock?.getTime() ?? Date.now()
    const elapsed = fixedElapsed ?? (start === undefined ? undefined : until - start)
    const [asking, setAsking] = useState<TaskAction | null>(null)
    return (
        <article
            data-slot="task-card"
            data-state={state}
            data-selected={selected || undefined}
            className={cn(
                'flex min-w-0 flex-col gap-2 rounded-surface border border-border bg-card p-3 text-sm text-card-foreground',
                selected && 'border-primary ring-1 ring-primary',
                className,
            )}
        >
            <header className="flex min-w-0 items-center gap-2">
                <h3 className="min-w-0 truncate font-medium">{title}</h3>
                {code !== undefined && <span className="min-w-0 shrink-[2] truncate font-mono text-xs text-muted-foreground">{code}</span>}
                <StatusChip status={state} statuses={taskStatuses(words)} dot className="shrink-0" />
                {elapsed !== undefined && (
                    <span
                        data-slot="task-card-elapsed"
                        title={words.elapsed}
                        className="ms-auto shrink-0 font-mono text-xs text-muted-foreground tabular-nums"
                    >
                        <span className="sr-only">{words.elapsed} </span>
                        {formatElapsed(elapsed)}
                    </span>
                )}
            </header>
            {(from !== undefined || to !== undefined) && (
                <p data-slot="task-card-line" className="flex min-w-0 items-center gap-2">
                    {from !== undefined && <TaskEndName end={from} />}
                    {from !== undefined && to !== undefined && (
                        <>
                            <ArrowRight aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
                            <span className="sr-only"> {words.to} </span>
                        </>
                    )}
                    {to !== undefined && <TaskEndName end={to} />}
                </p>
            )}
            {facts !== undefined && facts.length > 0 && <DescriptionList items={facts} layout="row" size="sm" />}
            {actions !== undefined && actions.length > 0 && (
                <div data-slot="task-card-actions" className="flex flex-wrap items-center gap-2 pt-1">
                    {actions.map((action) => (
                        <Button
                            key={action.label}
                            size="sm"
                            variant={action.destructive === true ? 'destructive' : action.primary === true ? 'default' : 'outline'}
                            reason={action.reason}
                            busy={action.busy}
                            onClick={() => (action.confirm === undefined ? action.onSelect() : setAsking(action))}
                        >
                            {action.icon}
                            {action.label}
                        </Button>
                    ))}
                </div>
            )}
            {asking?.confirm !== undefined && (
                <ConfirmDialog
                    open
                    onOpenChange={(open) => {
                        if (!open) setAsking(null)
                    }}
                    question={asking.confirm.question}
                    detail={asking.confirm.detail}
                    confirm={{
                        label: asking.confirm.label ?? asking.label,
                        destructive: asking.destructive,
                        onConfirm: () => {
                            asking.onSelect()
                            setAsking(null)
                        },
                    }}
                    words={{ cancel: words.keep }}
                />
            )}
        </article>
    )
}

function TaskEndName({ end }: { end: TaskEnd }) {
    return (
        <span className="flex min-w-0 items-center gap-1.5">
            {end.glyph}
            <span className="min-w-0 truncate">{end.name}</span>
        </span>
    )
}

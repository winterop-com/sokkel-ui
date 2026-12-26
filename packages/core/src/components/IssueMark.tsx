'use client'

import { CircleAlert, TriangleAlert } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import { useWords } from '../lib/words'
import { Popover, PopoverContent, PopoverDescription, PopoverTitle, PopoverTrigger } from './ui/popover'
import { ISSUE_COUNT_PART, ISSUE_PART, spoken, worst } from './IssueMark.shared'

export {
    ISSUE_COUNT_MESSAGES,
    ISSUE_COUNT_PART,
    ISSUE_COUNT_WORDS,
    ISSUE_PART,
    ISSUE_WORDS,
    spoken,
    worst,
    ISSUE_EDGE,
} from './IssueMark.shared'

/** An action that corrects an issue, such as a button to use a value or to check again. */
export interface IssueAction {
    label: ReactNode
    icon?: ReactNode
    onClick: () => void
}

/** A problem with a field's value. A `warning` is permitted. A `critical` issue stops the submit. */
export interface Issue {
    tone: 'critical' | 'warning'
    text: string
    /** What to do, when the message alone does not explain it. */
    detail?: string
    actions?: readonly IssueAction[]
}

const INK = { critical: 'text-critical-ink', warning: 'text-warning-ink' } as const
const ICON = { critical: CircleAlert, warning: TriangleAlert } as const

/** The words that a screen reader reads before the message of an issue, so that a person does not mistake it for a hint. */
export interface IssueWords {
    /** Before a critical issue, as "Error: ". */
    issueCritical: string
    /** Before a warning, as "Warning: ". */
    issueWarning: string
}

export interface IssueMarkProps {
    issues: readonly Issue[]
    open?: boolean
    onOpenChange?: (open: boolean) => void
    className?: string
    /** The words that a screen reader reads before each message, in English unless an app gives its own. */
    words?: Partial<IssueWords>
}

/**
 * The mark at the end of an input whose value has issues. A press on it opens the problem, what to
 * do, and the actions that correct it. Without an issue, nothing renders.
 *
 * The mark is inside the input's box, which takes `pr-9`. Thus a form keeps its height with or
 * without issues. The mark's name gives all the issues, each after `words.issueCritical` ("Error:
 * ") or `words.issueWarning`.
 */
export function IssueMark({ issues, open, onOpenChange, className, words: given }: IssueMarkProps) {
    const words = useWords(ISSUE_PART, given)
    const tone = worst(issues)
    if (tone === null) return null
    const Icon = ICON[tone]
    return (
        <Popover open={open} onOpenChange={onOpenChange}>
            <PopoverTrigger
                render={
                    <button
                        type="button"
                        aria-label={spoken(issues, words)}
                        className={cn(
                            'absolute inset-y-0 right-1 my-auto flex size-(--density-control-sm) items-center justify-center rounded-md outline-none hover:bg-hover focus-visible:outline-focus focus-visible:outline-offset-focus-inset focus-visible:outline-ring focus-visible:outline-solid data-popup-open:bg-hover',
                            INK[tone],
                            className,
                        )}
                    />
                }
            >
                <Icon className="size-4" aria-hidden />
            </PopoverTrigger>
            <PopoverContent
                side="bottom"
                align="end"
                sideOffset={6}
                initialFocus={false}
                finalFocus={false}
                className="w-[min(20rem,calc(100vw-2rem))] gap-3 p-3"
            >
                {issues.map((issue, index) => {
                    const Mark = ICON[issue.tone]
                    return (
                        <div key={index} className="flex flex-col gap-2">
                            <div className="flex items-start gap-2">
                                <Mark className={cn('mt-0.5 size-4 shrink-0', INK[issue.tone])} aria-hidden />
                                <div className="flex min-w-0 flex-col gap-0.5">
                                    <PopoverTitle className="text-sm leading-5 font-medium">{issue.text}</PopoverTitle>
                                    {issue.detail !== undefined && (
                                        <PopoverDescription className="text-xs">{issue.detail}</PopoverDescription>
                                    )}
                                </div>
                            </div>
                            {issue.actions !== undefined && issue.actions.length > 0 && (
                                <div className="flex flex-wrap gap-x-3 gap-y-1 pl-6">
                                    {issue.actions.map((action, at) => (
                                        <button
                                            key={at}
                                            type="button"
                                            onClick={() => {
                                                onOpenChange?.(false)
                                                action.onClick()
                                            }}
                                            className="flex items-center gap-1 rounded-sm text-xs text-foreground underline decoration-border-strong underline-offset-3 outline-none hover:decoration-foreground focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid [&_svg]:size-3"
                                        >
                                            {action.icon}
                                            {action.label}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    )
                })}
            </PopoverContent>
        </Popover>
    )
}

export interface IssueCountWords {
    /** The number of issues that stop the submit, for a screen reader: `2 errors`. */
    errors: (count: number) => string
    /** The number of warnings, for a screen reader: `1 warning`. */
    warnings: (count: number) => string
}

/** One issue in a form's list: its field, its message, and how to go to the field. */
export interface IssueEntry {
    label: string
    issue: Issue
    /** Moves to the field and opens its mark. */
    onGo: () => void
    /** The id of the field's control, so that `IssueMarks` can put the issue beside the scroll bar. */
    target?: string
}

const EDGE = {
    critical: 'border-critical/40 bg-critical/8 hover:bg-critical/12 data-popup-open:bg-critical/12',
    warning: 'border-warning/45 bg-warning/8 hover:bg-warning/12 data-popup-open:bg-warning/12',
} as const

export interface IssueCountProps {
    critical: number
    warning?: number
    list: readonly IssueEntry[]
    /** Starts with the list open. */
    defaultOpen?: boolean
    words?: Partial<IssueCountWords>
}

/**
 * A form's issues as one control beside the submit button. It shows a number for each kind, on the
 * tint of the worst kind. The errors, which stop the submit, are in the critical ink, and the
 * warnings are in the warning ink.
 *
 * A press opens the list of issues, each with the name of its field. The choice of an issue goes to
 * that field and opens its mark. With no issues, nothing renders. A dialog takes it in its `count`
 * slot, beside its buttons.
 */
export function IssueCount({ critical, warning = 0, list, defaultOpen = false, words: given }: IssueCountProps) {
    const words = useWords(ISSUE_COUNT_PART, given)
    const [open, setOpen] = useState(defaultOpen)
    const tone = critical > 0 ? 'critical' : warning > 0 ? 'warning' : null
    if (tone === null) return null
    const label = [critical > 0 && words.errors(critical), warning > 0 && words.warnings(warning)].filter(Boolean).join(', ')
    const face = cn(
        'flex h-(--density-control-sm) min-w-0 items-center rounded-control border text-xs font-medium tabular-nums outline-none focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid',
        EDGE[tone],
    )
    const figures = (
        [
            ['critical', critical],
            ['warning', warning],
        ] as const
    )
        .filter(([, count]) => count > 0)
        .map(([kind, count], index) => {
            const Icon = ICON[kind]
            return (
                <span key={kind} className={cn('flex items-center gap-1 px-2', INK[kind], index > 0 && 'border-l border-current/25')}>
                    <Icon className="size-3.5 shrink-0" aria-hidden />
                    {count}
                </span>
            )
        })
    const said = <span className="flex items-center">{figures}</span>
    if (list.length === 0) {
        return (
            <span role="status" aria-label={label} className={face}>
                {said}
            </span>
        )
    }
    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger render={<button type="button" aria-label={label} className={cn(face, 'max-md:min-h-finger')} />}>
                {said}
            </PopoverTrigger>
            <PopoverContent side="top" align="start" sideOffset={6} className="w-[min(22rem,calc(100vw-2rem))] gap-1 p-1.5">
                {list.map((entry, index) => {
                    const Mark = ICON[entry.issue.tone]
                    return (
                        <button
                            key={index}
                            type="button"
                            onClick={() => {
                                setOpen(false)
                                entry.onGo()
                            }}
                            className="flex items-start gap-2 rounded-md px-2 py-1.5 text-left outline-none hover:bg-hover focus-visible:bg-hover"
                        >
                            <Mark className={cn('mt-0.5 size-4 shrink-0', INK[entry.issue.tone])} aria-hidden />
                            <span className="flex min-w-0 flex-col">
                                <span className="text-xs text-muted-foreground">{entry.label}</span>
                                <span className="text-sm leading-5">{entry.issue.text}</span>
                            </span>
                        </button>
                    )
                })}
            </PopoverContent>
        </Popover>
    )
}

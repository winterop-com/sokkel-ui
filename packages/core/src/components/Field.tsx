'use client'

import { CircleAlert, TriangleAlert } from 'lucide-react'
import { useContext, type ReactNode } from 'react'

import { SCRUB_HANDLE } from '../hooks/use-scrub.shared'
import { type ScrubHandleProps } from '../hooks/use-scrub'
import { cn } from '../lib/cn'
import { FIELD_EDGE } from '../lib/issue-edge'
import { useWords } from '../lib/words'
import { FieldRows, FieldTone } from './field-rows'
import { IssueMark, type Issue, type IssueWords } from './IssueMark'
import { worst } from './IssueMark.shared'
import { Label } from './ui/label'
import { Spinner } from './ui/spinner'
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip'
import { FIELD_PART, shutBy } from './Field.shared'

export { FIELD_PART, FIELD_WORDS, describedBy, shutBy } from './Field.shared'

/** The words a field says: the required word, and what its issue mark says before each message. */
export interface FieldWords extends IssueWords {
    /** Said by a star's screen reader text, or drawn after the label as the `word` mark. */
    required: string
}

/**
 * How a required field is marked: `star`, a star in the label with the word said to a screen
 * reader; `word`, the word drawn after the label and outside it, so the control's name stays the
 * label alone.
 */
export type RequiredMark = 'star' | 'word'

/** Where a field says its issues: behind the mark at the control's end, or as lines under the control. */
export type IssuePlacement = 'mark' | 'below'

export interface FieldProps {
    id: string
    label: string
    /** A short note beside the label: a unit, a format, a default. */
    hint?: string
    required?: boolean
    /** How `required` is marked; a star by default. */
    requiredMark?: RequiredMark
    /** A sentence between the label and the control: what the question asks. */
    description?: ReactNode
    /** A sentence under the control. */
    help?: ReactNode
    /** What applies when the field is left empty, as "Default is 3 retries": a line under the control, after the help. */
    fallback?: ReactNode
    /** Why the value is refused, as one critical issue; shown only once it is set. */
    error?: string | null
    issues?: readonly Issue[]
    /**
     * Where the issues are said: `mark`, behind the issue mark at the control's end, so the form keeps
     * its height; `below`, as lines of the field under the control, each in its tone's ink with its
     * detail and actions, for a short form where the reason is the one thing to read. The edge is
     * drawn either way.
     */
    issuePlacement?: IssuePlacement
    /** Whether the mark's message is open, for a form's count to open it. */
    issueOpen?: boolean
    onIssueOpenChange?: (open: boolean) => void
    /** The app is working on the value, such as saving it: a spinner at the control's end, before the issue mark. */
    busy?: boolean
    /**
     * Why the value cannot be changed now. Given, the field is shut and says it on hover, on focus and
     * on a tap, and the reason is the control's description: the field that holds the control
     * disables it and names `${id}-reason` in its `aria-describedby` (`describedBy` with `reason`).
     */
    reason?: ReactNode
    /** A part beside the label, after the hint: a badge, a link to the docs. */
    note?: ReactNode
    /** The label names a key, so it is drawn in the code face. */
    mono?: boolean
    /** The hint is the setting's key, as a document or a command line writes it: drawn in the code face, never translated. */
    keyHint?: boolean
    /** The label is a handle a drag sideways scrubs the control's number with, from `useScrub`. */
    scrub?: ScrubHandleProps
    children: ReactNode
    className?: string
    words?: Partial<FieldWords>
}

/**
 * Focuses a field's control when a press on its label would not: a label focuses an input, a
 * select or a button by itself, but not an editor drawn as editable text, such as a code editor.
 */
function focusUnlabelable(id: string) {
    const control = document.getElementById(id)
    if (control === null || control.matches('input, select, textarea, button, meter, output, progress')) return
    control.focus()
}

/**
 * A form control with its label, an optional hint beside the label, and help under the control. A
 * required field is marked by a star after its label, and says "required" to a screen reader;
 * `requiredMark="word"` draws the word after the label instead, outside it, so the control is named
 * by the label alone. Either way the control says it is required itself, with `aria-required`.
 * `fallback` says under the control what applies when the field is left empty. `busy` draws a
 * spinner at the control's end while the app works on the value, before the issue mark if one shows.
 * `description` is a sentence between the label and the control saying what the question asks, as a
 * long form explains its questions; `help` under the control says what a right answer looks like.
 *
 * A problem with the value is the library's issue mark at the control's end, with the control's
 * edge in the issue's color: `error` for one refusal, `issues` for several or for a warning. The
 * message opens from the mark, so nothing is inserted under the field and a form never changes
 * height; a form counts its issues beside its verb with `IssueCount`. `issuePlacement="below"` says
 * them instead as lines under the control, in their ink, for a short form where the reason is the
 * one thing to read: the form then grows by those lines while they show.
 *
 * The control is passed as children and takes `id` itself; `describedBy(id, …)` gives it the
 * `aria-describedby` that points at the description and the help.
 *
 * A setting a document names by key is labeled in words, with the key beside the label as a
 * `keyHint`: the words can be translated, the key never is.
 *
 * In `Columns` with `fields`, the field shares its four rows with the fields beside it, so a row's
 * controls stand level whichever of them has a description or help.
 */
export function Field({
    id,
    label,
    hint,
    required,
    requiredMark = 'star',
    description,
    help,
    fallback,
    error,
    issues: issuesGiven = [],
    issuePlacement = 'mark',
    issueOpen,
    onIssueOpenChange,
    busy = false,
    reason,
    note,
    mono = false,
    keyHint = false,
    scrub,
    children,
    className,
    words: given,
}: FieldProps) {
    const words = useWords(FIELD_PART, given)
    const issues: Issue[] = [...(error === undefined || error === null ? [] : [{ tone: 'critical' as const, text: error }]), ...issuesGiven]
    const tone = worst(issues)
    const marked = tone !== null && issuePlacement === 'mark'
    const below = tone !== null && issuePlacement === 'below'
    const rows = useContext(FieldRows)
    const lined = rows !== null
    // The control keeps one place in the tree whether or not it has issues, so an issue coming or
    // going never mounts it afresh and loses what it holds.
    const control = (
        <div
            className={cn(
                'relative min-w-0',
                (marked || busy) && '[&>:first-child:not([data-field-edge=own])]:pr-9',
                marked && busy && '[&>:first-child:not([data-field-edge=own])]:pr-16',
                tone !== null && FIELD_EDGE[tone],
            )}
        >
            <FieldTone.Provider value={tone}>{children}</FieldTone.Provider>
            {busy && (
                <span
                    data-slot="field-busy"
                    className={cn(
                        'pointer-events-none absolute inset-y-0 my-auto flex size-(--density-control-sm) items-center justify-center text-muted-foreground',
                        marked ? 'right-[calc(var(--density-control-sm)+--spacing(1))]' : 'right-1',
                    )}
                    aria-hidden
                >
                    <Spinner className="size-3.5" role="presentation" aria-label={undefined} />
                </span>
            )}
            {marked && <IssueMark issues={issues} open={issueOpen} onOpenChange={onIssueOpenChange} words={words} />}
        </div>
    )
    const reasonId = `${id}-reason`
    // A shut control is reached by its wrapper, which hears every pointer over the control and holds the focus for it.
    const held = shutBy(reason) ? (
        <>
            <Tooltip tap>
                <TooltipTrigger
                    render={<div />}
                    tabIndex={0}
                    role="group"
                    aria-label={label}
                    aria-describedby={reasonId}
                    aria-disabled
                    data-slot="field-shut"
                    className="min-w-0 cursor-not-allowed rounded-control outline-none focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid [&_*]:pointer-events-none"
                >
                    {control}
                </TooltipTrigger>
                <TooltipContent>{reason}</TooltipContent>
            </Tooltip>
            {/* The reason unseen and always drawn, for the descriptions to point at, as a shut button keeps it. */}
            <span id={reasonId} aria-hidden className="sr-only">
                {reason}
            </span>
        </>
    ) : (
        control
    )
    return (
        <div
            className={cn(lined ? 'grid min-w-0' : 'flex min-w-0 flex-col gap-1.5', className)}
            // Four rows shared with the fields beside it, and the room before the next row of fields as its own foot.
            style={lined ? { gridRow: 'span 4', gridTemplateRows: 'subgrid', rowGap: 0, paddingBottom: rows } : undefined}
        >
            <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <Label
                    htmlFor={id}
                    {...scrub}
                    className={cn('text-foreground', mono && 'font-mono', scrub !== undefined && SCRUB_HANDLE)}
                    onClick={() => focusUnlabelable(id)}
                >
                    {label}
                    {required === true && requiredMark === 'star' && (
                        <>
                            <span className="-ml-1 text-critical-ink" aria-hidden>
                                *
                            </span>
                            <span className="sr-only">{words.required}</span>
                        </>
                    )}
                </Label>
                {required === true && requiredMark === 'word' && <span className="text-xs text-muted-foreground">{words.required}</span>}
                {hint !== undefined && <span className={cn('text-xs text-muted-foreground', keyHint && 'font-mono')}>{hint}</span>}
                {note !== undefined && <span className="min-w-0 text-xs text-muted-foreground">{note}</span>}
            </div>
            {description !== undefined ? (
                <p id={`${id}-description`} className={cn('text-body text-pretty text-muted-foreground', lined && 'pt-1.5')}>
                    {description}
                </p>
            ) : (
                lined && <span aria-hidden />
            )}
            {lined ? <div className="min-w-0 pt-1.5">{held}</div> : held}
            {below || help !== undefined || fallback !== undefined ? (
                <div className={cn('flex min-w-0 flex-col gap-0.5 text-help text-muted-foreground', lined && 'pt-1.5')}>
                    {below && <IssueLines id={`${id}-issues`} issues={issues} words={words} />}
                    {help !== undefined && <p id={`${id}-help`}>{help}</p>}
                    {fallback !== undefined && <p id={`${id}-fallback`}>{fallback}</p>}
                </div>
            ) : (
                lined && <span aria-hidden />
            )}
        </div>
    )
}

const LINE_INK = { critical: 'text-critical-ink', warning: 'text-warning-ink' } as const
const LINE_ICON = { critical: CircleAlert, warning: TriangleAlert } as const

/**
 * A field's issues said under its control, each a line in its tone's ink after its mark, with its
 * detail quiet under it and its actions after; a screen reader hears each after "Error: " or
 * "Warning: ", as the mark says them.
 */
function IssueLines({ id, issues, words }: { id: string; issues: readonly Issue[]; words: IssueWords }) {
    return (
        <div id={id} className="flex min-w-0 flex-col gap-1">
            {issues.map((issue, index) => {
                const Mark = LINE_ICON[issue.tone]
                return (
                    <div key={index} className="flex min-w-0 items-start gap-1.5">
                        <Mark className={cn('mt-0.5 size-3.5 shrink-0', LINE_INK[issue.tone])} aria-hidden />
                        <div className="flex min-w-0 flex-col gap-0.5">
                            <p className={cn('text-pretty', LINE_INK[issue.tone])}>
                                <span className="sr-only">{issue.tone === 'critical' ? words.issueCritical : words.issueWarning}</span>
                                {issue.text}
                            </p>
                            {issue.detail !== undefined && <p>{issue.detail}</p>}
                            {issue.actions !== undefined && issue.actions.length > 0 && (
                                <div className="flex flex-wrap gap-x-3 gap-y-1">
                                    {issue.actions.map((action, at) => (
                                        <button
                                            key={at}
                                            type="button"
                                            onClick={action.onClick}
                                            className="flex items-center gap-1 rounded-sm text-xs text-foreground underline decoration-border-strong underline-offset-3 outline-none hover:decoration-foreground focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid [&_svg]:size-3"
                                        >
                                            {action.icon}
                                            {action.label}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                )
            })}
        </div>
    )
}

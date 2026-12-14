'use client'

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
 * height; a form counts its issues beside its verb with `IssueCount`.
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
    const rows = useContext(FieldRows)
    const lined = rows !== null
    // The control keeps one place in the tree whether or not it has issues, so an issue coming or
    // going never mounts it afresh and loses what it holds.
    const control = (
        <div
            className={cn(
                'relative min-w-0',
                (tone !== null || busy) && '[&>:first-child:not([data-field-edge=own])]:pr-9',
                tone !== null && busy && '[&>:first-child:not([data-field-edge=own])]:pr-16',
                tone !== null && FIELD_EDGE[tone],
            )}
        >
            <FieldTone.Provider value={tone}>{children}</FieldTone.Provider>
            {busy && (
                <span
                    data-slot="field-busy"
                    className={cn(
                        'pointer-events-none absolute inset-y-0 my-auto flex size-(--density-control-sm) items-center justify-center text-muted-foreground',
                        tone === null ? 'right-1' : 'right-[calc(var(--density-control-sm)+--spacing(1))]',
                    )}
                    aria-hidden
                >
                    <Spinner className="size-3.5" role="presentation" aria-label={undefined} />
                </span>
            )}
            {tone !== null && <IssueMark issues={issues} open={issueOpen} onOpenChange={onIssueOpenChange} words={words} />}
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
            {help !== undefined || fallback !== undefined ? (
                <div className={cn('flex min-w-0 flex-col gap-0.5 text-help text-muted-foreground', lined && 'pt-1.5')}>
                    {help !== undefined && <p id={`${id}-help`}>{help}</p>}
                    {fallback !== undefined && <p id={`${id}-fallback`}>{fallback}</p>}
                </div>
            ) : (
                lined && <span aria-hidden />
            )}
        </div>
    )
}

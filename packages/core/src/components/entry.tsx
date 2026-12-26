'use client'

import { X } from 'lucide-react'
import { useContext, useEffect, useRef, useState, type HTMLAttributes, type KeyboardEvent, type ReactNode, type RefObject } from 'react'

import { useScrub } from '../hooks/use-scrub'
import { cn } from '../lib/cn'
import { ISSUE_WITHIN_EDGE } from '../lib/issue-edge'
import { EditorDraft, type EditorDraftLink } from './editor-draft'
import { Field, type FieldWords, type IssuePlacement, type RequiredMark } from './Field'
import { describedBy, shutBy } from './Field.shared'
import { type Issue } from './IssueMark'
import { worst } from './IssueMark.shared'
import { PropertyRowScrub } from './property-row-scrub'
import { Input } from './ui/input'
import { FRAME_BUTTON, FRAME_SIZES, type FieldSize } from './entry.shared'

export { FRAME_BUTTON, FRAME_SIZES, type FieldSize } from './entry.shared'

/** What a typed field holds: the value it stands for, and the text in its input. */
export interface Entry<V> {
    value: V | null
    text: string
    /** Text is typed that does not read as a value. */
    unreadable: boolean
    /** Whether the field's problem, if it has one, is said now. */
    said: boolean
    /** Text typed: the value follows when it reads, and is null when it does not. */
    type: (text: string) => void
    /** The field left: text that reads is written again in the field's format. */
    leave: () => void
    /** A value put in whole, by a picker, a step, a clear or an issue's action. */
    set: (value: V | null) => void
}

/**
 * The state of a field typed as text and held as a value. The text follows the value when it
 * changes from outside; typed text that reads becomes the value at once, and text that does not
 * makes it null, so the value never stands for text the field calls wrong (`keep` leaves it as it
 * was instead). An app that holds the value and keeps the last one rather than take null leaves the
 * text as typed. A problem (text that does not read, or a value `wrong` refuses) is said once the
 * field is left, at once for a value given from outside, and goes the moment it is put right; a new
 * one waits until the field is left again. An editor that draws the field (`draft`) can start it on
 * text that is not a value. The editor hears each text with the value that it reads as.
 */
export function useEntry<V extends string | number>({
    value,
    defaultValue,
    onValueChange,
    read,
    write,
    wrong,
    keep = false,
    draft = null,
}: {
    value: V | null | undefined
    defaultValue: V | null | undefined
    onValueChange?: (value: V | null) => void
    /** The value trimmed, non-empty text stands for, or null when it stands for none. */
    read: (text: string) => V | null
    write: (value: V) => string
    /** Whether a value that reads is still wrong, such as one outside the bounds. */
    wrong?: (value: V) => boolean
    /** Text that does not read leaves the value as it was rather than make it null. */
    keep?: boolean
    /** The editor that draws the field, which holds its text. */
    draft?: EditorDraftLink | null
}): Entry<V> {
    const controlled = value !== undefined
    const [own, setOwn] = useState<V | null>(defaultValue ?? null)
    const current = controlled ? value : own
    const [text, setText] = useState(() => draft?.text ?? (current === null ? '' : write(current)))
    const [basis, setBasis] = useState<V | null>(current)
    const [told, setTold] = useState(true)
    /** The value held before text that does not read made it null, while the app has not answered. */
    const [before, setBefore] = useState<{ value: V | null } | null>(null)
    if (!Object.is(basis, current)) {
        setBasis(current)
        // An app that kept its value rather than take null leaves the text as typed.
        if (before === null || !Object.is(before.value, current)) {
            setText(current === null ? '' : write(current))
            setTold(true)
        }
        setBefore(null)
    } else if (before !== null) setBefore(null)
    const typed = text.trim()
    const unreadable = typed !== '' && read(typed) === null
    const problem = unreadable || (current !== null && wrong?.(current) === true)
    if (told && !problem) setTold(false)

    const commit = (next: V | null) => {
        setBasis(next)
        if (!controlled) setOwn(next)
        if (!Object.is(next, current)) onValueChange?.(next)
    }
    return {
        value: current,
        text,
        unreadable,
        said: problem && told,
        type: (next) => {
            setText(next)
            const trimmed = next.trim()
            const read_ = trimmed === '' ? null : read(trimmed)
            draft?.onChange(next, read_)
            if (trimmed === '' || read_ !== null) return commit(read_)
            if (keep || current === null) return
            commit(null)
            setBefore({ value: current })
        },
        leave: () => {
            setTold(true)
            const read_ = typed === '' ? null : read(typed)
            // Text that does not read stays as typed.
            const written = typed === '' ? '' : read_ === null ? text : write(read_)
            setText(written)
            // An editor hears only a text that changed, so leaving the field alone changes nothing.
            if (written !== text) draft?.onChange(written, read_)
        },
        set: (next) => {
            const written = next === null ? '' : write(next)
            setText(written)
            draft?.onChange(written, next)
            commit(next)
            setTold(true)
        },
    }
}

/** What a field says of a value outside its bounds, each bound written as the field writes it. */
export interface BoundWords {
    /** Said of a value under `min`. */
    under: (min: string) => string
    /** Said of a value over `max`. */
    over: (max: string) => string
    /** The action that puts in the bound the value passed. */
    use: (bound: string) => string
}

/** The props every typed field shares: its label, help and issues, its value, its bounds and its input. */
export interface EntryFieldProps<V> {
    id: string
    label: string
    /** A short note beside the label: a unit, a format, a default. */
    hint?: string
    /** A sentence between the label and the input: what the question asks. */
    description?: string
    /** A sentence under the input. */
    help?: string
    /** A required field has no clear button. */
    required?: boolean
    /** How `required` is marked: a star in the label, or the word after it. */
    requiredMark?: RequiredMark
    /** What applies when the field is left empty, under the input: "Default is 3 retries". */
    fallback?: string
    /** Why the value is refused, as one critical issue, beside what the field finds itself. */
    error?: string | null
    issues?: readonly Issue[]
    /**
     * Where the issues are said: behind the issue mark at the input's end (`mark`), or as lines under
     * the input in their ink (`below`), for a short form where the reason is the one thing to read.
     */
    issuePlacement?: IssuePlacement
    issueOpen?: boolean
    onIssueOpenChange?: (open: boolean) => void
    /** The value, held from outside with `onValueChange`; null for none. */
    value?: V | null
    /** The value it starts with when `value` is not given. */
    defaultValue?: V | null
    /**
     * Called with each value typed or picked that reads, and null when the field is emptied or its
     * text no longer reads, so a form never sends a value the field shows as wrong.
     */
    onValueChange?: (value: V | null) => void
    /**
     * Told what the field finds wrong itself (text that does not read, or a value outside the
     * bounds), and null once it is put right or the field is taken away, so a form can count it and
     * hold its submit. It is told at once, before the field shows it.
     */
    onIssueChange?: (issue: Issue | null) => void
    /** The lowest value allowed; one under it is kept and said, with an action that puts in the bound. */
    min?: V
    /** The highest value allowed. */
    max?: V
    placeholder?: string
    /** The value set in the code face, as keys and stamps are. */
    mono?: boolean
    /**
     * Why the value cannot be changed now: given, the field is shut and says why on hover, focus and
     * a tap, and the reason is its description, as a shut button's is.
     */
    reason?: ReactNode
    disabled?: boolean
    readOnly?: boolean
    autoFocus?: boolean
    onBlur?: () => void
    /** Classes for the field, such as its span in a grid; for the input's frame when `bare`. */
    className?: string
    /**
     * Drawn without its label and issue mark, for a form or a table cell that draws its own around
     * it: `label` names the input, the issues given color its edge, and what it finds wrong itself
     * goes only to `onIssueChange`.
     */
    bare?: boolean
}

export interface TypedFieldProps<V extends string | number> extends EntryFieldProps<V> {
    read: (text: string) => V | null
    write: (value: V) => string
    before: (value: V, other: V) => boolean
    /** What is said of typed text that does not read. */
    unreadable: (text: string) => Issue
    bounds: BoundWords
    /** The field's own words: the one said of a required field and those its issue mark says. */
    fieldWords?: Partial<FieldWords>
    /** The clear button's label, for a field that can be emptied while it is not required. */
    clear?: string
    /** Text before the input, such as a currency. */
    prefix?: string
    /** Text after the input, such as a unit or a zone. */
    suffix?: string
    inputMode?: HTMLAttributes<HTMLInputElement>['inputMode']
    /** The buttons at the frame's end, given the field's state and its frame. */
    end?: (entry: Entry<V>, frame: RefObject<HTMLDivElement | null>) => ReactNode
    onKeyDown?: (event: KeyboardEvent<HTMLInputElement>, entry: Entry<V>) => void
    /** The input focused or the frame pointed at, such as to fetch what a picker needs. */
    onReach?: () => void
    /** The frame's height and text: `md` a form's, `sm` and `xs` for a dense row such as an inspector's. */
    size?: FieldSize
    /**
     * A drag sideways on the label scrubs the value, a number, by `step` a pixel (a tenth with
     * Shift), within the bounds; drawn `bare` in a `PropertyRow`, the row's label is the handle.
     */
    scrub?: { step: number }
}

/**
 * A value typed as text into a `Field`: the input in a frame with text before and after it and
 * buttons at its end, the value read from what is typed and written back in one format when the
 * field is left. Text that does not read, and a value outside the bounds, are said with the
 * field's issue mark, beside any issue given from outside.
 */
export function TypedField<V extends string | number>({
    id,
    label,
    hint,
    description,
    help,
    required = false,
    requiredMark,
    fallback,
    error,
    issues: given = [],
    issuePlacement,
    issueOpen,
    onIssueOpenChange,
    value,
    defaultValue,
    onValueChange,
    onIssueChange,
    min,
    max,
    placeholder,
    mono = false,
    reason,
    disabled: off,
    readOnly,
    autoFocus,
    onBlur,
    className,
    bare = false,
    read,
    fieldWords,
    write,
    before,
    unreadable,
    bounds,
    clear,
    prefix,
    suffix,
    inputMode,
    end,
    onKeyDown,
    onReach,
    size = 'md',
    scrub,
}: TypedFieldProps<V>) {
    const frame = useRef<HTMLDivElement>(null)
    const disabled = off === true || shutBy(reason) || undefined
    const under = (at: V) => min !== undefined && before(at, min)
    const over = (at: V) => max !== undefined && before(max, at)
    const draft = useContext(EditorDraft)
    const entry = useEntry({ value, defaultValue, onValueChange, read, write, wrong: (at) => under(at) || over(at), draft })
    const bound = entry.value === null ? undefined : under(entry.value) ? min : over(entry.value) ? max : undefined
    const own: Issue | null = entry.unreadable
        ? unreadable(entry.text.trim())
        : bound === undefined
          ? null
          : {
                tone: 'critical',
                text: (bound === min ? bounds.under : bounds.over)(write(bound)),
                actions: [{ label: bounds.use(write(bound)), onClick: () => entry.set(bound) }],
            }
    useReported(own, onIssueChange)
    const issues: Issue[] = [
        ...(own !== null && entry.said && !bare ? [own] : []),
        ...(error === undefined || error === null ? [] : [{ tone: 'critical' as const, text: error }]),
        ...given,
    ]
    const tone = worst(issues)
    const editable = disabled !== true && readOnly !== true
    const handle = useScrub({
        value: typeof entry.value === 'number' ? entry.value : null,
        step: scrub?.step,
        min: typeof min === 'number' ? min : undefined,
        max: typeof max === 'number' ? max : undefined,
        onScrub: (next) => entry.set(next as V),
        disabled: scrub === undefined || !editable,
    })
    const handToRow = useContext(PropertyRowScrub)
    const viaRow = bare && handToRow !== null
    useEffect(() => {
        if (!viaRow || handToRow === null) return
        handToRow(handle)
        return () => handToRow(undefined)
    }, [viaRow, handToRow, handle])
    const clearable = clear !== undefined && !required && editable && entry.text !== ''
    const ending = editable ? end?.(entry, frame) : undefined
    const buttons = (clearable || (ending !== undefined && ending !== null && ending !== false)) && (
        <>
            {clearable && (
                <button
                    type="button"
                    aria-label={clear}
                    title={clear}
                    className={FRAME_BUTTON}
                    onClick={() => {
                        entry.set(null)
                        frame.current?.querySelector('input')?.focus()
                    }}
                >
                    <X className="size-3.5" aria-hidden />
                </button>
            )}
            {ending}
        </>
    )
    const input = (
        <div
            ref={frame}
            onPointerEnter={onReach}
            onPointerDown={(event) => {
                if ((event.target as HTMLElement).closest('button,input') !== null) return
                event.preventDefault()
                event.currentTarget.querySelector('input')?.focus()
            }}
            className={cn(
                'flex w-full min-w-0 cursor-text items-center rounded-control border border-input bg-field text-base transition-colors focus-within:border-ring focus-within:ring-1 focus-within:ring-ring',
                FRAME_SIZES[size],
                disabled === true && 'cursor-not-allowed bg-input/50 opacity-disabled',
                tone !== null && ISSUE_WITHIN_EDGE[tone],
                buttons !== false && (size === 'xs' ? 'pr-0.5' : 'pr-1'),
                bare && className,
            )}
        >
            {prefix !== undefined && <span className="shrink-0 text-muted-foreground select-none">{prefix}</span>}
            <Input
                bare
                id={id}
                value={entry.text}
                placeholder={placeholder}
                inputMode={inputMode}
                autoComplete="off"
                spellCheck={false}
                autoFocus={autoFocus}
                disabled={disabled}
                readOnly={readOnly}
                aria-label={bare && label !== '' ? label : undefined}
                aria-invalid={tone === 'critical' || undefined}
                aria-required={required || undefined}
                aria-describedby={describedBy(id, {
                    help,
                    description,
                    fallback,
                    reason: bare ? undefined : reason,
                    issuesBelow: !bare && issuePlacement === 'below' && issues.length > 0,
                })}
                onChange={(event) => entry.type(event.target.value)}
                onFocus={onReach}
                onBlur={() => {
                    entry.leave()
                    onBlur?.()
                }}
                onKeyDown={(event) => onKeyDown?.(event, entry)}
                className={cn('h-full min-w-0 flex-1 tabular-nums', mono && 'font-mono')}
            />
            {suffix !== undefined && <span className="shrink-0 text-muted-foreground select-none">{suffix}</span>}
            {buttons}
        </div>
    )
    if (bare) return input
    return (
        <Field
            id={id}
            label={label}
            hint={hint}
            description={description}
            help={help}
            fallback={fallback}
            required={required}
            requiredMark={requiredMark}
            scrub={handle}
            issues={issues}
            issuePlacement={issuePlacement}
            words={fieldWords}
            issueOpen={issueOpen}
            onIssueOpenChange={onIssueOpenChange}
            reason={reason}
            className={className}
        >
            {input}
        </Field>
    )
}

/** Tells `onIssueChange` the field's own issue each time it changes, and null once it is gone or the field is. */
function useReported(issue: Issue | null, onIssueChange?: (issue: Issue | null) => void) {
    const latest = useRef({ issue, onIssueChange })
    latest.current = { issue, onIssueChange }
    const key = issue === null ? '' : `${issue.tone}:${issue.text}`
    useEffect(() => {
        latest.current.onIssueChange?.(latest.current.issue)
    }, [key])
    useEffect(
        () => () => {
            if (latest.current.issue !== null) latest.current.onIssueChange?.(null)
        },
        [],
    )
}

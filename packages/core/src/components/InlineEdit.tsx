'use client'

import { PencilIcon } from 'lucide-react'
import { useEffect, useReducer, useRef, useState, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import {
    AT_REST,
    draftOf,
    editCycle,
    failureOf,
    readDraft,
    shownValue,
    type EditedValue,
    type EditMove,
    type EditOption,
    type EditorKind,
    type EditValue,
    type EditWords,
} from '../lib/edit'
import { InlineEditor } from './inline-edit-parts'
import { useLocale, useWords } from '../lib/words'
import { INLINE_EDIT_PART } from './InlineEdit.shared'

export { INLINE_EDIT_PART, INLINE_EDIT_WORDS } from './InlineEdit.shared'

export type { EditedValue, EditOption, EditorKind, EditValue, EditWords }

/** The words of an inline edit, in English unless an app gives its own. */
export interface InlineEditWords extends EditWords {
    /** What a press on the value does. A screen reader reads it after the value. */
    edit: string
    /** The text for an empty value, unless `placeholder` gives a different one. */
    empty: string
}

export interface InlineEditProps<K extends EditorKind = 'text'> {
    /** The value's name, such as Schedule, Retries or Owner. It also names the editor. */
    label: string
    /**
     * The control that edits the value. It edits one line of text (the default), more lines, a
     * number, a date (`YYYY-MM-DD`), a time of day (`HH:mm`), or one of `options`. An empty number,
     * date or time gives null.
     */
    editor?: K
    /** The choices of a `select`. */
    options?: readonly EditOption[]
    /** The shown value. Without it, the part keeps its own value from `defaultValue` and updates it after each successful save. */
    value?: EditedValue<K>
    defaultValue?: EditedValue<K>
    /**
     * Saves a value. If it returns a promise, the editor is pending until the promise settles. If
     * the promise rejects, the editor stays open with the typed value, and the mark at the editor's
     * end shows the message.
     */
    onSave: (value: EditedValue<K>) => void | Promise<void>
    /** Checks a value before a save. A returned message refuses the value, as a rejection does. */
    validate?: (value: EditedValue<K>) => string | null | undefined
    /** Draws the value when nobody edits it. The default is its text, its number or the label of its option. */
    display?: (value: EditedValue<K>) => ReactNode
    /** `field`, the default, shows a field's value in body text. `title` shows a page title in the type of a title. */
    variant?: 'field' | 'title'
    /** What happens when a person leaves the editor. `save`, the default, saves the typed value, and `cancel` discards it. */
    blur?: 'save' | 'cancel'
    /** Makes the value read-only. */
    disabled?: boolean
    /** The text for an empty value, and in an empty editor. */
    placeholder?: string
    /** The first day of the week in a date editor's calendar: 1 for Monday (the default), 0 for Sunday. */
    weekStartsOn?: 0 | 1
    /**
     * Starts with the editor open, for example for a static state in a story. Give `true`, or the
     * typed text with a save that is running or refused.
     */
    defaultEditing?: boolean | { draft?: string; saving?: boolean; error?: string }
    words?: Partial<InlineEditWords>
    className?: string
}

/**
 * A value shown as text that becomes an editor on a press, Enter or F2, and becomes text again
 * after a save. Enter saves a line of text, a number, a date, a time or a choice. In a text of more
 * than one line, Enter starts a new line, and ⌘ or Ctrl with Enter, or the Save button, saves.
 * Escape discards the typed value. When a person leaves the editor, it saves the value, or discards
 * it with `blur="cancel"`. An unchanged value closes without a save.
 *
 * The app's `onSave` does the save. While its promise is pending, the editor shows the typed value
 * with a spinner. If the promise rejects, the editor stays open with that value and a critical
 * edge. The mark at its end opens immediately with the message. The refusal clears when the person
 * types. If the person leaves a refused value unchanged, the editor does not save it again.
 *
 * A person types a number, a date or a time into a bare `NumberField`, `DateField` or `TimeField`.
 * The date has its calendar, and the time has its list of times. The editor refuses text that these
 * fields cannot read, and a value that `validate` refuses, in the same way, and does not call the
 * app.
 *
 * `variant="field"` gives the value and its editor the same size, so nothing moves when it opens.
 * `variant="title"` shows both in the type of a page title, for the `title` of `PageHeader`. A
 * disabled value is read-only.
 */
export function InlineEdit<K extends EditorKind = 'text'>(props: InlineEditProps<K>) {
    const { label, variant = 'field', blur = 'save', disabled = false, placeholder, defaultEditing = false, className } = props
    const kind: EditorKind = props.editor ?? 'text'
    const words = useWords(INLINE_EDIT_PART, props.words)
    const locale = useLocale()
    const options = kind === 'select' ? props.options : undefined
    // One kind's value is the editor's value as the cycle handles it.
    const save = props.onSave as (value: EditValue) => void | Promise<void>
    const validate = props.validate as ((value: EditValue) => string | null | undefined) | undefined
    const display = props.display as ((value: EditValue) => ReactNode) | undefined

    const [own, setOwn] = useState<EditValue>(props.defaultValue ?? (kind === 'number' || kind === 'date' || kind === 'time' ? null : ''))
    const value: EditValue = props.value !== undefined ? props.value : own
    const still = typeof defaultEditing === 'object' ? defaultEditing : undefined
    const [state, dispatch] = useReducer(
        editCycle,
        defaultEditing === false || disabled
            ? AT_REST
            : {
                  editing: true,
                  draft: still?.draft ?? draftOf(value, kind, locale),
                  saving: still?.saving === true,
                  error: still?.error ?? null,
              },
    )
    // The draft the last refusal was about, so leaving it unchanged does not save it again.
    const refused = useRef<string | null>(state.error === null ? null : state.draft)
    const attempt = useRef(0)
    const button = useRef<HTMLButtonElement>(null)
    const refocus = useRef(false)

    // Closed by a key, the value takes the focus back, unless the person has moved it elsewhere meanwhile.
    useEffect(() => {
        if (state.editing || !refocus.current) return
        refocus.current = false
        const now = document.activeElement
        if (now === null || now === document.body) button.current?.focus()
    }, [state.editing])

    const start = () => {
        if (!disabled) dispatch({ type: 'start', draft: draftOf(value, kind, locale) })
    }

    const commit = (draft: string, leaving: boolean) => {
        if (state.saving) return
        if (draft === draftOf(value, kind, locale) && state.error === null) return dispatch({ type: 'cancel' })
        if (leaving && state.error !== null && draft === refused.current) return
        const read = readDraft(draft, kind, words, locale)
        const refusal = 'error' in read ? read.error : (validate?.(read.value) ?? null)
        if (refusal !== null && refusal !== '') {
            refused.current = draft
            return dispatch({ type: 'failed', error: refusal })
        }
        const next = 'value' in read ? read.value : null
        dispatch({ type: 'save' })
        const mine = ++attempt.current
        // A save that throws at once is a refusal like one that rejects later.
        Promise.resolve()
            .then(() => save(next))
            .then(
                () => {
                    if (mine !== attempt.current) return
                    if (props.value === undefined) setOwn(next)
                    dispatch({ type: 'saved' })
                },
                (error: unknown) => {
                    if (mine !== attempt.current) return
                    refused.current = draft
                    dispatch({ type: 'failed', error: failureOf(error, words) })
                },
            )
    }

    const onMove = (move: EditMove) => {
        refocus.current = true
        if (move === 'cancel') dispatch({ type: 'cancel' })
        else commit(state.draft, false)
    }

    const title = variant === 'title'
    if (state.editing && !disabled) {
        return (
            <InlineEditor
                kind={kind}
                look={variant}
                label={label}
                draft={state.draft}
                onDraftChange={(draft) => dispatch({ type: 'change', draft })}
                options={options}
                saving={state.saving}
                error={state.error}
                selectAll
                placeholder={placeholder}
                weekStartsOn={props.weekStartsOn}
                onMove={onMove}
                onSelect={(choice) => {
                    refocus.current = true
                    dispatch({ type: 'change', draft: choice })
                    commit(choice, false)
                }}
                onLeave={() => {
                    refocus.current = false
                    if (state.saving) return
                    if (blur === 'cancel') dispatch({ type: 'cancel' })
                    else commit(state.draft, true)
                }}
                onRefuse={(message, leaving) => {
                    if (leaving && blur === 'cancel') return dispatch({ type: 'cancel' })
                    refused.current = state.draft
                    dispatch({ type: 'failed', error: message })
                }}
                words={words}
                className={className}
            />
        )
    }

    const empty = value === null || value === ''
    const shown = empty ? (placeholder ?? words.empty) : display !== undefined ? display(value) : shownValue(value, kind, options, locale)
    const text = (
        <span
            className={cn(
                'min-w-0 flex-1',
                kind === 'multiline' ? 'break-words whitespace-pre-wrap' : title ? 'break-words' : 'truncate',
                (kind === 'number' || kind === 'time') && 'tabular-nums',
                empty && 'text-muted-foreground',
            )}
        >
            {shown}
        </span>
    )
    // A field is boxed as its editor is; a title has no box, only the rule its editor draws under it, so it stays in its place.
    const look = cn(
        'flex min-w-0 items-center gap-2 text-left',
        title
            ? 'w-fit max-w-full border-b-2 border-transparent py-0.5 font-heading text-page-title text-page-title-ink'
            : 'min-h-(--density-control) w-full rounded-control border border-transparent px-2.5 py-1 text-sm max-md:min-h-finger',
        kind === 'multiline' && 'items-start',
        className,
    )
    if (disabled) {
        return (
            <span data-slot="inline-edit" className={look}>
                {text}
            </span>
        )
    }
    return (
        <button
            ref={button}
            type="button"
            data-slot="inline-edit"
            onClick={start}
            onKeyDown={(event) => {
                if (event.key !== 'F2') return
                event.preventDefault()
                start()
            }}
            className={cn(
                look,
                'group/inline-edit cursor-text outline-none hover:border-input focus-visible:border-ring',
                !title && 'hover:bg-hover focus-visible:ring-1 focus-visible:ring-ring',
            )}
        >
            {text}
            <PencilIcon
                aria-hidden
                className={cn(
                    'shrink-0 text-muted-foreground opacity-0 group-hover/inline-edit:opacity-100 pointer-coarse:opacity-100',
                    title ? 'size-4' : 'size-3.5',
                    kind === 'multiline' && 'mt-0.5',
                )}
            />
            <span className="sr-only">
                {words.edit} {label}
            </span>
        </button>
    )
}

export interface InlineValueProps {
    /** The value, such as one that the app calculates and that a person does not set. */
    children: ReactNode
    className?: string
}

/**
 * A value that nobody edits. It has the same place and type as the value in an `InlineEdit` field.
 * Thus it aligns with the editable rows around it, as in a `DescriptionList` of a record's
 * settings.
 */
export function InlineValue({ children, className }: InlineValueProps) {
    return (
        <span
            data-slot="inline-edit-value"
            className={cn(
                'flex min-h-(--density-control) w-full min-w-0 items-center rounded-control border border-transparent px-2.5 py-1 text-left text-sm max-md:min-h-finger',
                className,
            )}
        >
            <span className="min-w-0 flex-1 truncate">{children}</span>
        </span>
    )
}

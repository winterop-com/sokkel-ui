'use client'

import { CornerDownLeft, Plus } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode, type Ref } from 'react'

import { useWords } from '../lib/words'
import { cn } from '../lib/cn'
import { composing } from '../lib/keys'
import { ISSUE_WITHIN_EDGE } from '../lib/issue-edge'
import { failureOf } from '../lib/edit'
import { IssueMark, type IssueWords } from './IssueMark'
import { Input } from './ui/input'
import { Spinner } from './ui/spinner'
import { QUICK_ADD_PART } from './QuickAdd.shared'

export { QUICK_ADD_PART, QUICK_ADD_WORDS } from './QuickAdd.shared'

/** The words of a quick add, in English unless an app gives its own. */
export interface QuickAddWords extends IssueWords {
    /** The button at the field's end that adds the typed text, for a person who does not have an Enter key ready. */
    add: string
    /** The spinner's name while an add runs. */
    adding: string
    /** The text of a refused add when the app's error has no message. */
    failed: string
    /** The placeholder of the empty field, unless `placeholder` gives it. */
    placeholder: string
}

export interface QuickAddProps {
    /**
     * Adds the typed text, trimmed. If it returns a promise, the field is pending until the promise
     * settles, and the text is read-only with a spinner. When the promise resolves, the field
     * empties for the next text. If it rejects, the text stays, and the mark at the field's end
     * shows the rejection's message.
     */
    onAdd: (text: string) => void | Promise<void>
    /** Checks the text before the add. A returned message refuses it, as a rejection does. */
    validate?: (text: string) => string | null | undefined
    /** The field's placeholder, which is also its name for a screen reader. */
    placeholder?: string
    /** The icon at the field's start. The default is a plus. */
    icon?: ReactNode
    disabled?: boolean
    /** The text, when the app controls it with `onValueChange`. Without it, the field keeps its own text from `defaultValue`. */
    value?: string
    defaultValue?: string
    onValueChange?: (text: string) => void
    /** The state at the start, for a static view in a story: an add that runs, or one that was refused with a message. */
    defaultState?: { adding?: boolean; error?: string }
    /** The text input itself, so that a command in a different place can move the focus to it. */
    inputRef?: Ref<HTMLInputElement>
    words?: Partial<QuickAddWords>
    className?: string
}

/**
 * The field at the top of a list that adds a row. A person types a text and presses Enter, and the
 * field empties for the next one. While the promise of the app's `onAdd` runs, the text stays,
 * read-only, with a spinner. If the promise rejects, the text stays, and the issue mark at the
 * field's end opens immediately with the reason. Typing clears it.
 *
 * Escape empties the field, and then moves the focus out of it. A button at the end adds the typed
 * text without Enter. The field looks like `SearchField`, with an icon before the text, so that the
 * two agree side by side in a toolbar.
 */
export function QuickAdd({
    onAdd,
    validate,
    placeholder: givenPlaceholder,
    icon,
    disabled = false,
    value,
    defaultValue = '',
    onValueChange,
    defaultState,
    inputRef,
    words: given,
    className,
}: QuickAddProps) {
    const words = useWords(QUICK_ADD_PART, given)
    const placeholder = givenPlaceholder ?? words.placeholder
    const [own, setOwn] = useState(defaultValue)
    const text = value ?? own
    const [adding, setAdding] = useState(defaultState?.adding === true)
    const [error, setError] = useState<string | null>(defaultState?.error ?? null)
    // A refusal opens its mark at once, so it is read without a second press; typing closes it.
    const [markOpen, setMarkOpen] = useState(error !== null)
    useEffect(() => setMarkOpen(error !== null), [error])
    const attempt = useRef(0)

    const setText = (next: string) => {
        if (value === undefined) setOwn(next)
        onValueChange?.(next)
    }

    const add = () => {
        const wanted = text.trim()
        if (wanted === '' || adding || disabled) return
        const refusal = validate?.(wanted) ?? null
        if (refusal !== null && refusal !== '') return setError(refusal)
        setError(null)
        const mine = ++attempt.current
        let result: void | Promise<void>
        try {
            result = onAdd(wanted)
        } catch (thrown) {
            return setError(failureOf(thrown, words))
        }
        const pending = result as PromiseLike<void> | undefined
        if (typeof pending?.then !== 'function') return setText('')
        setAdding(true)
        Promise.resolve(pending).then(
            () => {
                if (mine !== attempt.current) return
                setAdding(false)
                setText('')
            },
            (thrown: unknown) => {
                if (mine !== attempt.current) return
                setAdding(false)
                setError(failureOf(thrown, words))
            },
        )
    }

    return (
        <label
            data-slot="quick-add"
            aria-busy={adding || undefined}
            className={cn(
                'relative flex h-(--density-control) min-w-0 items-center gap-2 rounded-control border border-input bg-field px-2.5 text-sm transition-colors focus-within:border-ring focus-within:ring-1 focus-within:ring-ring max-md:min-h-finger',
                error !== null && ['pr-9', ISSUE_WITHIN_EDGE.critical],
                className,
            )}
        >
            {icon ?? <Plus className="size-4 shrink-0 text-faint" aria-hidden />}
            <Input
                bare
                ref={inputRef}
                value={text}
                placeholder={placeholder}
                aria-label={placeholder}
                aria-invalid={error !== null || undefined}
                readOnly={adding}
                disabled={disabled}
                autoComplete="off"
                className="flex-1 placeholder:text-faint"
                onChange={(event) => {
                    setError(null)
                    setText(event.target.value)
                }}
                onKeyDown={(event) => {
                    if (composing(event)) return
                    if (event.key === 'Enter') {
                        event.preventDefault()
                        add()
                    } else if (event.key === 'Escape' && !adding) {
                        if (text === '') return event.currentTarget.blur()
                        event.preventDefault()
                        setError(null)
                        setText('')
                    }
                }}
            />
            {adding ? (
                <Spinner className="size-3.5 shrink-0 text-muted-foreground" aria-label={words.adding} />
            ) : error !== null ? (
                <IssueMark issues={[{ tone: 'critical', text: error }]} open={markOpen} onOpenChange={setMarkOpen} words={words} />
            ) : (
                text.trim() !== '' && (
                    <button
                        type="button"
                        aria-label={words.add}
                        title={words.add}
                        disabled={disabled}
                        className="flex size-5 items-center justify-center rounded-sm text-faint hover:text-foreground"
                        onClick={add}
                    >
                        <CornerDownLeft className="size-3.5" aria-hidden />
                    </button>
                )
            )}
        </label>
    )
}

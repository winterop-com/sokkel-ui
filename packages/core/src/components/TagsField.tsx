'use client'

import { useId, useRef, useState, type KeyboardEvent } from 'react'

import { cn } from '../lib/cn'
import { composing } from '../lib/keys'
import { POPUP } from '../lib/popup'
import { useWords } from '../lib/words'
import { Chip } from './Chip'
import { Field, type FieldProps, type FieldWords } from './Field'
import { describedBy, shutBy } from './Field.shared'
import { addTags, markAfter, TAGS_FIELD_PART } from './TagsField.shared'

export { TAGS_FIELD_MESSAGES, TAGS_FIELD_PART, TAGS_FIELD_WORDS } from './TagsField.shared'

export interface TagsFieldWords extends FieldWords {
    /** The name of the remove button of a tag. It gets the tag. */
    remove: (tag: string) => string
    /** The message when a typed tag is already in the field. It gets the tag. */
    duplicate: (tag: string) => string
    /** The message when the field has its maximum number of tags. It gets that number. */
    full: (count: number) => string
    /** The name of the list of suggestions under the input. */
    suggestions: string
}

export interface TagsFieldProps extends Omit<FieldProps, 'children' | 'words'> {
    /** The tags, when the app controls them with `onValueChange`. */
    value?: readonly string[]
    /** The tags at the start, when there is no `value`. */
    defaultValue?: readonly string[]
    onValueChange?: (tags: string[]) => void
    /** The tags to suggest under the input. While the user types, it shows those that contain the text and are not in the field yet. */
    suggestions?: readonly string[]
    /** The maximum number of tags. */
    max?: number
    /** Changes the typed text into a tag, for example to trim it or to make it lower case. The default trims the text. */
    normalize?: (text: string) => string
    placeholder?: string
    disabled?: boolean
    words?: Partial<TagsFieldWords>
}

/** How many suggestions the list shows at most. */
const SHOWN = 6

/**
 * A field for several short values, each shown as a chip. Enter or a comma changes the typed text
 * into a tag. Backspace in an empty input removes the last tag, and each chip has its own remove
 * button.
 *
 * While the user types, the suggestions that contain the text show under the input, in the same
 * popup as every list of choices. The arrow keys move through them and stop at the ends. Home and
 * End go to the first and the last, and Enter adds the highlighted one. A tag that is already in
 * the field, or one above `max`, is not added, and the field shows why.
 */
export function TagsField({
    value,
    defaultValue = [],
    onValueChange,
    suggestions = [],
    max,
    normalize = (text) => text.trim(),
    placeholder,
    disabled: off = false,
    words: given,
    error,
    issues,
    ...field
}: TagsFieldProps) {
    const words = useWords(TAGS_FIELD_PART, given)
    const disabled = off || shutBy(field.reason)
    const [own, setOwn] = useState<readonly string[]>(defaultValue)
    const tags = value ?? own
    const [text, setText] = useState('')
    const [refused, setRefused] = useState<string | null>(null)
    const [marked, setMarked] = useState(-1)
    const input = useRef<HTMLInputElement>(null)
    const list = useId()

    const typed = normalize(text).toLowerCase()
    const offered =
        typed === '' ? [] : suggestions.filter((one) => one.toLowerCase().includes(typed) && !tags.includes(one)).slice(0, SHOWN)

    const change = (next: string[]) => {
        if (value === undefined) setOwn(next)
        onValueChange?.(next)
    }
    const add = (...raws: string[]) => {
        const { next, refused: left } = addTags(tags, raws, normalize, max)
        if (next.length > tags.length) change(next)
        setRefused(left === null ? null : left.kind === 'duplicate' ? words.duplicate(left.tag) : words.full(left.max))
        setText('')
        setMarked(-1)
    }
    const remove = (tag: string) => {
        change(tags.filter((one) => one !== tag))
        setRefused(null)
        input.current?.focus()
    }

    const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        // A key that ends a word an input method is composing belongs to the composition.
        if (composing(event)) return
        const next = markAfter(event.key, marked, offered.length)
        if (next !== undefined) {
            event.preventDefault()
            setMarked(next)
        } else if (event.key === 'Enter' || event.key === ',') {
            if (text.trim() === '' && marked < 0) return
            event.preventDefault()
            add(marked >= 0 && marked < offered.length ? offered[marked] : text)
        } else if (event.key === 'Backspace' && text === '' && tags.length > 0) {
            change(tags.slice(0, -1))
        } else if (event.key === 'Escape' && offered.length > 0) {
            event.preventDefault()
            setText('')
        }
    }

    return (
        <Field {...field} error={error ?? refused} issues={issues} words={words}>
            <div className="relative">
                <div
                    data-slot="tags-frame"
                    onPointerDown={(event) => {
                        if (event.target === event.currentTarget) {
                            event.preventDefault()
                            input.current?.focus()
                        }
                    }}
                    className={cn(
                        'flex min-h-(--density-control) w-full min-w-0 cursor-text flex-wrap items-center gap-1 rounded-control border border-input bg-field px-1.5 py-1 transition-colors focus-within:border-ring focus-within:ring-1 focus-within:ring-ring max-md:min-h-finger',
                        disabled && 'cursor-not-allowed opacity-disabled',
                        (error ?? refused) !== null && (error ?? refused) !== undefined && 'border-critical/80',
                    )}
                >
                    {tags.map((tag) => (
                        <Chip key={tag} onRemove={disabled ? undefined : () => remove(tag)} words={{ remove: words.remove }}>
                            {tag}
                        </Chip>
                    ))}
                    <input
                        ref={input}
                        id={field.id}
                        value={text}
                        disabled={disabled}
                        placeholder={tags.length === 0 ? placeholder : undefined}
                        role="combobox"
                        aria-expanded={offered.length > 0}
                        aria-controls={list}
                        aria-autocomplete="list"
                        aria-activedescendant={marked >= 0 && marked < offered.length ? `${list}-${String(marked)}` : undefined}
                        aria-required={field.required || undefined}
                        aria-describedby={describedBy(field.id, {
                            ...field,
                            issuesBelow:
                                field.issuePlacement === 'below' &&
                                (((error ?? refused) !== null && (error ?? refused) !== undefined) || (issues ?? []).length > 0),
                        })}
                        onChange={(event) => {
                            const next = event.target.value
                            if (next.includes(',')) {
                                add(...next.split(',').slice(0, -1))
                                setText(next.split(',').at(-1) ?? '')
                            } else setText(next)
                            setRefused(null)
                            setMarked(-1)
                        }}
                        onKeyDown={onKeyDown}
                        onBlur={() => {
                            if (text.trim() !== '') add(text)
                        }}
                        className="h-6 min-w-24 flex-1 bg-transparent px-1 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
                    />
                </div>
                {offered.length > 0 && (
                    <ul
                        id={list}
                        role="listbox"
                        aria-label={words.suggestions}
                        data-slot="tags-suggestions"
                        className={cn(POPUP, 'absolute inset-x-0 top-full z-popover mt-1 p-1')}
                    >
                        {offered.map((one, index) => (
                            <li
                                key={one}
                                id={`${list}-${String(index)}`}
                                role="option"
                                aria-selected={index === marked}
                                onPointerMove={() => setMarked(index)}
                                onPointerDown={(event) => {
                                    event.preventDefault()
                                    add(one)
                                }}
                                className={cn(
                                    'flex min-h-(--density-control) cursor-default items-center rounded-md px-1.5 py-0.5 text-sm select-none max-md:min-h-finger',
                                    index === marked && 'bg-accent text-accent-foreground',
                                )}
                            >
                                {one}
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </Field>
    )
}

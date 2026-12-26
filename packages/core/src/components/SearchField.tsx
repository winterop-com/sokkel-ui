'use client'

import { Search, X } from 'lucide-react'
import { useRef, type AriaAttributes, type ComponentProps, type Ref } from 'react'

import { useWords } from '../lib/words'
import { useShortcuts } from '../hooks/use-shortcuts'
import { cn } from '../lib/cn'
import { Input } from './ui/input'
import { SEARCH_FIELD_PART } from './SearchField.shared'

export { SEARCH_FIELD_PART, SEARCH_FIELD_WORDS } from './SearchField.shared'

/** The words of a search field. */
export interface SearchFieldWords {
    clear: string
    /** The text in the empty field, when there is no `placeholder`. */
    placeholder: string
}

/** A `data-*` attribute, which goes to the text input unchanged. */
export type SearchFieldDataAttributes = { [name: `data-${string}`]: string | number | boolean | undefined }

/** More props for the text input: its id, role and handlers, and any `aria-*` or `data-*` attribute. */
export type SearchFieldInputProps = Pick<
    ComponentProps<'input'>,
    'id' | 'role' | 'autoComplete' | 'onClick' | 'onFocus' | 'onBlur' | 'onKeyDown'
> &
    AriaAttributes &
    SearchFieldDataAttributes

export interface SearchFieldProps {
    value: string
    onValueChange: (value: string) => void
    /** The hint in the empty field. The default is "Search", because the page around it tells what it searches. */
    placeholder?: string
    /**
     * The name of the field for assistive technology and in the shortcuts dialog. An example is
     * "Search jobs" where the placeholder stays "Search". The default is the placeholder.
     */
    label?: string
    /** Disables typing, the clear button and the `/` key, and dims the field. */
    disabled?: boolean
    /**
     * Whether `/` moves the focus to this field. `useShortcuts` binds the key to this field's own
     * input, without a selector, and the shortcuts dialog lists it by `label`. Use it for only one
     * field on a page. If the app itself handles `/`, set it to false.
     */
    shortcut?: boolean
    className?: string
    words?: Partial<SearchFieldWords>
    /** The text input itself, for a part built on the field that moves the focus to it. */
    inputRef?: Ref<HTMLInputElement>
    /**
     * More props for the text input, for a part built on the field, such as a search with results
     * that open under it. They are its role and state, its handlers, and any `aria-*` or `data-*`
     * attribute, such as a mark with which an app finds the box. A key handler that calls
     * `preventDefault` stops the field's own Escape.
     */
    inputProps?: SearchFieldInputProps
}

/**
 * The library's search box. It has an icon, the text, and a clear button when there is text. The
 * `/` key moves the focus to it from anywhere on the page. Escape clears the field, and the next
 * Escape leaves it.
 *
 * `label` names the field where the placeholder is only "Search", as on a page that already tells
 * what the field searches. The `/` key is a binding on the field's own input, so the box needs no
 * mark for it. An app that must find the box can use `[data-slot=search-field] input`, or add a
 * `data-*` attribute to the input through `inputProps`.
 *
 * On focus, the single border changes its color. There is no ring outside it, so a field with the
 * focus shows one outline and not two.
 */
export function SearchField({
    value,
    onValueChange,
    placeholder: givenPlaceholder,
    label,
    disabled = false,
    shortcut = true,
    className,
    words: given,
    inputRef,
    inputProps,
}: SearchFieldProps) {
    const words = useWords(SEARCH_FIELD_PART, given)
    const placeholder = givenPlaceholder ?? words.placeholder
    const name = label ?? placeholder
    const input = useRef<HTMLInputElement | null>(null)
    const { onKeyDown, ...rest } = inputProps ?? {}

    useShortcuts(shortcut ? [{ id: 'search', key: '/', label: name, disabled, run: () => input.current?.focus() }] : [], [
        shortcut,
        name,
        disabled,
    ])

    return (
        <label
            data-slot="search-field"
            data-disabled={disabled || undefined}
            className={cn(
                'flex h-(--density-control) min-w-0 items-center gap-2 rounded-control border border-input bg-field px-2.5 text-sm transition-colors focus-within:border-ring focus-within:ring-1 focus-within:ring-ring max-md:min-h-finger data-disabled:cursor-not-allowed data-disabled:opacity-disabled',
                className,
            )}
        >
            <Search className="size-4 shrink-0 text-faint" aria-hidden />
            <Input
                bare
                aria-label={name}
                {...rest}
                ref={(node) => {
                    input.current = node
                    if (typeof inputRef === 'function') inputRef(node)
                    else if (inputRef) inputRef.current = node
                }}
                type="search"
                value={value}
                placeholder={placeholder}
                disabled={disabled}
                className="flex-1 placeholder:text-faint disabled:cursor-not-allowed [&::-webkit-search-cancel-button]:hidden"
                onChange={(event) => onValueChange(event.target.value)}
                onKeyDown={(event) => {
                    onKeyDown?.(event)
                    if (event.defaultPrevented || event.key !== 'Escape') return
                    if (value === '') event.currentTarget.blur()
                    else onValueChange('')
                }}
            />
            {value !== '' && !disabled ? (
                <button
                    type="button"
                    aria-label={words.clear}
                    title={words.clear}
                    className="flex size-5 items-center justify-center rounded-sm text-faint hover:text-foreground"
                    onClick={() => {
                        onValueChange('')
                        input.current?.focus()
                    }}
                >
                    <X className="size-3.5" aria-hidden />
                </button>
            ) : (
                shortcut && !disabled && <kbd className="font-mono text-xs text-faint">/</kbd>
            )}
        </label>
    )
}

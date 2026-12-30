'use client'

import { X } from 'lucide-react'
import { useId, useRef, useState, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import { ISSUE_WITHIN_EDGE } from '../lib/issue-edge'
import { composing } from '../lib/keys'
import { useWords } from '../lib/words'
import { IssueMark, type Issue, type IssueWords } from './IssueMark'
import { worst } from './IssueMark.shared'
import { PersonAvatar } from './PersonAvatar'
import { Input } from './ui/input'
import { ADDRESS_INPUT_PART, isAddress, parseAddresses, splitRecipients, suggestContacts } from './AddressInput.shared'

export {
    ADDRESS_INPUT_MESSAGES,
    ADDRESS_INPUT_PART,
    ADDRESS_INPUT_WORDS,
    isAddress,
    parseAddresses,
    suggestContacts,
} from './AddressInput.shared'

/** One recipient: the address, and the optional name that shows in its place. */
export interface Address {
    address: string
    name?: string
}

/** A person that the field suggests while the user types an address: the name, the address and the picture. */
export interface Contact {
    name: string
    address: string
    /** The person's picture. It replaces the initials after it loads. */
    picture?: string
}

export interface AddressInputWords extends IssueWords {
    placeholder: string
    /** The name of the contact list under the field. */
    suggestions: string
    remove: (who: string) => string
    invalid: string
    /** The field's issue when some addresses do not have the form of an address. */
    issue: (count: number) => string
    removeInvalid: string
}

export interface AddressInputProps {
    value: readonly Address[]
    onValueChange: (value: Address[]) => void
    /** The id of the text input, for the label of a `Field`. */
    id?: string
    /** A short label inside the field before the chips: `To`, `Cc`. */
    label?: ReactNode
    bare?: boolean
    /**
     * People that the app knows. While the user types, the field offers those that match. A choice adds the
     * person's address with the name.
     */
    contacts?: readonly Contact[]
    /** Text that is already typed at the first render, as in a draft that opens again in the middle of a word. */
    defaultText?: string
    /** Whether an address is acceptable. The field marks a chip that is not. */
    valid?: (address: string) => boolean
    autoFocus?: boolean
    /** Issues in addition to the field's own, such as an address that a server refuses. */
    issues?: readonly Issue[]
    /** Whether the message of the issue mark is open. The issue count of a form can open it. */
    issueOpen?: boolean
    onIssueOpenChange?: (open: boolean) => void
    className?: string
    words?: Partial<AddressInputWords>
}

/**
 * A field for the recipients of a message, with a chip for each one. The user types the next recipient in the
 * text after the chips. Enter, a comma, a semicolon or a move out of the field turns the text into chips. A
 * paste of several addresses makes several chips. Backspace in the empty text removes the last chip, so the
 * remove button of a chip is not in the tab order.
 *
 * A chip shows the name if there is one, and the address on hover. The field marks a chip that does not have
 * the form of an address. Then the field shows the library's issue mark at its end. The mark names the wrong
 * addresses and offers to remove them, together with any `issues` from the app, such as a server's refusal.
 * The form shows the count beside its submit button with `IssueCount`, and the field never adds a message
 * below itself.
 *
 * `bare` removes the field's own frame and leaves the rule under its row. Use it for a form with rules
 * between its rows, such as a message editor.
 *
 * With `contacts`, the field lists the people who match the typed text, with the best match first. Each one
 * shows a picture, a name and an address. The arrow keys move through the list, Enter or Tab takes the marked
 * person, and Escape closes the list. A press on a person also takes that person. The field holds only
 * addresses, so the user can always type a full address that no contact has.
 */
export function AddressInput({
    value,
    onValueChange,
    id,
    label,
    bare = false,
    contacts = [],
    defaultText = '',
    valid = isAddress,
    autoFocus = false,
    issues: extra = [],
    issueOpen,
    onIssueOpenChange,
    className,
    words: given,
}: AddressInputProps) {
    const words = useWords(ADDRESS_INPUT_PART, given)
    const [draft, setDraft] = useState(defaultText)
    const [marked, setMarked] = useState(-1)
    const [closed, setClosed] = useState(false)
    const input = useRef<HTMLInputElement>(null)
    const list = useId()
    const offered = closed ? [] : suggestContacts(contacts, draft, value)
    const wrong = value.filter((entry) => !valid(entry.address))
    const issues: Issue[] = [
        ...(wrong.length === 0
            ? []
            : [
                  {
                      tone: 'critical' as const,
                      text: words.issue(wrong.length),
                      detail: wrong.map((entry) => entry.address).join(', '),
                      actions: [
                          { label: words.removeInvalid, onClick: () => onValueChange(value.filter((entry) => valid(entry.address))) },
                      ],
                  },
              ]),
        ...extra,
    ]
    const tone = worst(issues)
    const type = (text: string) => {
        setDraft(text)
        setMarked(-1)
        setClosed(false)
    }
    const commit = (text: string) => {
        const added = parseAddresses(text)
        type('')
        if (added.length > 0) onValueChange([...value, ...added])
    }
    const pick = (contact: Contact) => {
        type('')
        onValueChange([...value, { address: contact.address, name: contact.name }])
    }
    const choice = marked >= 0 && marked < offered.length ? offered[marked] : undefined
    return (
        <div className={cn('relative min-w-0', bare && 'border-b border-border', className)}>
            <div
                data-slot="address-input"
                className={cn(
                    'flex min-h-(--density-control) min-w-0 cursor-text flex-wrap items-center gap-1 text-sm max-md:min-h-finger',
                    bare
                        ? 'py-1'
                        : 'rounded-control border border-input bg-field px-1.5 py-1 transition-colors focus-within:border-ring focus-within:ring-1 focus-within:ring-ring',
                    tone !== null && cn('pr-9', !bare && ISSUE_WITHIN_EDGE[tone]),
                )}
                onClick={() => input.current?.focus()}
            >
                {label !== undefined && <span className="shrink-0 pr-1.5 pl-1 text-muted-foreground">{label}</span>}
                {value.map((entry, index) => {
                    const bad = !valid(entry.address)
                    const shown = entry.name ?? entry.address
                    return (
                        <span
                            key={`${entry.address}-${index}`}
                            title={bad ? `${entry.address}: ${words.invalid}` : entry.address}
                            className={cn(
                                'inline-flex h-(--density-control-xs) max-w-full min-w-0 items-center gap-1 rounded-control pr-0.5 pl-2 text-xs',
                                bad
                                    ? 'bg-destructive/10 text-destructive ring-1 ring-destructive/40'
                                    : 'bg-secondary text-secondary-foreground',
                            )}
                        >
                            <span className="truncate">{shown}</span>
                            <button
                                type="button"
                                tabIndex={-1}
                                aria-label={words.remove(shown)}
                                className="flex size-5 shrink-0 items-center justify-center rounded-mini text-muted-foreground hover:bg-foreground/10 hover:text-foreground"
                                onClick={(event) => {
                                    event.stopPropagation()
                                    onValueChange(value.filter((_, at) => at !== index))
                                    input.current?.focus()
                                }}
                            >
                                <X className="size-3" aria-hidden />
                            </button>
                        </span>
                    )
                })}
                <Input
                    bare
                    ref={input}
                    id={id}
                    type="text"
                    inputMode="email"
                    autoComplete="off"
                    autoFocus={autoFocus}
                    value={draft}
                    placeholder={value.length === 0 ? words.placeholder : undefined}
                    aria-label={id !== undefined ? undefined : typeof label === 'string' ? label : words.placeholder}
                    aria-invalid={tone === 'critical' || undefined}
                    role={contacts.length > 0 ? 'combobox' : undefined}
                    aria-expanded={contacts.length > 0 ? offered.length > 0 : undefined}
                    aria-controls={offered.length > 0 ? list : undefined}
                    aria-autocomplete={contacts.length > 0 ? 'list' : undefined}
                    aria-activedescendant={choice === undefined ? undefined : `${list}-${String(marked)}`}
                    className="h-(--density-control-xs) min-w-24 flex-1 px-1 placeholder:text-faint"
                    onChange={(event) => {
                        const text = event.target.value
                        if (splitRecipients(text, true).length > 1) commit(text)
                        else type(text)
                    }}
                    onKeyDown={(event) => {
                        if (composing(event)) return
                        if (offered.length > 0 && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
                            event.preventDefault()
                            const step = event.key === 'ArrowDown' ? 1 : -1
                            setMarked((at) => (at < 0 && step < 0 ? offered.length - 1 : (at + step + offered.length) % offered.length))
                        } else if (choice !== undefined && (event.key === 'Enter' || event.key === 'Tab')) {
                            event.preventDefault()
                            pick(choice)
                        } else if (event.key === 'Escape' && offered.length > 0) {
                            event.preventDefault()
                            event.stopPropagation()
                            setClosed(true)
                        } else if (event.key === 'Enter' && draft.trim() !== '') {
                            event.preventDefault()
                            commit(draft)
                        } else if (event.key === 'Backspace' && draft === '' && value.length > 0) {
                            event.preventDefault()
                            const last = value[value.length - 1]
                            onValueChange(value.slice(0, -1))
                            type(last.address)
                        }
                    }}
                    onPaste={(event) => {
                        const text = event.clipboardData.getData('text/plain')
                        if (!/[,;\n]/.test(text)) return
                        event.preventDefault()
                        commit(draft + text)
                    }}
                    onBlur={() => commit(draft)}
                />
            </div>
            {offered.length > 0 && (
                <ul
                    id={list}
                    role="listbox"
                    aria-label={words.suggestions}
                    data-slot="address-suggestions"
                    className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-control border border-border bg-popover p-1 text-sm text-popover-foreground shadow-pop"
                >
                    {offered.map((contact, index) => (
                        <li
                            key={contact.address}
                            id={`${list}-${String(index)}`}
                            role="option"
                            aria-selected={index === marked}
                            onPointerDown={(event) => {
                                event.preventDefault()
                                pick(contact)
                                input.current?.focus()
                            }}
                            onPointerMove={() => setMarked(index)}
                            className={cn(
                                'flex min-w-0 cursor-pointer items-center gap-2 rounded-mini px-2 py-1.5',
                                index === marked && 'bg-hover',
                            )}
                        >
                            <span aria-hidden className="flex shrink-0">
                                <PersonAvatar name={contact.name} image={contact.picture} size="sm" />
                            </span>
                            <span className="min-w-0 truncate">{contact.name}</span>
                            <span className="ml-auto min-w-0 shrink truncate pl-2 text-xs text-muted-foreground">{contact.address}</span>
                        </li>
                    ))}
                </ul>
            )}
            <IssueMark issues={issues} open={issueOpen} onOpenChange={onIssueOpenChange} words={words} className="top-1 bottom-auto my-0" />
        </div>
    )
}

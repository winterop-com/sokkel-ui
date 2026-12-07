import { X } from 'lucide-react'
import { useId, useRef, useState, type ReactNode } from 'react'

import { cn } from '../lib/cn'
import { ISSUE_WITHIN_EDGE } from '../lib/issue-edge'
import { useWords, type WordMessages, type WordsPart } from '../lib/words'
import { ISSUE_PART, ISSUE_WORDS, IssueMark, worst, type Issue, type IssueWords } from './IssueMark'
import { PersonAvatar } from './PersonAvatar'
import { Input } from './ui/input'

/** One recipient: the address, and the name to show in its place when there is one. */
export interface Address {
    address: string
    name?: string
}

/** Someone the field suggests as the address is typed: their name, their address and their picture. */
export interface Contact {
    name: string
    address: string
    /** Their picture, drawn over their initials once it has loaded. */
    picture?: string
}

export interface AddressInputWords extends IssueWords {
    placeholder: string
    /** The list of contacts offered under the field. */
    suggestions: string
    remove: (who: string) => string
    invalid: string
    /** The field's issue when addresses are not shaped like addresses. */
    issue: (count: number) => string
    removeInvalid: string
}

export const ADDRESS_INPUT_WORDS: AddressInputWords = {
    placeholder: 'Add people',
    suggestions: 'Suggestions',
    remove: (who) => `Remove ${who}`,
    invalid: 'Not an email address',
    issue: (count) =>
        count === 1 ? '1 address is not an email address' : `${count.toLocaleString('en-US')} addresses are not email addresses`,
    removeInvalid: 'Remove them',
    ...ISSUE_WORDS,
}

/** Where a catalog holds an address input's words, and the arguments its phrases name. */
export const ADDRESS_INPUT_PART: WordsPart<AddressInputWords> = {
    id: 'addressInput',
    words: ADDRESS_INPUT_WORDS,
    args: { remove: 'who', issue: 'count' },
    from: [ISSUE_PART],
}

/** An address input's phrases as ICU messages in English, for the catalog. */
export const ADDRESS_INPUT_MESSAGES: WordMessages<AddressInputWords> = {
    remove: 'Remove {who}',
    issue: '{count, plural, =1 {1 address is not an email address} other {# addresses are not email addresses}}',
}

/** What an address may hold on either side of its `@`: no spaces and none of `@<>,;`. */
const ADDRESS_PART = /^[^\s@<>,;]+$/

/** Whether the text is shaped like an email address. */
export function isAddress(text: string): boolean {
    const at = text.indexOf('@')
    const domain = text.slice(at + 1)
    return at > 0 && ADDRESS_PART.test(text.slice(0, at)) && ADDRESS_PART.test(domain) && domain.slice(1, -1).includes('.')
}

/**
 * A recipient written `Name <address>` or `"Name" <address>`: its name, untrimmed, and its address;
 * null for text of another shape.
 */
function namedAddress(part: string): { name: string; address: string } | null {
    const open = part.indexOf('<')
    const address = part.slice(open + 1, -1)
    if (open < 0 || !part.endsWith('>') || address === '' || address.includes('>')) return null
    let name = part.slice(0, open)
    if (name.startsWith('"')) name = name.slice(1)
    name = name.trimEnd()
    if (name.endsWith('"')) name = name.slice(0, -1)
    return name.includes('"') ? null : { name, address }
}

/** The recipients in pasted or typed text, separated by commas, semicolons or line breaks; `Name <address>` keeps the name. */
export function parseAddresses(text: string): Address[] {
    return text
        .split(/[,;\n]+/)
        .map((part) => part.trim())
        .filter((part) => part !== '')
        .map((part) => {
            const named = namedAddress(part)
            if (named === null) return { address: part }
            const name = named.name.trim()
            return name === '' ? { address: named.address.trim() } : { address: named.address.trim(), name }
        })
}

/** How many contacts the field offers at most. */
const OFFERED = 6

/**
 * The contacts that match typed text, best first: a name that starts with it, then a word of the
 * name, then an address, then any that holds it. Case is ignored, and an address in the field
 * already is not offered again.
 */
export function suggestContacts(contacts: readonly Contact[], text: string, taken: readonly Address[] = [], max = OFFERED): Contact[] {
    const term = text.trim().toLowerCase()
    if (term === '') return []
    const held = new Set(taken.map((entry) => entry.address.toLowerCase()))
    const rank = (contact: Contact): number => {
        const name = contact.name.toLowerCase()
        const address = contact.address.toLowerCase()
        if (name.startsWith(term)) return 0
        if (name.split(/\s+/).some((word) => word.startsWith(term))) return 1
        if (address.startsWith(term)) return 2
        return name.includes(term) || address.includes(term) ? 3 : -1
    }
    return contacts
        .filter((contact) => !held.has(contact.address.toLowerCase()))
        .map((contact) => ({ contact, at: rank(contact) }))
        .filter((entry) => entry.at >= 0)
        .sort((a, b) => a.at - b.at)
        .slice(0, max)
        .map((entry) => entry.contact)
}

export interface AddressInputProps {
    value: readonly Address[]
    onValueChange: (value: Address[]) => void
    /** The typing input's id, for a `Field`'s label to name it. */
    id?: string
    /** A short label inside the field before the chips: `To`, `Cc`. */
    label?: ReactNode
    bare?: boolean
    /** People the app knows; typing offers those that match, and picking one adds their address with their name. */
    contacts?: readonly Contact[]
    /** Text already typed on the first render, as a draft reopened mid-word. */
    defaultText?: string
    /** Whether an address is acceptable; a chip that is not is marked. */
    valid?: (address: string) => boolean
    autoFocus?: boolean
    /** Issues beyond the field's own, such as a server's refusal of an address. */
    issues?: readonly Issue[]
    /** Whether the issue mark's message is open, for a form's count to open it. */
    issueOpen?: boolean
    onIssueOpenChange?: (open: boolean) => void
    className?: string
    words?: Partial<AddressInputWords>
}

/**
 * A field of recipients: each one a chip, and the text after them where the next is typed. Enter,
 * a comma, a semicolon or leaving the field turns the text into chips; a paste of several
 * addresses turns into several; Backspace in the empty text takes the last chip back, so a chip's remove button is
 * left out of the tab order.
 *
 * A chip shows the name when there is one, the address on hover, and is marked when the address is
 * not shaped like one. Then the field takes the library's issue mark at its end, saying which
 * addresses are wrong and offering to remove them, with any `issues` the app adds, such as a
 * server's refusal; the form shows the count beside its verb with `IssueCount`, and the field never
 * grows a message under it. `bare` drops the field's own frame, for a form whose rows are divided
 * by rules, such as a message being written.
 *
 * With `contacts`, what is typed offers the people who match under the field, each with their
 * picture, name and address, best match first; the arrow keys move through them, Enter or Tab takes
 * the one marked and Escape closes the list, and a press on one takes it. The field holds only
 * addresses, so an address no contact has is still typed in full.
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
        <div className={cn('relative min-w-0', className)}>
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
                        if (/[,;]/.test(text)) commit(text)
                        else type(text)
                    }}
                    onKeyDown={(event) => {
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

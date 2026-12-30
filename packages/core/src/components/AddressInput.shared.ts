import { ISSUE_WORDS, ISSUE_PART } from './IssueMark.shared'
import type { WordsPart, WordMessages } from '../lib/words'
import type { AddressInputWords, Address, Contact } from './AddressInput'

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

/** Whether the text has the form of an email address. */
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

/**
 * The parts of a text between its commas, semicolons and line breaks. A part that starts with a
 * quoted name keeps the separators in the quotes: `"Berg, Ada" <ada@example.org>`. A quote without
 * its end on the line is a plain character. During typing, it is a name that is not complete.
 */
export function splitRecipients(text: string, typing = false): string[] {
    const parts: string[] = []
    let from = 0
    let blank = true
    for (let at = 0; at < text.length; at += 1) {
        const char = text[at]
        if (char === ',' || char === ';' || char === '\n') {
            parts.push(text.slice(from, at))
            from = at + 1
            blank = true
            continue
        }
        if (char === '"' && blank) {
            let end = at + 1
            while (end < text.length && text[end] !== '"' && text[end] !== '\n') end += 1
            if (text[end] === '"') at = end
            else if (typing) break
        }
        if (char.trim() !== '') blank = false
    }
    parts.push(text.slice(from))
    return parts
}

/**
 * The recipients in pasted or typed text. Commas, semicolons or line breaks separate them, but not
 * inside a quoted name. `Name <address>` keeps the name.
 */
export function parseAddresses(text: string): Address[] {
    return splitRecipients(text)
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
 * The contacts that match the typed text, with the best match first. The order is: a name that
 * starts with the text, a word of the name, an address, then any contact that contains the text.
 * Case has no effect. The result leaves out an address that is already in the field.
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

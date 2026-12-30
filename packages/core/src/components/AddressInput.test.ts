import { describe, expect, test } from 'vitest'

import { isAddress, parseAddresses, suggestContacts, type Contact } from './AddressInput'
import { splitRecipients } from './AddressInput.shared'

describe('recipients typed or pasted as text', () => {
    test('splits on commas, semicolons and line breaks, and drops the blanks', () => {
        expect(parseAddresses('ada@example.org, grace@example.org;\nlinus@example.org,,')).toEqual([
            { address: 'ada@example.org' },
            { address: 'grace@example.org' },
            { address: 'linus@example.org' },
        ])
    })

    test('keeps the name of a named address, quoted or not', () => {
        expect(parseAddresses('Grace <grace@example.org>, "Margaret" <margaret@example.org>, <linus@example.org>')).toEqual([
            { address: 'grace@example.org', name: 'Grace' },
            { address: 'margaret@example.org', name: 'Margaret' },
            { address: 'linus@example.org' },
        ])
    })

    test('keeps a comma or a semicolon in a quoted name', () => {
        expect(parseAddresses('"Berg, Ada" <ada@example.org>; "Holm; Linus" <linus@example.org>, grace@example.org')).toEqual([
            { address: 'ada@example.org', name: 'Berg, Ada' },
            { address: 'linus@example.org', name: 'Holm; Linus' },
            { address: 'grace@example.org' },
        ])
    })

    test('splits after a quote without its end on the line', () => {
        expect(parseAddresses('"ada@example.org, grace@example.org\n"Linus" <linus@example.org>')).toEqual([
            { address: '"ada@example.org' },
            { address: 'grace@example.org' },
            { address: 'linus@example.org', name: 'Linus' },
        ])
    })

    test('holds typed text while a quoted name is open, and splits after it', () => {
        expect(splitRecipients('"Berg, Ada', true)).toHaveLength(1)
        expect(splitRecipients('"Berg, Ada" <ada@example.org>', true)).toHaveLength(1)
        expect(splitRecipients('"Berg, Ada" <ada@example.org>,', true)).toHaveLength(2)
        expect(splitRecipients('ada@example.org,', true)).toHaveLength(2)
    })

    test('an address needs a name, an at and a dotted host', () => {
        expect(isAddress('ada@example.org')).toBe(true)
        expect(isAddress('ada@example')).toBe(false)
        expect(isAddress('ada example.org')).toBe(false)
        expect(isAddress('ada@@example.org')).toBe(false)
    })
})

describe('the contacts offered as an address is typed', () => {
    const contacts: Contact[] = [
        { name: 'Grace', address: 'grace@example.org' },
        { name: 'Ada', address: 'ada@example.org' },
        { name: 'Margaret', address: 'mh@example.org' },
        { name: 'Tidevann scheduler', address: 'scheduler@tidevann.example.org' },
    ]
    const names = (text: string, taken: { address: string }[] = []) => suggestContacts(contacts, text, taken).map((one) => one.name)

    test('offers nothing for nothing typed', () => {
        expect(names('  ')).toEqual([])
    })

    test('ranks a name that starts with the text, then a word of it, then an address, then any match', () => {
        expect(names('SCH')).toEqual(['Tidevann scheduler'])
        expect(names('mh')).toEqual(['Margaret'])
        expect(names('a')).toEqual(['Ada', 'Grace', 'Margaret', 'Tidevann scheduler'])
    })

    test('leaves out an address in the field already, whatever its case', () => {
        expect(names('a', [{ address: 'ADA@example.org' }])).not.toContain('Ada')
    })
})

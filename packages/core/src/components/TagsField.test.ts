import { describe, expect, it } from 'vitest'

import { addTags } from './TagsField.shared'

const trim = (text: string) => text.trim()

describe('addTags', () => {
    it('adds every tag of a paste, each checked against the ones before it', () => {
        expect(addTags(['harbor'], [' juniper', 'larkspur ', ''], trim)).toEqual({
            next: ['harbor', 'juniper', 'larkspur'],
            refused: null,
        })
    })

    it('skips a tag already in, including one the same paste added, and says which', () => {
        expect(addTags(['harbor'], ['juniper', 'harbor', 'juniper'], trim)).toEqual({
            next: ['harbor', 'juniper'],
            refused: { kind: 'duplicate', tag: 'juniper' },
        })
    })

    it('stops at the maximum', () => {
        expect(addTags(['harbor'], ['juniper', 'larkspur', 'api'], trim, 2)).toEqual({
            next: ['harbor', 'juniper'],
            refused: { kind: 'full', max: 2 },
        })
    })
})

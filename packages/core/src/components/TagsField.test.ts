import { describe, expect, it } from 'vitest'

import { addTags, markAfter } from './TagsField.shared'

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

describe('markAfter', () => {
    it('stops the arrows at the first and the last suggestion', () => {
        expect(markAfter('ArrowDown', -1, 3)).toBe(0)
        expect(markAfter('ArrowDown', 2, 3)).toBe(2)
        expect(markAfter('ArrowUp', 0, 3)).toBe(0)
        expect(markAfter('ArrowUp', 2, 3)).toBe(1)
    })

    it('marks the last on ArrowUp with none marked', () => {
        expect(markAfter('ArrowUp', -1, 3)).toBe(2)
    })

    it('reaches the first and the last with Home and End', () => {
        expect(markAfter('Home', 2, 3)).toBe(0)
        expect(markAfter('End', 0, 3)).toBe(2)
    })

    it('moves nothing with no suggestions, or on another key', () => {
        expect(markAfter('ArrowDown', -1, 0)).toBeUndefined()
        expect(markAfter('Enter', 0, 3)).toBeUndefined()
    })
})

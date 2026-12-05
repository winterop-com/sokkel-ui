import { describe, expect, it } from 'vitest'

import { insertMention, matchPeople, mentionKey, mentionQuery, mentionSpans, mentionsIn, type MentionPerson } from './mentions'

const PEOPLE: MentionPerson[] = [
    { id: 'u-ada', name: 'Ada Berg', handle: 'ada' },
    { id: 'u-grace', name: 'Grace Holm', handle: 'grace' },
    { id: 'u-linus', name: 'Linus Dahl', handle: 'linus' },
    { id: 'margaret', name: 'Margaret Lund' },
]

describe('mentionQuery', () => {
    it('reads the handle typed after an @ up to the caret', () => {
        expect(mentionQuery('Ask @gr', 7)).toEqual({ start: 4, query: 'gr' })
        expect(mentionQuery('@', 1)).toEqual({ start: 0, query: '' })
        expect(mentionQuery('(@ada', 5)).toEqual({ start: 1, query: 'ada' })
    })

    it('reads only up to the caret', () => {
        expect(mentionQuery('Ask @grace now', 7)).toEqual({ start: 4, query: 'gr' })
    })

    it('starts none inside a word or an address', () => {
        expect(mentionQuery('ada@example.org', 15)).toBeNull()
        expect(mentionQuery('send@', 5)).toBeNull()
    })

    it('ends at a space', () => {
        expect(mentionQuery('Ask @grace now', 14)).toBeNull()
        expect(mentionQuery('Ask @grace ', 11)).toBeNull()
    })

    it('gives up on a run too long to be a handle', () => {
        expect(mentionQuery(`@${'a'.repeat(60)}`, 61)).toBeNull()
    })
})

describe('insertMention', () => {
    it('puts the handle in with a space after it, and the caret after the space', () => {
        expect(insertMention('Ask @gr', 4, 7, 'grace')).toEqual({ value: 'Ask @grace ', caret: 11 })
    })

    it('replaces a handle the caret stands inside, and keeps a space that follows', () => {
        expect(insertMention('Ask @grac about it', 4, 7, 'grace')).toEqual({ value: 'Ask @grace about it', caret: 11 })
    })

    it('adds a space before text that follows at once', () => {
        expect(insertMention('@,', 0, 1, 'ada')).toEqual({ value: '@ada ,', caret: 5 })
    })
})

describe('mentionSpans', () => {
    it('gives each mention from its @ to its handle, leaving out a full stop after it', () => {
        const text = 'Thanks @grace. And @Linus, not @nobody.'
        const spans = mentionSpans(text, PEOPLE)
        expect(spans.map((span) => span.id)).toEqual(['u-grace', 'u-linus'])
        expect(spans.map((span) => text.slice(span.start, span.end))).toEqual(['@grace', '@Linus'])
    })
})

describe('mentionsIn', () => {
    it('gives the ids mentioned, each once, in the order first mentioned', () => {
        expect(mentionsIn('@grace can you and @ada look? Thanks @grace.', PEOPLE)).toEqual(['u-grace', 'u-ada'])
    })

    it('reads a person without a handle by their id', () => {
        expect(mentionsIn('cc @margaret', PEOPLE)).toEqual(['margaret'])
    })

    it('reads a handle whatever its case, and not an address or an unknown handle', () => {
        expect(mentionsIn('@Linus, write to ada@example.org or @nobody', PEOPLE)).toEqual(['u-linus'])
    })

    it('does not read a handle that only starts like one', () => {
        expect(mentionsIn('@adam', PEOPLE)).toEqual([])
    })
})

describe('matchPeople', () => {
    it('ranks a start of a handle or name before a later word, and that before a part', () => {
        const people: MentionPerson[] = [
            { id: '1', name: 'Ada Grace', handle: 'ada' },
            { id: '2', name: 'Grace Holm', handle: 'grace' },
            { id: '3', name: 'Ragna Lund', handle: 'ragna' },
        ]
        expect(matchPeople(people, 'gra').map((person) => person.id)).toEqual(['2', '1'])
        expect(matchPeople(people, 'ra').map((person) => person.id)).toEqual(['3', '1', '2'])
    })

    it('gives everyone up to the limit for an empty query', () => {
        expect(matchPeople(PEOPLE, '', 2).map((person) => person.id)).toEqual(['u-ada', 'u-grace'])
    })

    it('gives no one for a query nobody matches', () => {
        expect(matchPeople(PEOPLE, 'zz')).toEqual([])
    })
})

describe('mentionKey', () => {
    it('moves through the people shown and picks the one chosen', () => {
        expect(mentionKey('ArrowDown', 3, false)).toBe('down')
        expect(mentionKey('ArrowUp', 3, false)).toBe('up')
        expect(mentionKey('Enter', 3, false)).toBe('pick')
        expect(mentionKey('Tab', 3, false)).toBe('pick')
        expect(mentionKey('Escape', 0, false)).toBe('close')
    })

    it('sends the choice to the first and last people with Home and End', () => {
        expect(mentionKey('Home', 3, false)).toBe('first')
        expect(mentionKey('End', 3, false)).toBe('last')
        expect(mentionKey('End', 3, true)).toBe('last')
    })

    it('leaves Home and End to the caret when no one is shown', () => {
        expect(mentionKey('Home', 0, false)).toBeUndefined()
        expect(mentionKey('End', 0, true)).toBeUndefined()
    })

    it('picks no one from an older query while the search answers, and keeps Enter from sending', () => {
        expect(mentionKey('Enter', 3, true)).toBe('hold')
        expect(mentionKey('Tab', 3, true)).toBe('hold')
        expect(mentionKey('Enter', 0, true)).toBe('hold')
    })

    it('leaves Enter to the field when the answer holds no one', () => {
        expect(mentionKey('Enter', 0, false)).toBeUndefined()
        expect(mentionKey('a', 3, false)).toBeUndefined()
    })
})

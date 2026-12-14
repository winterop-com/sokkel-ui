import { describe, expect, test } from 'vitest'

import { MAP_SEARCH_WORDS, placeGroups } from './MapSearch.shared'

describe('a place search', () => {
    test('lists the places found as one group under its heading, each place as it was found', () => {
        const harbor = { id: 'harbor', title: 'Harbor', detail: 'Site', position: [10.75, 59.91] as [number, number] }
        const groups = placeGroups([harbor], MAP_SEARCH_WORDS.places)
        expect(groups).toEqual([{ kind: 'places', title: 'Places', results: [harbor] }])
        expect(groups[0].results[0]).toBe(harbor)
    })
})

import { PageHeader } from '@winterop-com/sokkel-ui/PageHeader'
import { SearchResults } from '@winterop-com/sokkel-ui/SearchResults'
import { countFacets, filterGroups, type SearchChosen } from '@winterop-com/sokkel-ui/lib/search'
import { useState } from 'react'
import { navigate } from '@winterop-com/sokkel-ui/hooks/use-hash-route.shared'

import { useDesk } from '../desk'
import { routeOf, searchDesk } from '../search'

/** Every case searched at once: the entities, captures, notes and findings holding every word, narrowed by kind and by case. */
export function Search({ query }: { query: string }) {
    const desk = useDesk()
    const [typed, setTyped] = useState(query)
    const [chosen, setChosen] = useState<SearchChosen>({})
    const groups = searchDesk(desk, typed)
    return (
        <>
            <PageHeader title="Search" description="Every case at once: entities, evidence, notes and findings holding all the words." />
            <SearchResults
                query={typed}
                onQueryChange={(next) => {
                    setTyped(next)
                    // The address follows the query without a step in the history for each key.
                    window.history.replaceState(null, '', next.trim() === '' ? '#/search' : `#/search/${encodeURIComponent(next)}`)
                }}
                groups={filterGroups(groups, chosen)}
                facets={countFacets(groups, [{ id: 'case', title: 'Case' }], chosen, 'Found')}
                chosen={chosen}
                onChosenChange={setChosen}
                onOpen={(result) => navigate(routeOf(result))}
                state={desk.ready ? 'done' : 'loading'}
                words={{
                    placeholder: 'Search every case',
                    empty: (words) => (words === '' ? 'Type a word to search every case.' : `Nothing in any case holds “${words}”.`),
                }}
            />
        </>
    )
}

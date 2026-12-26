'use client'

import type { ReactNode } from 'react'

import { useWords } from '../lib/words'
import { cn } from '../lib/cn'
import { toggleChosen, type SearchChosen, type SearchFacet, type SearchGroup, type SearchResult } from '../lib/search'
import { GroupLabel } from './GroupLabel'
import { ListSkeleton } from './Loading'
import { SearchGroupHeading, SearchResultBody } from './Search'
import { SearchField } from './SearchField'
import { Button } from './ui/button'
import { Checkbox } from './ui/checkbox'
import { Spinner } from './ui/spinner'
import { SEARCH_RESULTS_PART } from './SearchResults.shared'

export { SEARCH_RESULTS_MESSAGES, SEARCH_RESULTS_PART, SEARCH_RESULTS_WORDS } from './SearchResults.shared'

export type { SearchChosen, SearchFacet, SearchFacetValue } from '../lib/search'

export interface SearchResultsWords {
    placeholder: string
    /** The total number of results that match. */
    count: (total: number) => string
    /** The name of the column of facets for a screen reader. */
    facets: string
    more: string
    loading: string
    empty: (query: string) => string
    failed: string
    clear: string
}

/**
 * One facet as a titled list of its values, each a checkbox with its count at the row's end. Where
 * the page is narrow the values wrap side by side as framed chips, so the facets take few lines.
 */
function FacetList({ facet, chosen, onToggle }: { facet: SearchFacet; chosen: readonly string[]; onToggle: (value: string) => void }) {
    if (facet.values.length === 0) return null
    return (
        <fieldset className="flex min-w-0 flex-wrap items-center gap-1.5 @3xl:flex-col @3xl:flex-nowrap @3xl:items-stretch @3xl:gap-0.5">
            <legend className="contents">
                <GroupLabel as="span" className="w-full pb-0.5 @3xl:px-2">
                    {facet.title}
                </GroupLabel>
            </legend>
            {facet.values.map((value) => {
                const on = chosen.includes(value.value)
                return (
                    <label
                        key={value.value}
                        className={cn(
                            'flex min-w-0 cursor-pointer items-center gap-2 rounded-control border border-border px-2 py-1 text-sm hover:bg-hover @3xl:gap-2.5 @3xl:border-transparent',
                            value.count === 0 && !on && 'text-faint',
                        )}
                    >
                        <Checkbox checked={on} onCheckedChange={() => onToggle(value.value)} />
                        <span className="min-w-0 truncate @3xl:flex-1">{value.label ?? value.value}</span>
                        <span className="shrink-0 text-xs text-faint tabular-nums">{value.count}</span>
                    </label>
                )
            })}
        </fieldset>
    )
}

export interface SearchResultsProps {
    query: string
    onQueryChange: (query: string) => void
    /** The results in the list, already limited to the selected values. */
    groups: readonly SearchGroup[]
    /** The facets with the counts of their values. The id of the kind facet is `KIND_FACET`. */
    facets?: readonly SearchFacet[]
    /** The selected values in each facet. */
    chosen?: SearchChosen
    onChosenChange?: (chosen: SearchChosen) => void
    /** The total number of results that match. The default is the number of results in the list. */
    total?: number
    onOpen: (result: SearchResult, group: SearchGroup) => void
    /** Asks for the next page of results. With it, a button under the list calls it. */
    onMore?: () => void
    /** `loading` without results shows placeholders in their shape. `failed` tells the user that the search did not answer. */
    state?: 'loading' | 'done' | 'failed'
    /** The next page is loading, and the more button waits. */
    loadingMore?: boolean
    /** Controls at the end of a result's row, such as a menu. */
    renderActions?: (result: SearchResult, group: SearchGroup) => ReactNode
    /** Whether `/` moves the focus to the query field. */
    shortcut?: boolean
    className?: string
    words?: Partial<SearchResultsWords>
}

/**
 * The results page of a search. It shows the query in a `SearchField` above everything that
 * matches, in groups by kind with headings and counts. The facets are beside the results: the kind
 * and the app's own, such as the project. They are checkboxes with the number of results for each
 * value. On a narrow page, the facets are above the results. A result opens through `onOpen`, and
 * `onMore` adds a button under the list that asks for the next page.
 *
 * The page shows the given data and never downloads any. The app runs its search for the query and
 * the selected values, and gives back the results and the counts of the facets. They can come from
 * its server, or from `countFacets` and `filterGroups` over results that the app has.
 */
export function SearchResults({
    query,
    onQueryChange,
    groups,
    facets = [],
    chosen = {},
    onChosenChange,
    total,
    onOpen,
    onMore,
    state = 'done',
    loadingMore = false,
    renderActions,
    shortcut = true,
    className,
    words: given,
}: SearchResultsProps) {
    const words = useWords(SEARCH_RESULTS_PART, given)
    const listed = groups.reduce((sum, group) => sum + group.results.length, 0)
    const all = total ?? groups.reduce((sum, group) => sum + (group.total ?? group.results.length), 0)
    const trimmed = query.trim()
    const shown = facets.filter((facet) => facet.values.length > 0)

    return (
        <div data-slot="search-results" className={cn('@container flex min-w-0 flex-col gap-4', className)}>
            <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
                <SearchField
                    value={query}
                    onValueChange={onQueryChange}
                    placeholder={words.placeholder}
                    shortcut={shortcut}
                    words={{ clear: words.clear }}
                    className="w-full max-w-xl"
                />
                {state !== 'failed' && (listed > 0 || state === 'done') && (
                    <span className="text-sm text-muted-foreground tabular-nums">{words.count(all)}</span>
                )}
            </div>
            <div className={cn('grid min-w-0 gap-6', shown.length > 0 && '@3xl:grid-cols-[14rem_minmax(0,1fr)]')}>
                {shown.length > 0 && (
                    <aside aria-label={words.facets} className="flex min-w-0 flex-col gap-4">
                        {shown.map((facet) => (
                            <FacetList
                                key={facet.id}
                                facet={facet}
                                chosen={chosen[facet.id] ?? []}
                                onToggle={(value) => onChosenChange?.(toggleChosen(chosen, facet.id, value))}
                            />
                        ))}
                    </aside>
                )}
                <div className="flex min-w-0 flex-col gap-5">
                    {state === 'loading' && listed === 0 ? (
                        <ListSkeleton rows={6} label={words.loading} />
                    ) : state === 'failed' && listed === 0 ? (
                        <p className="py-10 text-center text-sm text-muted-foreground">{words.failed}</p>
                    ) : listed === 0 ? (
                        <p className="py-10 text-center text-sm text-muted-foreground">{words.empty(trimmed)}</p>
                    ) : (
                        groups
                            .filter((group) => group.results.length > 0)
                            .map((group) => (
                                <section key={group.kind} aria-label={group.title} className="flex min-w-0 flex-col gap-1">
                                    <SearchGroupHeading group={group} className="px-2" />
                                    <ul className="flex flex-col">
                                        {group.results.map((result) => (
                                            <li key={result.id} className="flex min-w-0 items-center gap-1 rounded-md hover:bg-hover">
                                                <button
                                                    type="button"
                                                    className="flex min-w-0 flex-1 items-center rounded-md px-2 py-2 text-left text-sm outline-none focus-visible:outline-focus focus-visible:outline-offset-focus focus-visible:outline-ring focus-visible:outline-solid"
                                                    onClick={() => onOpen(result, group)}
                                                >
                                                    <SearchResultBody result={result} query={trimmed} size="md" />
                                                </button>
                                                {renderActions !== undefined && (
                                                    <span className="flex shrink-0 items-center pr-1">{renderActions(result, group)}</span>
                                                )}
                                            </li>
                                        ))}
                                    </ul>
                                </section>
                            ))
                    )}
                    {onMore !== undefined && listed > 0 && (
                        <Button variant="outline" className="self-center" disabled={loadingMore} onClick={onMore}>
                            {loadingMore && <Spinner />}
                            {words.more}
                        </Button>
                    )}
                </div>
            </div>
        </div>
    )
}

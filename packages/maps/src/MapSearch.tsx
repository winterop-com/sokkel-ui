'use client'

import { useCallback, useState } from 'react'
import { createPortal } from 'react-dom'

import { cn } from '@winterop-com/sokkel-ui/lib/cn'
import { useWords } from '@winterop-com/sokkel-ui/lib/words'
import { Search, type SearchResult, type SearchWords } from '@winterop-com/sokkel-ui/Search'
import { useMapContext, type MapCorner } from './context'
import type { Bounds, LngLat } from './geometry'
import { MAP_SEARCH_PART, placeGroups } from './MapSearch.shared'

export { MAP_SEARCH_PART, MAP_SEARCH_WORDS, placeGroups } from './MapSearch.shared'

/** The words of a place search. The other words (searching, no match, retry) are the words of `Search`. */
export interface MapSearchWords {
    /** The text in the empty field, and the name of the field. */
    placeholder: string
    /** The heading above the places in the results. */
    places: string
}

/** A place from the app's search: a search result, and its position. */
export interface MapPlace extends SearchResult {
    /** The position to which the map flies, unless the place has bounds. */
    position?: LngLat
    /** The area of the place, such as a city or a region. The map fits this area. */
    bounds?: Bounds
}

/**
 * Finds the places for the typed text, immediately or as a promise. The signal aborts when a newer query
 * replaces this one. The app supplies the geocoder.
 */
export type MapPlaceSearch = (query: string, signal: AbortSignal) => readonly MapPlace[] | Promise<readonly MapPlace[]>

export interface MapSearchProps {
    search: MapPlaceSearch
    /** Called with each chosen place, after the map starts to move toward it. */
    onSelect?: (place: MapPlace) => void
    /** The corner of the map for the search. The default is the top left, with `MapGoTo`. */
    corner?: MapCorner
    /**
     * The zoom for a place that has only a position, unless the map is already zoomed in more. It is also the
     * maximum zoom when the map fits bounds.
     */
    zoom?: number
    /** The number of milliseconds without typing before the search runs again. */
    debounce?: number
    /** The minimum number of characters before the search runs. */
    minQuery?: number
    className?: string
    words?: Partial<MapSearchWords>
    /** The words of the search itself, as for `Search`. */
    searchWords?: Partial<SearchWords>
}

/**
 * A place search on top of the map. The typed text goes to the app's own `search` after a pause in the
 * typing, and an older query is aborted, as in `Search`. The places show in a list below the field, each with
 * its line and its fact.
 *
 * When the user chooses a place, the map flies there. It fits the `bounds` of the place or goes to its
 * `position`, and after that it does not fit its layers automatically. The field keeps the name of the place.
 * The results are drawn in the map, so they also show in its full screen.
 */
export function MapSearch({
    search,
    onSelect,
    corner = 'top-left',
    zoom = 12,
    debounce,
    minQuery = 2,
    className,
    words,
    searchWords,
}: MapSearchProps) {
    const { map, scope, corners, holdCamera } = useMapContext()
    const said = useWords(MAP_SEARCH_PART, words)
    const [query, setQuery] = useState('')
    const title = said.places
    const asked = useCallback(
        (text: string, signal: AbortSignal) => {
            const answer = search(text, signal)
            return 'then' in answer ? answer.then((places) => placeGroups(places, title)) : placeGroups(answer, title)
        },
        [search, title],
    )
    const go = (place: MapPlace) => {
        setQuery(place.title)
        if (place.bounds !== undefined || place.position !== undefined) {
            holdCamera()
            if (place.bounds !== undefined) {
                const [west, south, east, north] = place.bounds
                map.fitBounds(
                    [
                        [west, south],
                        [east, north],
                    ],
                    { padding: 48, maxZoom: zoom, duration: 900 },
                )
            } else if (place.position !== undefined) {
                map.flyTo({ center: place.position, zoom: Math.max(map.getZoom(), zoom), duration: 900 })
            }
        }
        onSelect?.(place)
    }
    return createPortal(
        <div className={cn('w-56 max-w-full rounded-surface bg-card/95 p-1 shadow-surface ring-1 ring-foreground/10', className)}>
            <Search
                search={asked}
                onOpen={(result) => go(result as MapPlace)}
                query={query}
                onQueryChange={setQuery}
                debounce={debounce}
                minQuery={minQuery}
                shortcut={false}
                container={scope}
                words={{ placeholder: said.placeholder, ...searchWords }}
            />
        </div>,
        corners[corner],
    )
}
